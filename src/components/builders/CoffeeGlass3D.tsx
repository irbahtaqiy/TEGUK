"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { BuilderComponentDTO, CoffeeRecipeConfig } from "@/lib/types";

export type CameraPreset = "hero" | "top" | "macro";
export type PourKind = "espresso" | "milk" | "syrup" | "citrus";

interface CoffeeGlass3DProps {
  config: CoffeeRecipeConfig;
  componentsByCode: Map<string, BuilderComponentDTO>;
  pourTrigger: number;
  pourKind?: PourKind;
  isHoldingPour?: boolean;
  stirTrigger: number;
  iceDropTrigger?: number;
  cameraPreset?: CameraPreset;
  onUserStir?: (stirred: boolean) => void;
}

type RGB = [number, number, number];

function hexToRgb01(hex: string): RGB {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [0.24, 0.11, 0.05];
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function seeded(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Clean high-contrast studio lighting environment for crisp borosilicate glass reflections.
 */
function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#EDF3EE");

  const topLight = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#FFFDF9").multiplyScalar(2.6),
      side: THREE.DoubleSide,
    })
  );
  topLight.position.set(0, 7.2, 0);
  topLight.rotation.x = Math.PI / 2;
  envScene.add(topLight);

  const leftSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 12),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#FFFFFF").multiplyScalar(3.8),
      side: THREE.DoubleSide,
    })
  );
  leftSoftbox.position.set(-5.6, 1.8, 3.0);
  leftSoftbox.lookAt(0, 1.1, 0);
  envScene.add(leftSoftbox);

  const rightStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 11),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#FFF6EA").multiplyScalar(3.2),
      side: THREE.DoubleSide,
    })
  );
  rightStrip.position.set(5.5, 1.5, 2.8);
  rightStrip.lookAt(0, 1.1, 0);
  envScene.add(rightStrip);

  const darkFlagMat = new THREE.MeshBasicMaterial({
    color: "#1B231E",
    side: THREE.DoubleSide,
  });
  const leftFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 12), darkFlagMat);
  leftFlag.position.set(-6.2, 1.2, -2.6);
  leftFlag.lookAt(0, 1.1, 0);
  envScene.add(leftFlag);

  const rightFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 12), darkFlagMat);
  rightFlag.position.set(6.2, 1.2, -2.6);
  rightFlag.lookAt(0, 1.1, 0);
  envScene.add(rightFlag);

  const rt = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return rt.texture;
}

function createTumblerGeometry(
  height: number,
  topR: number,
  botR: number
): THREE.LatheGeometry {
  const wall = 0.056;
  const punt = 0.22;
  const pts: THREE.Vector2[] = [];

  pts.push(new THREE.Vector2(0.001, 0.0));
  pts.push(new THREE.Vector2(botR - 0.11, 0.0));
  pts.push(new THREE.Vector2(botR - 0.03, 0.03));
  pts.push(new THREE.Vector2(botR, 0.105));

  const steps = 18;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const y = 0.105 + t * (height - 0.135);
    const curve = Math.pow(t, 0.92);
    const r = botR + (topR - botR) * curve;
    pts.push(new THREE.Vector2(r, y));
  }

  pts.push(new THREE.Vector2(topR - wall * 0.22, height));
  pts.push(new THREE.Vector2(topR - wall * 0.78, height));
  pts.push(new THREE.Vector2(topR - wall, height - 0.03));

  for (let i = steps - 1; i >= 0; i--) {
    const t = i / steps;
    const y = punt + 0.06 + t * (height - 0.03 - (punt + 0.06));
    const curve = Math.pow(t, 0.92);
    const r = botR - wall + (topR - botR) * curve;
    pts.push(new THREE.Vector2(r, y));
  }

  pts.push(new THREE.Vector2(botR - wall - 0.08, punt));
  pts.push(new THREE.Vector2(0.001, punt + 0.015));

  const geom = new THREE.LatheGeometry(pts, 76);
  geom.computeVertexNormals();
  return geom;
}

function createMugGeometry(
  height: number,
  topR: number,
  botR: number
): THREE.LatheGeometry {
  const wall = 0.075;
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(0.001, 0.0));
  pts.push(new THREE.Vector2(botR - 0.14, 0.0));
  pts.push(new THREE.Vector2(botR - 0.02, 0.06));
  pts.push(new THREE.Vector2(botR + 0.06, 0.22));

  const steps = 14;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const y = 0.22 + t * (height - 0.25);
    const belly = Math.sin(t * Math.PI) * 0.045;
    const r = botR + 0.06 + (topR - (botR + 0.06)) * t + belly;
    pts.push(new THREE.Vector2(r, y));
  }

  pts.push(new THREE.Vector2(topR - wall * 0.45, height));
  pts.push(new THREE.Vector2(topR - wall, height - 0.04));
  pts.push(new THREE.Vector2(botR - wall, 0.18));
  pts.push(new THREE.Vector2(0.001, 0.16));

  const geom = new THREE.LatheGeometry(pts, 64);
  geom.computeVertexNormals();
  return geom;
}

function createIceChunkGeometry(seedOffset: number): THREE.BufferGeometry {
  const geom = new THREE.BoxGeometry(0.4, 0.34, 0.38, 5, 5, 5);
  const pos = geom.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const sphereVec = v.clone().normalize().multiplyScalar(0.235);
    v.lerp(sphereVec, 0.28);
    const n =
      Math.sin(v.x * 11 + seedOffset) *
      Math.cos(v.y * 13 + seedOffset * 1.7) *
      Math.sin(v.z * 9 + seedOffset * 0.8);
    v.multiplyScalar(1 + n * 0.055);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geom.computeVertexNormals();
  return geom;
}

function createCoasterTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  const grad = ctx.createRadialGradient(112, 108, 12, 128, 128, 128);
  grad.addColorStop(0, "#E7D9C6");
  grad.addColorStop(0.7, "#D6C3AA");
  grad.addColorStop(1, "#C3AD91");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle warm oak grain lines
  ctx.strokeStyle = "rgba(124, 92, 62, 0.14)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 36; i++) {
    const y = (i / 36) * 256;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + Math.sin(i) * 5, 170, y - Math.cos(i) * 5, 256, y);
    ctx.stroke();
  }

  // Subtle recessed inner ring
  ctx.strokeStyle = "rgba(92, 68, 46, 0.18)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 104, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShadowTexture(tintHex: string, hasLiquid: boolean, isHot: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 256);

  // Soft studio tabletop shadow under coaster
  const sh = ctx.createRadialGradient(136, 134, 24, 142, 136, 118);
  sh.addColorStop(0, "rgba(35, 42, 38, 0.24)");
  sh.addColorStop(0.58, "rgba(35, 42, 38, 0.09)");
  sh.addColorStop(1, "rgba(35, 42, 38, 0)");
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(140, 136, 114, 86, 0.06, 0, Math.PI * 2);
  ctx.fill();

  if (!isHot) {
    const [r, g, b] = hasLiquid
      ? hexToRgb01(tintHex).map((n) => Math.round(n * 255))
      : [236, 246, 240];
    const ca = ctx.createRadialGradient(176, 142, 4, 176, 142, 56);
    ca.addColorStop(
      0,
      `rgba(${Math.min(255, r + 60)}, ${Math.min(255, g + 50)}, ${Math.min(255, b + 30)}, ${hasLiquid ? 0.42 : 0.32})`
    );
    ca.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = ca;
    ctx.beginPath();
    ctx.ellipse(176, 142, 54, 30, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const LIQUID_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSloshX;
  uniform float uSloshZ;
  uniform float uPour;
  uniform float uSplash;
  uniform float uHeight;

  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  varying vec3 vNormalDir;
  varying float vNormY;

  void main() {
    vec3 pos = position;
    float normY = clamp(pos.y / max(uHeight, 0.001), 0.0, 1.0);
    vNormY = normY;

    if (normY > 0.84) {
      float factor = smoothstep(0.84, 1.0, normY);
      float tilt = pos.x * uSloshX * 0.22 + pos.z * uSloshZ * 0.22;
      float radial = length(pos.xz);
      float ripple = sin(radial * 16.0 - uTime * 10.5) * (0.01 + uPour * 0.045 + uSplash * 0.055);
      float gentleWave = sin(pos.x * 5.0 + uTime * 3.2) * (0.005 + abs(uSloshX) * 0.018);
      pos.y += (tilt + ripple + gentleWave) * factor;
    }

    vLocalPos = pos;
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    vNormalDir = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const LIQUID_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uBlend;
  uniform float uMilkShare;
  uniform float uEspressoFrac;
  uniform float uSyrupFrac;
  uniform float uHasBean;
  uniform float uHasMilk;
  uniform float uHasSyrup;
  uniform float uIsBlack;
  uniform float uIsSparkling;
  uniform float uIsCitrus;
  uniform float uIsHot;
  uniform vec3 uBeanColor;
  uniform vec3 uMilkColor;
  uniform vec3 uSyrupColor;

  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  varying vec3 vNormalDir;
  varying float vNormY;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec3(0.31, -0.27, 0.19);
      a *= 0.5;
    }
    return v;
  }

  vec3 mixCoffeeMilk(vec3 esp, vec3 milk, float milkT) {
    float t = clamp(milkT, 0.0, 1.0);
    vec3 warmDark = mix(esp, vec3(0.22, 0.085, 0.03), 0.32);
    vec3 caramel = vec3(0.61, 0.36, 0.18);
    vec3 latte = mix(vec3(0.84, 0.65, 0.45), milk, 0.42);
    vec3 cream = mix(milk, vec3(0.99, 0.96, 0.91), 0.32);

    if (t < 0.36) return mix(warmDark, caramel, t / 0.36);
    if (t < 0.72) return mix(caramel, latte, (t - 0.36) / 0.36);
    return mix(latte, cream, (t - 0.72) / 0.28);
  }

  void main() {
    vec3 N = normalize(vNormalDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.3);
    float angle = atan(vLocalPos.z, vLocalPos.x);

    vec3 swirlCoord = vec3(cos(angle) * 1.9, vNormY * 4.2 - uTime * 0.08, sin(angle) * 1.9);
    float marble = fbm(swirlCoord);
    float fineCloud = fbm(swirlCoord * 2.3 + vec3(marble * 1.1));

    vec3 cremaCol = vec3(0.84, 0.56, 0.29);
    vec3 espDeep = mix(uBeanColor, vec3(0.14, 0.055, 0.02), 0.35);
    vec3 espAmber = mix(uBeanColor, cremaCol, 0.42);
    vec3 syrupDeep = mix(uSyrupColor, vec3(0.18, 0.06, 0.015), 0.28);
    vec3 syrupGlow = mix(uSyrupColor, vec3(0.95, 0.65, 0.25), 0.34);

    vec3 col;

    // Case 1: Only Syrup in glass
    if (uHasBean < 0.5 && uHasMilk < 0.5) {
      col = mix(syrupDeep, syrupGlow, (1.0 - fresnel) * 0.58 + vNormY * 0.22);
    }
    // Case 2: Only Espresso (or Espresso + Black Americano)
    else if (uHasMilk < 0.5 || uIsBlack > 0.5) {
      col = mix(espDeep, vec3(0.45, 0.20, 0.07), (1.0 - fresnel) * 0.52);
      if (uHasSyrup > 0.5 && uBlend < 0.95) {
        float sAlpha = pow(1.0 - uBlend, 0.85);
        float poolMask = 1.0 - smoothstep(uSyrupFrac * 0.5, uSyrupFrac + 0.08, vNormY);
        col = mix(col, mix(syrupDeep, syrupGlow, 0.5), poolMask * 0.85 * sAlpha);
      }
    }
    // Case 3: Milk/Mixer without Espresso yet
    else if (uHasBean < 0.5) {
      col = uMilkColor;
      if (uHasSyrup > 0.5 && uBlend < 0.95) {
        float sAlpha = pow(1.0 - uBlend, 0.85);
        float sTop = uSyrupFrac;
        float poolMask = 1.0 - smoothstep(sTop * 0.55, sTop + 0.07, vNormY);
        float streakFreq = sin(angle * 7.0 + sin(vNormY * 9.0) * 0.85) * 0.5 + 0.5;
        float streakNoise = smoothstep(0.56, 0.88, streakFreq * (0.65 + marble * 0.55));
        float streakRise = 1.0 - smoothstep(sTop * 0.7, sTop + 0.26 + marble * 0.1, vNormY);
        float dripMask = streakNoise * streakRise * 0.68;
        vec3 sCol = mix(syrupDeep, syrupGlow, (1.0 - fresnel) * 0.5);
        col = mix(col, sCol, clamp(max(poolMask * 0.94, dripMask), 0.0, 1.0) * sAlpha);
      } else if (uHasSyrup > 0.5 && uBlend >= 0.95) {
        col = mix(uMilkColor, syrupGlow, 0.34);
      }
    }
    // Case 4: Full Espresso + Milk/Mixer (+ optional Syrup)
    else {
      vec3 stirredCol = uIsCitrus > 0.5
        ? vec3(0.72, 0.40, 0.14)
        : uIsSparkling > 0.5
          ? vec3(0.46, 0.25, 0.13)
          : mixCoffeeMilk(uBeanColor, uMilkColor, uMilkShare);

      col = mix(uMilkColor, stirredCol, pow(uBlend, 0.85));

      if (uBlend < 0.96) {
        float layerStrength = pow(1.0 - uBlend, 0.85);
        float cutoff = 1.0 - uEspressoFrac;
        float cloudWave = (marble - 0.46) * 0.26 + (fineCloud - 0.5) * 0.14;
        float espMask = smoothstep(cutoff - 0.15 + cloudWave, cutoff + 0.08 + cloudWave * 0.4, vNormY);
        vec3 espTone = mix(espAmber, espDeep, smoothstep(cutoff, 1.0, vNormY));
        float kissFringe = smoothstep(cutoff - 0.2 + cloudWave, cutoff - 0.02 + cloudWave, vNormY) * (1.0 - espMask);
        col = mix(col, mix(cremaCol, uMilkColor, 0.38), kissFringe * layerStrength * 0.55);
        col = mix(col, espTone, espMask * layerStrength * 0.96);
      }

      if (uHasSyrup > 0.5 && uBlend < 0.95) {
        float sAlpha = pow(1.0 - uBlend, 0.85);
        float sTop = uSyrupFrac;
        float poolMask = 1.0 - smoothstep(sTop * 0.55, sTop + 0.06, vNormY);
        float streakFreq = sin(angle * 7.0 + sin(vNormY * 9.0) * 0.9) * 0.5 + 0.5;
        float streakNoise = smoothstep(0.56, 0.88, streakFreq * (0.65 + marble * 0.55));
        float streakRise = 1.0 - smoothstep(sTop * 0.7, sTop + 0.28 + marble * 0.12, vNormY);
        float dripMask = streakNoise * streakRise * 0.72;
        vec3 sCol = mix(syrupDeep, syrupGlow, (1.0 - fresnel) * 0.52);
        col = mix(col, sCol, clamp(max(poolMask * 0.94, dripMask), 0.0, 1.0) * sAlpha);
      }

      if (uBlend > 0.25) {
        float vortex = sin(angle * 3.0 + vNormY * 7.0 - uTime * 2.4) * 0.5 + 0.5;
        col = mix(col, mix(col, cremaCol, 0.24), vortex * 0.14 * uBlend);
        col *= mix(0.86, 1.05, vNormY);
      }
    }

    // Top surface meniscus / latte art / crema
    bool isTopFace = N.y > 0.65;
    if (isTopFace) {
      float r = length(vLocalPos.xz) / 0.82;
      if (uHasBean > 0.5) {
        if (uIsHot > 0.5 && uHasMilk > 0.5 && uIsBlack < 0.5) {
          vec2 p = vLocalPos.xz * 1.45;
          float heart = length(vec2(p.x, p.y - sqrt(abs(p.x)) * 0.38)) - 0.36;
          float artMask = 1.0 - smoothstep(-0.04, 0.05, heart);
          vec3 cremaBase = mix(cremaCol, espAmber, smoothstep(0.1, 0.9, r));
          col = mix(cremaBase, vec3(0.98, 0.95, 0.90), artMask * 0.88);
        } else {
          vec3 meniscus = mix(
            mix(cremaCol, vec3(0.96, 0.82, 0.62), 0.38),
            mix(espDeep, cremaCol, 0.36),
            smoothstep(0.12, 0.92, r)
          );
          float bubbles = smoothstep(0.74, 0.95, r) * (0.45 + fineCloud * 0.55);
          meniscus = mix(meniscus, vec3(0.96, 0.85, 0.68), bubbles * 0.4);
          col = uIsSparkling > 0.5 ? mix(col, meniscus, 0.45) : meniscus;
        }
      } else {
        col = mix(col, vec3(1.0, 0.98, 0.95), 0.14 * (1.0 - r * 0.5));
      }
    }

    vec3 L = normalize(vec3(-0.65, 0.85, 0.6));
    float diff = dot(N, L) * 0.5 + 0.5;
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), isTopFace ? 48.0 : 28.0);

    col *= mix(0.86, 1.08, diff);
    col = mix(col, col * vec3(0.78, 0.74, 0.72), fresnel * 0.38);
    col += vec3(1.0, 0.96, 0.88) * spec * (isTopFace ? 0.36 : 0.14);

    float alpha = uIsSparkling > 0.5
      ? 0.66
      : (uHasBean > 0.5 && (uHasMilk < 0.5 || uIsBlack > 0.5))
        ? 0.92
        : 0.98;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function CoffeeGlass3D({
  config,
  componentsByCode,
  pourTrigger,
  pourKind = "espresso",
  isHoldingPour = false,
  stirTrigger,
  iceDropTrigger = 0,
  cameraPreset = "hero",
  onUserStir,
}: CoffeeGlass3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const vessel = componentsByCode.get(config.vessel);
  const bean = config.bean ? componentsByCode.get(config.bean) : undefined;
  const shot = componentsByCode.get(config.shot);
  const milk = config.milk ? componentsByCode.get(config.milk) : undefined;
  const syrup = config.syrup ? componentsByCode.get(config.syrup) : undefined;
  const ice = componentsByCode.get(config.ice);
  const finishing = componentsByCode.get(config.finishing);

  const isHot = (vessel?.visualMeta.temp as string) === "HOT";
  const isLarge = (vessel?.visualMeta.size as string) === "LRG";
  const shots = (shot?.visualMeta.shots as number) || 2;
  const hasBean = Boolean(bean);
  const hasMilk = Boolean(milk);
  const isBlack = Boolean(milk?.visualMeta.isBlack);
  const isSparkling = Boolean(milk?.visualMeta.isSparkling);
  const isCitrus = Boolean(milk?.visualMeta.isCitrus);
  const hasSyrup = Boolean(syrup?.visualMeta.hasLayer);
  const milkPct = config.milkRatioPct ?? 60;
  const sweetPct = config.sweetnessPct ?? 75;
  const cubes = isHot ? 0 : ((ice?.visualMeta.cubes as number) ?? 0);
  const finishKind = (finishing?.visualMeta.kind as string) || "none";

  // Compute real progressive liquid fill (0.0 when empty -> up to 1.0 when full!)
  const syrupVol = hasSyrup ? 0.14 + (sweetPct / 100) * 0.08 : 0;
  const milkVol = hasMilk
    ? isBlack
      ? hasBean
        ? 0.52
        : 0.42
      : 0.38 + (milkPct / 100) * 0.24
    : 0;
  const beanVol = hasBean ? 0.22 + shots * 0.065 : 0;
  const targetFill = Math.min(1, syrupVol + milkVol + beanVol);

  const stateRef = useRef({
    blendTarget: config.stirred ? 1 : 0,
    blendCurrent: config.stirred ? 1 : 0,
    fillTarget: targetFill,
    fillCurrent: targetFill,
    pour: 0,
    pourKind: pourKind as PourKind,
    isHoldingPour,
    stir: 0,
    splash: 0,
    sloshX: 0,
    sloshVelX: 0,
    orbitY: -0.2,
    orbitX: 0.13,
    orbitVelY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    dragAccum: 0,
    stirredProp: Boolean(config.stirred),
    cameraPreset: cameraPreset as CameraPreset,
    onUserStir,
    iceY: [0.55, 0.58, 0.52, 0.88, 0.9, 1.18],
    iceVy: [0, 0, 0, 0, 0, 0],
    iceFalling: false,
  });

  stateRef.current.blendTarget = config.stirred ? 1 : 0;
  stateRef.current.fillTarget = targetFill;
  stateRef.current.stirredProp = Boolean(config.stirred);
  stateRef.current.isHoldingPour = isHoldingPour;
  stateRef.current.pourKind = pourKind;
  stateRef.current.cameraPreset = cameraPreset;
  stateRef.current.onUserStir = onUserStir;

  const sceneHandlesRef = useRef<{
    liquidUniforms?: Record<string, THREE.IUniform>;
    updateAppearance?: () => void;
    triggerIceDrop?: () => void;
  }>({});

  const visualPropsRef = useRef({
    isHot,
    isLarge,
    shots,
    hasBean,
    hasMilk,
    isBlack,
    isSparkling,
    isCitrus,
    hasSyrup,
    milkPct,
    sweetPct,
    cubes,
    finishKind,
    targetFill,
    beanHex: bean?.visualHex || "#3C2014",
    milkHex: milk?.visualHex || "#FAF4E8",
    syrupHex: syrup?.visualHex || "#7C350D",
  });

  visualPropsRef.current = {
    isHot,
    isLarge,
    shots,
    hasBean,
    hasMilk,
    isBlack,
    isSparkling,
    isCitrus,
    hasSyrup,
    milkPct,
    sweetPct,
    cubes,
    finishKind,
    targetFill,
    beanHex: bean?.visualHex || "#3C2014",
    milkHex: milk?.visualHex || "#FAF4E8",
    syrupHex: syrup?.visualHex || "#7C350D",
  };

  useEffect(() => {
    if (pourTrigger > 0) {
      stateRef.current.pour = 1;
      stateRef.current.sloshVelX += 0.34;
    }
  }, [pourTrigger]);

  useEffect(() => {
    if (stirTrigger > 0) {
      stateRef.current.stir = 1;
      stateRef.current.sloshVelX += 0.45;
    }
  }, [stirTrigger]);

  useEffect(() => {
    if (iceDropTrigger > 0) {
      sceneHandlesRef.current.triggerIceDrop?.();
    }
  }, [iceDropTrigger]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 340;
    const height = container.clientHeight || 176;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(31, width / height, 0.1, 30);
    camera.position.set(0, 2.08, 6.25);
    const camTarget = new THREE.Vector3(0, 1.18, 0);
    camera.lookAt(camTarget);

    const keyLight = new THREE.DirectionalLight("#FFFBF2", 2.4);
    keyLight.position.set(-4.2, 6.8, 4.6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#E4F2EA", 1.25);
    rimLight.position.set(4.6, 3.8, -3.2);
    scene.add(rimLight);

    const ambLight = new THREE.AmbientLight("#FAF7F2", 0.78);
    scene.add(ambLight);

    const rootGroup = new THREE.Group();
    rootGroup.position.y = 0.18;
    scene.add(rootGroup);

    // 1. Studio Shadow Disc under Coaster (kept well inside viewport so edges stay invisible)
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.75, 2.75),
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.1;
    rootGroup.add(shadowPlane);

    // 2. Sculpted Warm Oak Cafe Coaster (grounds empty & full glass like a real studio shot!)
    const coasterTex = createCoasterTexture();
    const coasterMat = new THREE.MeshPhysicalMaterial({
      map: coasterTex,
      roughness: 0.56,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.42,
    });
    const coasterEdgeMat = new THREE.MeshStandardMaterial({
      color: "#C4AC8E",
      roughness: 0.62,
    });
    const coasterMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.1, 0.095, 64),
      [coasterEdgeMat, coasterMat, coasterEdgeMat]
    );
    coasterMesh.position.y = -0.048;
    rootGroup.add(coasterMesh);

    // 3. Iced Borosilicate Glass Tumbler + Studio Fresnel & Engraved Tick Overlay
    const tumblerGeom = createTumblerGeometry(2.45, 0.92, 0.65);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#FCFEFC"),
      transmission: 0.95,
      opacity: 1,
      transparent: true,
      roughness: 0.025,
      metalness: 0,
      ior: 1.52,
      thickness: 0.42,
      specularIntensity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      attenuationColor: new THREE.Color("#EAF4EE"),
      attenuationDistance: 5.5,
      envMapIntensity: 1.85,
      depthWrite: false,
    });
    const icedGlassMesh = new THREE.Mesh(tumblerGeom, glassMat);
    icedGlassMesh.renderOrder = 6;
    rootGroup.add(icedGlassMesh);

    const glassSheenMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vNormalDir;
        varying vec3 vWorldPos;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormalDir = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vNormalDir;
        varying vec3 vWorldPos;
        varying vec3 vLocalPos;
        void main() {
          vec3 N = normalize(vNormalDir);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.7);

          vec3 L1 = normalize(vec3(-0.82, 0.25, 0.52));
          vec3 H1 = normalize(L1 + V);
          float softbox = smoothstep(0.90, 0.99, max(dot(N, H1), 0.0));

          vec3 L2 = normalize(vec3(0.84, 0.2, 0.5));
          vec3 H2 = normalize(L2 + V);
          float rightGlint = smoothstep(0.955, 0.997, max(dot(N, H2), 0.0));

          float rimGleam = smoothstep(2.38, 2.45, vLocalPos.y) * 0.85;
          float puntRing = (1.0 - smoothstep(0.01, 0.25, vLocalPos.y)) * (0.32 + fresnel * 0.72);
          float bottomGlassTint = (1.0 - smoothstep(0.0, 0.26, vLocalPos.y)) * 0.45;

          // Subtle engraved minimalist ml calibration ticks on front glass face
          float frontFace = smoothstep(0.45, 0.75, vLocalPos.z / max(length(vLocalPos.xz), 0.001));
          float tickX = 1.0 - smoothstep(0.04, 0.14, abs(vLocalPos.x));
          float tick1 = 1.0 - smoothstep(0.008, 0.018, abs(vLocalPos.y - 0.98));
          float tick2 = 1.0 - smoothstep(0.008, 0.018, abs(vLocalPos.y - 1.62));
          float ticks = (tick1 + tick2) * frontFace * tickX * 0.36;

          float whiteSpec = clamp(softbox * 0.58 + rightGlint * 0.68 + rimGleam + puntRing * 0.65 + ticks, 0.0, 0.94);
          vec3 borosilicateBase = mix(vec3(0.22, 0.31, 0.28), vec3(0.76, 0.88, 0.84), bottomGlassTint);
          vec3 edgeTint = mix(borosilicateBase, vec3(1.0, 0.996, 0.985), clamp(whiteSpec * 1.45, 0.0, 1.0));
          float alpha = clamp(fresnel * 0.4 + whiteSpec * 0.68 + bottomGlassTint * 0.22, 0.0, 0.85);
          gl_FragColor = vec4(edgeTint, alpha);
        }
      `,
    });
    const glassSheenMesh = new THREE.Mesh(tumblerGeom, glassSheenMat);
    glassSheenMesh.scale.setScalar(1.003);
    glassSheenMesh.renderOrder = 7;
    rootGroup.add(glassSheenMesh);

    // 4. Hot Matte Stoneware Ceramic Mug + Curved Handle
    const mugGroup = new THREE.Group();
    const mugMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#F5EFE5"),
      roughness: 0.52,
      metalness: 0.02,
      clearcoat: 0.22,
      clearcoatRoughness: 0.38,
    });
    const mugBody = new THREE.Mesh(createMugGeometry(1.75, 0.92, 0.72), mugMat);
    mugGroup.add(mugBody);

    const handleCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0.84, 1.38, 0),
      new THREE.Vector3(1.42, 1.38, 0),
      new THREE.Vector3(1.38, 0.42, 0),
      new THREE.Vector3(0.76, 0.45, 0)
    );
    const mugHandle = new THREE.Mesh(
      new THREE.TubeGeometry(handleCurve, 28, 0.095, 16, false),
      mugMat
    );
    mugGroup.add(mugHandle);
    rootGroup.add(mugGroup);

    // 5. Dynamic Multi-Phase 3D Liquid Mesh (scales smoothly from 0 -> 1!)
    const liquidUniforms: Record<string, THREE.IUniform> = {
      uTime: { value: 0 },
      uSloshX: { value: 0 },
      uSloshZ: { value: 0 },
      uPour: { value: 0 },
      uSplash: { value: 0 },
      uBlend: { value: stateRef.current.blendCurrent },
      uMilkShare: { value: 0.6 },
      uEspressoFrac: { value: 0.28 },
      uSyrupFrac: { value: 0.2 },
      uHasBean: { value: 0 },
      uHasMilk: { value: 0 },
      uHasSyrup: { value: 0 },
      uIsBlack: { value: 0 },
      uIsSparkling: { value: 0 },
      uIsCitrus: { value: 0 },
      uIsHot: { value: 0 },
      uHeight: { value: 1.92 },
      uBeanColor: { value: new THREE.Color("#3C2014") },
      uMilkColor: { value: new THREE.Color("#FAF4E8") },
      uSyrupColor: { value: new THREE.Color("#7C350D") },
    };
    sceneHandlesRef.current.liquidUniforms = liquidUniforms;

    const liquidMat = new THREE.ShaderMaterial({
      vertexShader: LIQUID_VERTEX_SHADER,
      fragmentShader: LIQUID_FRAGMENT_SHADER,
      uniforms: liquidUniforms,
      transparent: true,
    });

    const liquidGeom = new THREE.CylinderGeometry(0.82, 0.585, 1.92, 64, 24, false);
    liquidGeom.translate(0, 1.92 / 2, 0);
    const liquidMesh = new THREE.Mesh(liquidGeom, liquidMat);
    liquidMesh.position.y = 0.23;
    liquidMesh.renderOrder = 2;
    rootGroup.add(liquidMesh);

    // 6. Whipped Sea Salt Cold Foam / Steamed Microfoam Cap
    const foamMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#FFFDF8"),
      roughness: 0.6,
      metalness: 0,
      clearcoat: 0.14,
      sheen: 0.5,
      sheenColor: new THREE.Color("#F5E7D2"),
    });
    const foamGroup = new THREE.Group();
    const foamBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.81, 0.79, 0.2, 48),
      foamMat
    );
    foamGroup.add(foamBase);
    const foamDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.81, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.42),
      foamMat
    );
    foamDome.scale.set(1, 0.28, 1);
    foamDome.position.y = 0.08;
    foamGroup.add(foamDome);
    foamGroup.renderOrder = 4;
    rootGroup.add(foamGroup);

    // 7. Sparkling Crystal Ice Cubes (clink to bottom when empty, float UP as liquid fills!)
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#F4FAFC"),
      transparent: true,
      opacity: 0.44,
      roughness: 0.04,
      metalness: 0.05,
      ior: 1.31,
      reflectivity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.8,
      depthWrite: false,
    });
    const iceCoreMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#FFFFFF"),
      transparent: true,
      opacity: 0.34,
      roughness: 0.14,
      clearcoat: 0.85,
      depthWrite: false,
    });

    const iceSpecs = [
      { x: -0.26, yBottom: 0.46, yTop: 1.94, z: 0.12, rx: 0.32, ry: 0.5, rz: -0.2, s: 1.02 },
      { x: 0.22, yBottom: 0.48, yTop: 1.96, z: 0.18, rx: -0.24, ry: 1.1, rz: 0.3, s: 0.98 },
      { x: 0.1, yBottom: 0.46, yTop: 1.9, z: -0.24, rx: 0.38, ry: 2.1, rz: 0.14, s: 0.96 },
      { x: -0.2, yBottom: 0.78, yTop: 1.56, z: -0.16, rx: -0.36, ry: 0.8, rz: 0.4, s: 0.92 },
      { x: 0.22, yBottom: 0.8, yTop: 1.54, z: -0.02, rx: 0.22, ry: 1.7, rz: -0.32, s: 0.9 },
      { x: 0.0, yBottom: 1.08, yTop: 1.26, z: 0.14, rx: 0.48, ry: 2.6, rz: 0.18, s: 0.86 },
    ];
    const iceMeshes: THREE.Object3D[] = iceSpecs.map((spec, idx) => {
      const grp = new THREE.Group();
      const outerGeom = createIceChunkGeometry(idx * 3.1 + 1);
      const outerMesh = new THREE.Mesh(outerGeom, iceMat);
      const coreMesh = new THREE.Mesh(outerGeom, iceCoreMat);
      coreMesh.scale.setScalar(0.56);
      grp.add(outerMesh, coreMesh);
      grp.position.set(spec.x, spec.yBottom, spec.z);
      grp.rotation.set(spec.rx, spec.ry, spec.rz);
      grp.scale.setScalar(spec.s);
      grp.renderOrder = 4;
      rootGroup.add(grp);
      return grp;
    });

    // Expanding 3D Splash Ring
    const splashRingMat = new THREE.MeshBasicMaterial({
      color: "#FFF6E5",
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const splashRing = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.25, 36), splashRingMat);
    splashRing.rotation.x = -Math.PI / 2;
    splashRing.position.y = 0.3;
    splashRing.renderOrder = 5;
    rootGroup.add(splashRing);

    sceneHandlesRef.current.triggerIceDrop = () => {
      if (prefersReduced || visualPropsRef.current.isHot) return;
      const st = stateRef.current;
      st.iceFalling = true;
      st.splash = 1.0;
      st.sloshVelX += 0.4;
      iceSpecs.forEach((_, idx) => {
        st.iceY[idx] = 3.2 + idx * 0.45;
        st.iceVy[idx] = -0.9 - idx * 0.3;
      });
    };

    // 8. Glossy Coffee Jelly Cubes at Bottom
    const jellyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#2D1408"),
      roughness: 0.12,
      metalness: 0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.92,
    });
    const jellyGroup = new THREE.Group();
    const jellyGeom = new THREE.BoxGeometry(0.22, 0.18, 0.22);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const rad = i < 6 ? 0.3 : 0.1;
      const jm = new THREE.Mesh(jellyGeom, jellyMat);
      jm.position.set(
        Math.cos(a) * rad,
        0.34 + (i >= 6 ? 0.16 : seeded(i) * 0.03),
        Math.sin(a) * rad
      );
      jm.rotation.set(seeded(i + 2) * 0.45, seeded(i + 5) * 3, seeded(i + 8) * 0.35);
      jellyGroup.add(jm);
    }
    jellyGroup.renderOrder = 3;
    rootGroup.add(jellyGroup);

    // 9. Exterior Dew Droplets (only visible once cold glass has ice or cold liquid!)
    const dropCount = 120;
    const dropGeom = new THREE.SphereGeometry(0.011, 10, 10);
    const dropMat = new THREE.MeshPhysicalMaterial({
      color: "#FFFFFF",
      roughness: 0.03,
      metalness: 0.1,
      ior: 1.33,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.4,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const condensationMesh = new THREE.InstancedMesh(dropGeom, dropMat, dropCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dropCount; i++) {
      const t = 0.14 + seeded(i * 3 + 1) * 0.72;
      const y = 0.16 + t * 2.1;
      const rAtY = 0.65 + (0.92 - 0.65) * Math.pow(t, 0.92) + 0.005;
      const theta = seeded(i * 3 + 2) * Math.PI * 2;
      const scale = i % 7 === 0 ? 1.4 : 0.45 + seeded(i * 3 + 3) * 0.7;
      dummy.position.set(Math.cos(theta) * rAtY, y, Math.sin(theta) * rAtY);
      dummy.lookAt(0, y, 0);
      dummy.scale.set(scale, scale * 1.2, scale * 0.4);
      dummy.updateMatrix();
      condensationMesh.setMatrixAt(i, dummy.matrix);
    }
    condensationMesh.renderOrder = 8;
    rootGroup.add(condensationMesh);

    // 10. Effervescent Tonic / Citrus Rising Bubbles
    const bubbleCount = 24;
    const bubbleMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.55 }),
      bubbleCount
    );
    bubbleMesh.renderOrder = 4;
    rootGroup.add(bubbleMesh);

    // 11. Brushed Stainless 3D Bar Spoon
    const spoonMat = new THREE.MeshStandardMaterial({
      color: "#D8E0DC",
      metalness: 0.92,
      roughness: 0.18,
    });
    const spoonGroup = new THREE.Group();
    const spoonStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.02, 2.75, 16),
      spoonMat
    );
    spoonStem.position.y = 1.6;
    spoonGroup.add(spoonStem);
    const spoonHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), spoonMat);
    spoonHead.scale.set(1, 1.35, 0.35);
    spoonHead.position.y = 0.24;
    spoonGroup.add(spoonHead);
    spoonGroup.visible = false;
    spoonGroup.renderOrder = 5;
    rootGroup.add(spoonGroup);

    // 12. Overhead Metallic Barista Spout + Color-Matched Liquid Stream
    const pourGroup = new THREE.Group();
    const spoutMetal = new THREE.MeshStandardMaterial({
      color: "#8D9A93",
      metalness: 0.88,
      roughness: 0.22,
    });
    const spoutHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.18, 0.22, 24),
      spoutMetal
    );
    spoutHead.position.set(0, 3.65, 0);
    pourGroup.add(spoutHead);

    const spoutTip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.05, 0.16, 18),
      new THREE.MeshStandardMaterial({ color: "#C68D4E", metalness: 0.78, roughness: 0.24 })
    );
    spoutTip.position.set(0, 3.48, 0);
    pourGroup.add(spoutTip);

    const pourMat = new THREE.MeshPhysicalMaterial({
      color: "#4F220A",
      roughness: 0.12,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.95,
    });
    const pourStream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.05, 2.6, 20),
      pourMat
    );
    pourStream.position.set(0, 2.15, 0);
    pourGroup.add(pourStream);
    pourGroup.visible = false;
    pourGroup.renderOrder = 5;
    rootGroup.add(pourGroup);

    // 13. Rising Translucent Steam Ribbons (HOT Ceramic Mug with liquid)
    const steamGroup = new THREE.Group();
    const steamMat = new THREE.MeshBasicMaterial({
      color: "#FFFFFF",
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const steamMeshes: THREE.Mesh[] = [];
    for (let s = 0; s < 3; s++) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3((s - 1) * 0.26, 1.85, 0),
        new THREE.Vector3((s - 1) * 0.26 - 0.1, 2.25, 0.08),
        new THREE.Vector3((s - 1) * 0.26 + 0.12, 2.68, -0.06),
        new THREE.Vector3((s - 1) * 0.26 - 0.04, 3.05, 0.04),
      ]);
      const sm = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 20, 0.035, 8, false),
        steamMat
      );
      steamGroup.add(sm);
      steamMeshes.push(sm);
    }
    rootGroup.add(steamGroup);

    let lastShadowKey = "";
    const updateAppearance = () => {
      const vp = visualPropsRef.current;

      icedGlassMesh.visible = !vp.isHot;
      glassSheenMesh.visible = !vp.isHot;
      condensationMesh.visible = !vp.isHot && (vp.cubes > 0 || vp.targetFill > 0.05);
      mugGroup.visible = vp.isHot;
      steamGroup.visible = vp.isHot && vp.targetFill > 0.05;
      bubbleMesh.visible =
        !vp.isHot && vp.targetFill > 0.15 && (vp.isSparkling || vp.isCitrus);

      const scaleY = vp.isLarge ? 1.07 : 0.98;
      const scaleXZ = vp.isLarge ? 1.04 : 0.98;
      rootGroup.scale.set(scaleXZ, scaleY, scaleXZ);

      iceMeshes.forEach((m, idx) => {
        m.visible = !vp.isHot && idx < vp.cubes;
      });

      jellyGroup.visible = !vp.isHot && vp.finishKind === "jelly";

      // Dynamic layer ratios based ONLY on ingredients actually present
      const totalShare = Math.max(0.01, vp.targetFill);
      const espRaw = vp.hasBean ? 0.22 + vp.shots * 0.065 : 0;
      const syrRaw = vp.hasSyrup ? 0.14 + (vp.sweetPct / 100) * 0.08 : 0;

      const espFrac = vp.hasBean ? Math.min(0.65, Math.max(0.24, espRaw / totalShare)) : 0;
      const syrFrac = vp.hasSyrup ? Math.min(0.42, Math.max(0.16, syrRaw / totalShare)) : 0;

      const milkShare = !vp.hasMilk || vp.isBlack
        ? 0
        : vp.isSparkling || vp.isCitrus
          ? 0.28
          : Math.max(
              0.26,
              Math.min(0.84, (vp.milkPct / 100) * (1 - (vp.shots - 1) * 0.1))
            );

      liquidUniforms.uMilkShare.value = milkShare;
      liquidUniforms.uEspressoFrac.value = espFrac;
      liquidUniforms.uSyrupFrac.value = syrFrac;
      liquidUniforms.uHasBean.value = vp.hasBean ? 1 : 0;
      liquidUniforms.uHasMilk.value = vp.hasMilk ? 1 : 0;
      liquidUniforms.uHasSyrup.value = vp.hasSyrup ? 1 : 0;
      liquidUniforms.uIsBlack.value = vp.isBlack ? 1 : 0;
      liquidUniforms.uIsSparkling.value = vp.isSparkling ? 1 : 0;
      liquidUniforms.uIsCitrus.value = vp.isCitrus ? 1 : 0;
      liquidUniforms.uIsHot.value = vp.isHot ? 1 : 0;
      liquidUniforms.uBeanColor.value.set(vp.beanHex);
      liquidUniforms.uMilkColor.value.set(
        vp.isSparkling ? "#E4F2F0" : vp.isCitrus ? "#F5A62E" : vp.milkHex
      );
      liquidUniforms.uSyrupColor.value.set(vp.syrupHex);

      const causticTint = vp.isCitrus
        ? "#F5A62E"
        : vp.isSparkling
          ? "#B8DDD0"
          : vp.hasSyrup
            ? vp.syrupHex
            : "#C88B4E";
      const sKey = `${causticTint}-${vp.targetFill > 0.05}-${vp.isHot}`;
      if (sKey !== lastShadowKey) {
        lastShadowKey = sKey;
        const mat = shadowPlane.material as THREE.MeshBasicMaterial;
        if (mat.map) mat.map.dispose();
        mat.map = createShadowTexture(causticTint, vp.targetFill > 0.05, vp.isHot);
        mat.needsUpdate = true;
      }
    };

    sceneHandlesRef.current.updateAppearance = updateAppearance;
    updateAppearance();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(200, Math.round(entry.contentRect.width));
        const h = Math.max(150, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    const clock = new THREE.Clock();
    const desiredCamPos = new THREE.Vector3(0, 2.02, 5.85);
    const desiredLookAt = new THREE.Vector3(0, 1.16, 0);
    const bubbleDummy = new THREE.Object3D();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;
      const vp = visualPropsRef.current;

      // Smooth camera presets (slightly tighter framing on compact mobile stage)
      const compactMobile = (container.clientHeight || 395) < 250;
      if (st.cameraPreset === "top") {
        desiredCamPos.set(0, 4.9, 2.05);
        desiredLookAt.set(0, 1.35, 0);
      } else if (st.cameraPreset === "macro") {
        desiredCamPos.set(0, 1.12, 4.45);
        desiredLookAt.set(0, 1.05, 0);
      } else if (compactMobile) {
        desiredCamPos.set(0, 1.9, 5.45);
        desiredLookAt.set(0, 1.14, 0);
      } else {
        desiredCamPos.set(0, 2.1, 6.3);
        desiredLookAt.set(0, 1.2, 0);
      }
      const camLerp = prefersReduced ? 1 : Math.min(1, dt * 5.2);
      camera.position.lerp(desiredCamPos, camLerp);
      camTarget.lerp(desiredLookAt, camLerp);
      camera.lookAt(camTarget);

      // Smooth animated rising/falling liquid volume (0 -> 1)
      st.fillCurrent +=
        (st.fillTarget - st.fillCurrent) *
        (prefersReduced ? 1 : Math.min(1, dt * 4.8));

      const maxLiqScaleY = vp.isHot ? 0.72 : 1.0;
      const hasVisibleLiquid = st.fillCurrent > 0.015;
      liquidMesh.visible = hasVisibleLiquid;
      if (hasVisibleLiquid) {
        const yScale = Math.max(0.02, st.fillCurrent * maxLiqScaleY);
        const rScale = vp.isHot ? 0.96 : 0.74 + 0.26 * st.fillCurrent;
        liquidMesh.scale.set(rScale, yScale, rScale);
        liquidMesh.position.y = vp.isHot ? 0.2 : 0.23;
      }

      const liquidTopY =
        (vp.isHot ? 0.2 : 0.23) + st.fillCurrent * maxLiqScaleY * 1.92;

      // Foam rides cleanly on top of current liquid height
      const showFoam =
        hasVisibleLiquid &&
        (vp.finishKind === "coldfoam" || vp.finishKind === "microfoam");
      foamGroup.visible = showFoam;
      if (showFoam) {
        foamGroup.position.y = liquidTopY + 0.02;
        const fRad = vp.isHot ? 0.92 : 0.72 + 0.26 * st.fillCurrent;
        foamGroup.scale.set(
          fRad,
          vp.finishKind === "coldfoam" ? 1.1 : 0.7,
          fRad
        );
      }

      splashRing.position.y = Math.max(0.32, liquidTopY + 0.01);

      if (st.isHoldingPour) {
        st.pour = Math.min(1, st.pour + dt * 4.5);
        st.sloshVelX = Math.sin(elapsed * 14) * 0.22;
      } else if (st.pour > 0) {
        st.pour = Math.max(0, st.pour - dt * 0.75);
      }

      if (st.stir > 0) st.stir = Math.max(0, st.stir - dt * 0.56);
      if (st.splash > 0) st.splash = Math.max(0, st.splash - dt * 1.45);

      st.blendCurrent +=
        (st.blendTarget - st.blendCurrent) *
        (prefersReduced ? 1 : Math.min(1, dt * 4.5));

      st.sloshVelX = (st.sloshVelX - st.sloshX * 14 * dt) * Math.pow(0.08, dt);
      st.sloshX += st.sloshVelX * dt * 12;

      if (!st.dragging) {
        st.orbitVelY *= Math.pow(0.04, dt);
        const idleSpin = prefersReduced ? 0 : 0.14 * dt;
        st.orbitY += st.orbitVelY + idleSpin;
        st.orbitX += (0.13 - st.orbitX) * Math.min(1, dt * 3.0);
      }

      rootGroup.rotation.y = st.orbitY;
      rootGroup.rotation.x = st.orbitX;

      liquidUniforms.uTime.value = elapsed;
      liquidUniforms.uBlend.value = st.blendCurrent;
      liquidUniforms.uPour.value = st.pour;
      liquidUniforms.uSplash.value = st.splash;
      liquidUniforms.uSloshX.value = prefersReduced
        ? 0
        : st.sloshX + Math.sin(elapsed * 2.1) * 0.04;
      liquidUniforms.uSloshZ.value = prefersReduced
        ? 0
        : Math.cos(elapsed * 1.9) * 0.04;

      // Ice cube gravity + dynamic buoyancy matching current liquid fill!
      const buoyT = Math.max(0, Math.min(1, (st.fillCurrent - 0.12) / 0.88));
      let anyFalling = false;
      iceMeshes.forEach((m, idx) => {
        if (!m.visible) return;
        const spec = iceSpecs[idx];
        const restY = spec.yBottom + (spec.yTop - spec.yBottom) * buoyT;

        if (st.iceFalling && !prefersReduced) {
          st.iceVy[idx] -= 15.5 * dt;
          st.iceY[idx] += st.iceVy[idx] * dt;
          if (st.iceY[idx] <= restY) {
            st.iceY[idx] = restY;
            if (Math.abs(st.iceVy[idx]) > 0.65) {
              st.iceVy[idx] = -st.iceVy[idx] * 0.28;
              anyFalling = true;
            } else {
              st.iceVy[idx] = 0;
            }
          } else {
            anyFalling = true;
          }
          m.position.y = st.iceY[idx];
          m.rotation.x += dt * 2.1;
        } else {
          st.iceY[idx] += (restY - st.iceY[idx]) * (prefersReduced ? 1 : Math.min(1, dt * 5));
          const bobAmp = st.fillCurrent > 0.15 ? (st.stir > 0.02 ? 0.05 : 0.015) : 0;
          m.position.y =
            st.iceY[idx] +
            (prefersReduced ? 0 : Math.sin(elapsed * 2.4 + idx * 1.3) * bobAmp);
          m.rotation.y =
            spec.ry +
            (prefersReduced || st.fillCurrent <= 0.15
              ? 0
              : Math.sin(elapsed * 0.8 + idx) * 0.12 + st.stir * 2.1);
        }
      });
      if (!anyFalling) st.iceFalling = false;

      // Splash ring
      const splashEnergy = Math.max(st.splash, st.pour * 0.65);
      if (splashEnergy > 0.02 && hasVisibleLiquid && !prefersReduced) {
        const phase = (elapsed * 2.2) % 1;
        const sc = 0.5 + phase * 1.9;
        splashRing.scale.set(sc, sc, 1);
        splashRingMat.opacity = (1 - phase) * splashEnergy * 0.52;
      } else {
        splashRingMat.opacity = 0;
      }

      // Effervescent rising bubbles inside liquid
      if (bubbleMesh.visible && !prefersReduced) {
        const bubbleSpan = Math.max(0.25, liquidTopY - 0.35);
        for (let i = 0; i < bubbleCount; i++) {
          const speed = 0.45 + (i % 4) * 0.18;
          const prog = (seeded(i * 5 + 1) + elapsed * speed) % 1;
          const y = 0.34 + prog * bubbleSpan;
          const ang = seeded(i * 5 + 2) * Math.PI * 2 + elapsed * 0.4;
          const rad = 0.12 + seeded(i * 5 + 3) * 0.42;
          bubbleDummy.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
          const sc = 0.6 + (i % 3) * 0.42;
          bubbleDummy.scale.setScalar(sc);
          bubbleDummy.updateMatrix();
          bubbleMesh.setMatrixAt(i, bubbleDummy.matrix);
        }
        bubbleMesh.instanceMatrix.needsUpdate = true;
      }

      // Bar spoon vortex
      if (st.stir > 0.02 && hasVisibleLiquid && !prefersReduced) {
        spoonGroup.visible = true;
        const spinA = elapsed * 11.5;
        spoonGroup.position.set(Math.cos(spinA) * 0.24, 0, Math.sin(spinA) * 0.24);
        spoonGroup.rotation.z = Math.sin(spinA) * 0.15;
        spoonGroup.rotation.x = Math.cos(spinA) * 0.13;
      } else {
        spoonGroup.visible = false;
      }

      // Overhead pour stream reaches cleanly down to current liquid surface
      if (st.pour > 0.02 && !prefersReduced) {
        pourGroup.visible = true;
        if (st.pourKind === "milk") pourMat.color.set(vp.milkHex);
        else if (st.pourKind === "syrup") pourMat.color.set(vp.syrupHex);
        else if (st.pourKind === "citrus") pourMat.color.set("#F5A62E");
        else pourMat.color.set("#4C200A");

        const streamTop = 3.42;
        const streamBot = Math.max(0.28, liquidTopY - 0.05);
        const streamLen = Math.max(0.4, streamTop - streamBot);
        pourStream.position.y = streamBot + streamLen / 2;
        const pulse = 1 + Math.sin(elapsed * 26) * 0.12;
        pourStream.scale.set(pulse, (streamLen / 2.6) * Math.min(1, st.pour * 2.2), pulse);
        pourMat.opacity = Math.min(0.96, st.pour * 2.5);
      } else {
        pourGroup.visible = false;
      }

      if (steamGroup.visible && !prefersReduced) {
        steamMeshes.forEach((sm, idx) => {
          sm.position.y = ((elapsed * 0.28 + idx * 0.33) % 0.65) - 0.2;
          sm.rotation.y = Math.sin(elapsed * 1.4 + idx) * 0.25;
        });
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      coasterTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    sceneHandlesRef.current.updateAppearance?.();
  }, [
    isHot,
    isLarge,
    shots,
    hasBean,
    hasMilk,
    isBlack,
    isSparkling,
    isCitrus,
    hasSyrup,
    milkPct,
    sweetPct,
    cubes,
    finishKind,
    targetFill,
    bean?.visualHex,
    milk?.visualHex,
    syrup?.visualHex,
  ]);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    stateRef.current.dragging = true;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
    stateRef.current.dragAccum = 0;
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!stateRef.current.dragging) return;
    const dx = e.clientX - stateRef.current.lastX;
    const dy = e.clientY - stateRef.current.lastY;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;

    stateRef.current.orbitY += dx * 0.013;
    stateRef.current.orbitVelY = dx * 0.009;
    stateRef.current.orbitX = Math.max(
      -0.16,
      Math.min(0.45, stateRef.current.orbitX + dy * 0.005)
    );
    stateRef.current.sloshVelX = Math.max(
      -0.75,
      Math.min(0.75, stateRef.current.sloshVelX + dx * 0.01)
    );

    stateRef.current.dragAccum += Math.abs(dx);
    if (
      stateRef.current.dragAccum > 180 &&
      !stateRef.current.stirredProp &&
      stateRef.current.fillTarget > 0.1
    ) {
      stateRef.current.onUserStir?.(true);
    }
  }

  function handlePointerUp() {
    stateRef.current.dragging = false;
  }

  function handleDoubleClick() {
    if (stateRef.current.fillTarget <= 0.05) return;
    stateRef.current.stir = 1;
    stateRef.current.sloshVelX += 0.52;
    stateRef.current.onUserStir?.(!stateRef.current.stirredProp);
  }

  if (webglError) {
    return (
      <div className="flex h-[360px] w-full items-center justify-center rounded-[20px] bg-white/60 p-6 text-center text-xs text-[#525E57]">
        Pratinjau 3D membutuhkan WebGL di peramban Anda.
      </div>
    );
  }

  return (
    <div className="relative flex w-full flex-col items-center">
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        role="img"
        aria-label={
          targetFill <= 0.02
            ? `Gelas ${isHot ? "keramik panas" : "kaca dingin"} kosong siap diisi sesukamu. Geser untuk memutar 360 derajat.`
            : `Model 3D interaktif racikan kopi ${isHot ? "panas" : "dingin"} terisi ${Math.round(targetFill * 100)} persen.`
        }
        className="h-[176px] w-full max-w-[480px] cursor-grab touch-none select-none active:cursor-grabbing md:h-[320px] lg:h-[460px]"
      />
    </div>
  );
}
