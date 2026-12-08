import crypto from "node:crypto";

export interface QrisChargeRequest {
  orderId: string;
  orderNumber: string;
  grossAmount: number;
  customerName: string;
  tableCode: string;
}

export interface QrisChargeResponse {
  provider: "MOCK_QRIS" | "MIDTRANS_CORE";
  externalRef: string;
  qrisPayload: string;
  expiresAt: Date;
}

export interface ChargeStatusResult {
  status: "PENDING" | "PAID" | "EXPIRED" | "CANCELLED";
  rawStatus: string;
}

export interface PaymentAdapter {
  createQrisCharge(input: QrisChargeRequest): Promise<QrisChargeResponse>;
  checkChargeStatus(orderNumber: string): Promise<ChargeStatusResult | null>;
}

function buildMockEmvcoQris(orderNumber: string, amount: number): string {
  const merchant = "KALA SEDUH & DAPUR";
  const city = "JAKARTA";
  const amountStr = String(Math.round(amount));
  const raw = [
    "000201",
    "010212",
    `26360011ID.KALASEDUH.WWW0115${orderNumber.slice(-15)}`,
    "52045812",
    "5303360",
    `54${String(amountStr.length).padStart(2, "0")}${amountStr}`,
    "5802ID",
    `59${String(merchant.length).padStart(2, "0")}${merchant}`,
    `60${String(city.length).padStart(2, "0")}${city}`,
    "6304",
  ].join("");
  const crc = crypto.createHash("sha256").update(raw).digest("hex").slice(0, 4).toUpperCase();
  return `${raw}${crc}`;
}

class MockQrisAdapter implements PaymentAdapter {
  async createQrisCharge(input: QrisChargeRequest): Promise<QrisChargeResponse> {
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    return {
      provider: "MOCK_QRIS",
      externalRef: `MOCK-${input.orderNumber}`,
      qrisPayload: buildMockEmvcoQris(input.orderNumber, input.grossAmount),
      expiresAt,
    };
  }

  async checkChargeStatus(): Promise<ChargeStatusResult | null> {
    return null;
  }
}

class MidtransCoreQrisAdapter implements PaymentAdapter {
  private serverKey: string;
  private baseUrl: string;

  constructor(serverKey: string, isProduction: boolean) {
    this.serverKey = serverKey;
    this.baseUrl = isProduction
      ? "https://api.midtrans.com"
      : "https://api.sandbox.midtrans.com";
  }

  private authHeader(): string {
    return `Basic ${Buffer.from(`${this.serverKey}:`).toString("base64")}`;
  }

  async createQrisCharge(input: QrisChargeRequest): Promise<QrisChargeResponse> {
    const res = await fetch(`${this.baseUrl}/v2/charge`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: this.authHeader(),
      },
      body: JSON.stringify({
        payment_type: "qris",
        transaction_details: {
          order_id: input.orderNumber,
          gross_amount: Math.round(input.grossAmount),
        },
        qris: { acquirer: "gopay" },
        custom_expiry: {
          expiry_duration: 15,
          unit: "minute",
        },
        customer_details: {
          first_name: input.customerName,
          notes: `Meja ${input.tableCode}`,
        },
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`Midtrans Core API menolak transaksi (${res.status}): ${detail}`);
    }

    const data = (await res.json()) as {
      transaction_id?: string;
      qr_string?: string;
      expiry_time?: string;
      actions?: Array<{ name: string; url: string }>;
    };

    const qrString =
      data.qr_string ||
      data.actions?.find((a) => a.name === "generate-qr-code")?.url;

    if (!qrString) {
      throw new Error("Midtrans tidak mengembalikan qr_string.");
    }

    const expiresAt = data.expiry_time
      ? new Date(data.expiry_time)
      : new Date(Date.now() + 15 * 60 * 1000);

    return {
      provider: "MIDTRANS_CORE",
      externalRef: data.transaction_id || input.orderNumber,
      qrisPayload: qrString,
      expiresAt,
    };
  }

  async checkChargeStatus(orderNumber: string): Promise<ChargeStatusResult | null> {
    const res = await fetch(
      `${this.baseUrl}/v2/${encodeURIComponent(orderNumber)}/status`,
      {
        headers: {
          Accept: "application/json",
          Authorization: this.authHeader(),
        },
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { transaction_status?: string };
    const raw = data.transaction_status || "pending";
    if (raw === "settlement" || raw === "capture") {
      return { status: "PAID", rawStatus: raw };
    }
    if (raw === "expire") {
      return { status: "EXPIRED", rawStatus: raw };
    }
    if (raw === "cancel" || raw === "deny") {
      return { status: "CANCELLED", rawStatus: raw };
    }
    return { status: "PENDING", rawStatus: raw };
  }
}

export function getPaymentAdapter(): PaymentAdapter {
  const provider = process.env.PAYMENT_PROVIDER || "MOCK_QRIS";
  const serverKey = process.env.MIDTRANS_SERVER_KEY || "";
  if (provider === "MIDTRANS_CORE" && serverKey.trim().length > 0) {
    return new MidtransCoreQrisAdapter(
      serverKey.trim(),
      process.env.MIDTRANS_IS_PRODUCTION === "true"
    );
  }
  return new MockQrisAdapter();
}

export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY || "";
  if (!serverKey) return false;
  const computed = crypto
    .createHash("sha512")
    .update(
      `${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`
    )
    .digest("hex");
  const a = Buffer.from(computed);
  const b = Buffer.from(params.signatureKey);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
