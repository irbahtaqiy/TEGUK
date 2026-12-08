import { EventEmitter } from "node:events";

export interface RealtimeEvent {
  type:
    | "order.created"
    | "order.paid"
    | "order.cash_requested"
    | "ticket.updated"
    | "service_call.created"
    | "service_call.resolved"
    | "catalog.updated";
  orderId?: string;
  tableId?: string;
  station?: "BARISTA" | "KITCHEN" | "ALL";
  payload?: Record<string, unknown>;
  timestamp: string;
}

const globalForEvents = globalThis as unknown as {
  kalaEventBus?: EventEmitter;
};

const bus = globalForEvents.kalaEventBus ?? new EventEmitter();
bus.setMaxListeners(200);
if (process.env.NODE_ENV !== "production") {
  globalForEvents.kalaEventBus = bus;
}

export function publishEvent(event: Omit<RealtimeEvent, "timestamp">) {
  const enriched: RealtimeEvent = {
    ...event,
    timestamp: new Date().toISOString(),
  };
  bus.emit("kala-event", enriched);
}

export function subscribeEvents(handler: (event: RealtimeEvent) => void): () => void {
  bus.on("kala-event", handler);
  return () => {
    bus.off("kala-event", handler);
  };
}
