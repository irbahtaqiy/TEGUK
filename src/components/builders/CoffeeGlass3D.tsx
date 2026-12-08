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
 * Procedural backlit botanical cafe studio environment map for PMREM.
 * Pairs bright studio softboxes with dark negative-fill flags so borosilicate glass
 * renders razor-sharp photographic Fresnel reflections.
 */
function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#E8EFEA");

  const topLight = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#FFFDF7").multiplyScalar(2.4),
      side: THREE.DoubleSide,
    })
  );
  topLight.position.set(0, 7, 0);
  topLight.rotation.x = Math.PI / 2;
  envScene.add(topLight);

  const leftSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 11),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#FFFFFF").multiplyScalar(3.3),
      side: THREE.DoubleSide,
    })
  );
  leftSoftbox.position.set(-5.8, 1.5, 3.2);
  leftSoftbox.lookAt(0, 1, 0);
  envScene.add(leftSoftbox);

  const rightStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 10),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#FFF4E4").multiplyScalar(2.7),
      side: THREE.DoubleSide,
    })
  );
  rightStrip.position.set(5.6, 1.4, 2.6);
  rightStrip.lookAt(0, 1, 0);
  envScene.add(rightStrip);

  const darkFlagMat = new THREE.MeshBasicMaterial({
    color: "#141A16",
    side: THREE.DoubleSide,
  });
  const leftFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 12), darkFlagMat);
  leftFlag.position.set(-6.4, 1, -2.5);
  leftFlag.lookAt(0, 1, 0);
  envScene.add(leftFlag);

  const rightFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 12), darkFlagMat);
  rightFlag.position.set(6.4, 1, -2.5);
  rightFlag.lookAt(0, 1, 0);
  envScene.add(rightFlag);

  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({ color: "#EDE6DA", side: THREE.DoubleSide })
  );
  floorBounce.position.set(0, -4, 0);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return rt.texture;
}

function createTumblerGeometry(
  height: number,
  topR: number,
  botR: number
): THREE.LatheGeometry {
  const wall = 0.055;
  const punt = 0.21;
  const pts: THREE.Vector2[] = [];

  pts.push(new THREE.Vector2(0.001, 0.0));
  pts.push(new THREE.Vector2(botR - 0.12, 0.0));
  pts.push(new THREE.Vector2(botR - 0.04, 0.025));
  pts.push(new THREE.Vector2(botR, 0.095));

  const steps = 16;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const y = 0.095 + t * (height - 0.125);
    const curve = Math.pow(t, 0.92);
    const r = botR + (topR - botR) * curve;
    pts.push(new THREE.Vector2(r, y));
  }

  pts.push(new THREE.Vector2(topR - wall * 0.25, height));
  pts.push(new THREE.Vector2(topR - wall * 0.75, height));
  pts.push(new THREE.Vector2(topR - wall, height - 0.03));

  for (let i = steps - 1; i >= 0; i--) {
    const t = i / steps;
    const y = punt + 0.06 + t * (height - 0.03 - (punt + 0.06));
    const curve = Math.pow(t, 0.92);
    const r = botR - wall + (topR - botR) * curve;
    pts.push(new THREE.Vector2(r, y));
  }

  pts.push(new THREE.Vector2(botR - wall - 0.08, punt));
  pts.push(new THREE.Vector2(0.001, punt + 0.012));

  const geom = new THREE.LatheGeometry(pts, 72);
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
  const geom = new THREE.BoxGeometry(0.42, 0.36, 0.4, 5, 5, 5);
  const pos = geom.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const len = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
    const sphereVec = v.clone().normalize().multiplyScalar(0.245);
    v.lerp(sphereVec, 0.34);
    const n =
      Math.sin(v.x * 11 + seedOffset) *
      Math.cos(v.y * 13 + seedOffset * 1.7) *
      Math.sin(v.z * 9 + seedOffset * 0.8);
    v.multiplyScalar(1 + n * 0.065 + (len > 0.18 ? 0.015 : 0));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geom.computeVertexNormals();
  return geom;
}

/** Sculpted 3D roasted coffee bean mesh (oval with center crease) */
function createCoffeeBeanMesh(): THREE.Group {
  const g = new THREE.Group();
  const beanMat = new THREE.MeshPhysicalMaterial({
    color: "#3A1C0E",
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.42,
    clearcoatRoughness: 0.25,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), beanMat);
  body.scale.set(0.82, 1.18, 0.62);
  g.add(body);

  const grooveMat = new THREE.MeshBasicMaterial({ color: "#1A0B05" });
  const groove = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.16, 0.025), grooveMat);
  groove.position.z = 0.048;
  groove.rotation.z = 0.08;
  g.add(groove);
  return g;
}

/** Sculpted 3D juicy orange citrus wheel slice */
function createCitrusSliceMesh(): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#F08C14";
  ctx.beginPath();
  ctx.arc(64, 64, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFF4DB";
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFA933";
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2 + 0.08;
    const a1 = ((i + 1) / 8) * Math.PI * 2 - 0.08;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.arc(64, 64, 49, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.22,
    clearcoat: 0.6,
    transparent: true,
    opacity: 0.94,
  });
  return new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.045, 28), mat);
}

/** Sculpted 3D botanical pandan leaf */
function createPandanLeafMesh(): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.32);
  shape.quadraticCurveTo(0.11, 0, 0, 0.36);
  shape.quadraticCurveTo(-0.11, 0, 0, -0.32);
  const geom = new THREE.ShapeGeometry(shape, 12);
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#3F7C4D",
    roughness: 0.35,
    clearcoat: 0.4,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geom, mat);
}

function createCausticCanvasTexture(tintHex: string, isHot: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 256);

  const sh = ctx.createRadialGradient(136, 132, 16, 146, 134, 114);
  sh.addColorStop(0, "rgba(28, 34, 30, 0.28)");
  sh.addColorStop(0.52, "rgba(28, 34, 30, 0.11)");
  sh.addColorStop(1, "rgba(28, 34, 30, 0)");
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(144, 134, 110, 82, 0.08, 0, Math.PI * 2);
  ctx.fill();

  if (!isHot) {
    const [r, g, b] = hexToRgb01(tintHex).map((n) => Math.round(n * 255));
    const ca = ctx.createRadialGradient(178, 142, 4, 178, 142, 66);
    ca.addColorStop(
      0,
      `rgba(${Math.min(255, r + 88)}, ${Math.min(255, g + 64)}, ${Math.min(255, b + 24)}, 0.58)`
    );
    ca.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.24)`);
    ca.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = ca;
    ctx.beginPath();
    ctx.ellipse(178, 142, 62, 36, 0.12, 0, Math.PI * 2);
    ctx.fill();

    const core = ctx.createRadialGradient(168, 138, 1, 168, 138, 24);
    core.addColorStop(0, "rgba(255, 248, 228, 0.7)");
    core.addColorStop(1, "rgba(255, 248, 228, 0)");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.ellipse(168, 138, 24, 12, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const contact = ctx.createRadialGradient(128, 128, 14, 128, 128, 66);
  contact.addColorStop(0, "rgba(24, 28, 25, 0.34)");
  contact.addColorStop(0.75, "rgba(24, 28, 25, 0.14)");
  contact.addColorStop(1, "rgba(24, 28, 25, 0)");
  ctx.fillStyle = contact;
  ctx.beginPath();
  ctx.arc(128, 128, 66, 0, Math.PI * 2);
  ctx.fill();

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
      float tilt = pos.x * uSloshX * 0.24 + pos.z * uSloshZ * 0.24;
      float radial = length(pos.xz);
      float ripple = sin(radial * 16.0 - uTime * 10.5) * (0.012 + uPour * 0.048 + uSplash * 0.065);
      float gentleWave = sin(pos.x * 5.0 + uTime * 3.2) * (0.006 + abs(uSloshX) * 0.02);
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
  uniform float uHasSyrup;
  uniform float uIsBlack;
  uniform float uIsSparkling;
  uniform float uIsCitrus;
  uniform float uIsHot;
  uniform float uHeight;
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

    vec3 swirlCoord = vec3(cos(angle) * 1.9, vNormY * 4.4 - uTime * 0.1, sin(angle) * 1.9);
    float marble = fbm(swirlCoord);
    float fineCloud = fbm(swirlCoord * 2.3 + vec3(marble * 1.1));

    vec3 cremaCol = vec3(0.84, 0.56, 0.29);
    vec3 espDeep = mix(uBeanColor, vec3(0.14, 0.055, 0.02), 0.35);
    vec3 espAmber = mix(uBeanColor, cremaCol, 0.42);

    vec3 stirredCol = uIsBlack > 0.5
      ? mix(espDeep, vec3(0.36, 0.15, 0.06), 0.28)
      : uIsCitrus > 0.5
        ? vec3(0.72, 0.40, 0.14)
        : uIsSparkling > 0.5
          ? vec3(0.46, 0.25, 0.13)
          : mixCoffeeMilk(uBeanColor, uMilkColor, uMilkShare);

    vec3 col = uIsBlack > 0.5
      ? mix(espDeep, vec3(0.45, 0.20, 0.07), (1.0 - fresnel) * 0.55)
      : mix(uMilkColor, stirredCol, pow(uBlend, 0.85));

    if (uIsBlack < 0.5 && uBlend < 0.96) {
      float layerStrength = pow(1.0 - uBlend, 0.85);
      float cutoff = 1.0 - uEspressoFrac;
      float cloudWave = (marble - 0.46) * 0.28 + (fineCloud - 0.5) * 0.14;
      float espMask = smoothstep(cutoff - 0.16 + cloudWave, cutoff + 0.08 + cloudWave * 0.4, vNormY);
      vec3 espTone = mix(espAmber, espDeep, smoothstep(cutoff, 1.0, vNormY));
      float kissFringe = smoothstep(cutoff - 0.22 + cloudWave, cutoff - 0.02 + cloudWave, vNormY) * (1.0 - espMask);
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

      vec3 syrupDeep = mix(uSyrupColor, vec3(0.18, 0.06, 0.015), 0.32);
      vec3 syrupGlow = mix(uSyrupColor, vec3(0.95, 0.62, 0.22), 0.35);
      vec3 sCol = mix(syrupDeep, syrupGlow, (1.0 - fresnel) * 0.52);

      col = mix(col, sCol, clamp(max(poolMask * 0.94, dripMask), 0.0, 1.0) * sAlpha);
    }

    if (uBlend > 0.25 && uIsBlack < 0.5) {
      float vortex = sin(angle * 3.0 + vNormY * 7.0 - uTime * 2.4) * 0.5 + 0.5;
      col = mix(col, mix(col, cremaCol, 0.24), vortex * 0.14 * uBlend);
      col *= mix(0.86, 1.05, vNormY);
    }

    bool isTopFace = N.y > 0.65;
    if (isTopFace) {
      float r = length(vLocalPos.xz) / 0.82;
      if (uIsHot > 0.5 && uIsBlack < 0.5) {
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
    }

    vec3 L = normalize(vec3(-0.65, 0.85, 0.6));
    float diff = dot(N, L) * 0.5 + 0.5;
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), isTopFace ? 48.0 : 28.0);

    col *= mix(0.84, 1.08, diff);
    col = mix(col, col * vec3(0.76, 0.72, 0.70), fresnel * 0.42);
    col += vec3(1.0, 0.96, 0.88) * spec * (isTopFace ? 0.36 : 0.14);

    float alpha = uIsSparkling > 0.5 ? 0.68 : (uIsBlack > 0.5 ? 0.92 : 0.98);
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

  const stateRef = useRef({
    blendTarget: config.stirred ? 1 : 0,
    blendCurrent: config.stirred ? 1 : 0,
    pour: 0,
    pourKind: pourKind as PourKind,
    isHoldingPour,
    stir: 0,
    splash: 0,
    sloshX: 0,
    sloshVelX: 0,
    orbitY: -0.22,
    orbitX: 0.14,
    orbitVelY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    dragAccum: 0,
    stirredProp: Boolean(config.stirred),
    cameraPreset: cameraPreset as CameraPreset,
    onUserStir,
    // Ice falling physics states (6 cubes)
    iceY: [1.97, 2.0, 1.94, 1.56, 1.54, 1.24],
    iceVy: [0, 0, 0, 0, 0, 0],
    iceFalling: false,
  });

  stateRef.current.blendTarget = config.stirred ? 1 : 0;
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

  const vessel = componentsByCode.get(config.vessel);
  const bean = componentsByCode.get(config.bean);
  const shot = componentsByCode.get(config.shot);
  const milk = componentsByCode.get(config.milk);
  const syrup = componentsByCode.get(config.syrup);
  const ice = componentsByCode.get(config.ice);
  const finishing = componentsByCode.get(config.finishing);

  const isHot = (vessel?.visualMeta.temp as string) === "HOT";
  const isLarge = (vessel?.visualMeta.size as string) === "LRG";
  const shots = (shot?.visualMeta.shots as number) || 2;
  const isBlack = Boolean(milk?.visualMeta.isBlack);
  const isSparkling = Boolean(milk?.visualMeta.isSparkling);
  const isCitrus = Boolean(milk?.visualMeta.isCitrus);
  const isPandan = config.syrup === "syrup_pandan";
  const hasSyrup = Boolean(syrup?.visualMeta.hasLayer);
  const milkPct = config.milkRatioPct ?? 60;
  const sweetPct = config.sweetnessPct ?? 75;
  const cubes = isHot ? 0 : ((ice?.visualMeta.cubes as number) ?? 5);
  const finishKind = (finishing?.visualMeta.kind as string) || "none";

  const visualPropsRef = useRef({
    isHot,
    isLarge,
    shots,
    isBlack,
    isSparkling,
    isCitrus,
    isPandan,
    hasSyrup,
    milkPct,
    sweetPct,
    cubes,
    finishKind,
    beanHex: bean?.visualHex || "#3C2014",
    milkHex: milk?.visualHex || "#FAF4E8",
    syrupHex: syrup?.visualHex || "#7C350D",
  });

  visualPropsRef.current = {
    isHot,
    isLarge,
    shots,
    isBlack,
    isSparkling,
    isCitrus,
    isPandan,
    hasSyrup,
    milkPct,
    sweetPct,
    cubes,
    finishKind,
    beanHex: bean?.visualHex || "#3C2014",
    milkHex: milk?.visualHex || "#FAF4E8",
    syrupHex: syrup?.visualHex || "#7C350D",
  };

  useEffect(() => {
    if (pourTrigger > 0) {
      stateRef.current.pour = 1;
      stateRef.current.sloshVelX += 0.36;
    }
  }, [pourTrigger]);

  useEffect(() => {
    if (stirTrigger > 0) {
      stateRef.current.stir = 1;
      stateRef.current.sloshVelX += 0.48;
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

    const width = container.clientWidth || 440;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 30);
    camera.position.set(0, 2.04, 5.7);
    const camTarget = new THREE.Vector3(0, 1.18, 0);
    camera.lookAt(camTarget);

    const keyLight = new THREE.DirectionalLight("#FFF9EE", 2.35);
    keyLight.position.set(-4.2, 6.5, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#E5F2EA", 1.15);
    rimLight.position.set(4.5, 3.8, -3.2);
    scene.add(rimLight);

    const ambLight = new THREE.AmbientLight("#FAF7F2", 0.74);
    scene.add(ambLight);

    const rootGroup = new THREE.Group();
    rootGroup.position.y = 0.04;
    scene.add(rootGroup);

    // 1. Tabletop Shadow + Refracted Caustic Disc
    const causticPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.6),
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        opacity: 0.96,
      })
    );
    causticPlane.rotation.x = -Math.PI / 2;
    causticPlane.position.y = -0.01;
    rootGroup.add(causticPlane);

    // 2. Iced Borosilicate Glass Tumbler + Photographic Fresnel Sheen Overlay
    const tumblerGeom = createTumblerGeometry(2.45, 0.92, 0.65);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#FBFDFB"),
      transmission: 0.93,
      opacity: 1,
      transparent: true,
      roughness: 0.035,
      metalness: 0,
      ior: 1.52,
      thickness: 0.45,
      specularIntensity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      attenuationColor: new THREE.Color("#E5F0EA"),
      attenuationDistance: 4.5,
      envMapIntensity: 1.7,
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
          float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 3.2);

          vec3 L1 = normalize(vec3(-0.82, 0.25, 0.52));
          vec3 H1 = normalize(L1 + V);
          float softbox = smoothstep(0.92, 0.992, max(dot(N, H1), 0.0));

          vec3 L2 = normalize(vec3(0.84, 0.2, 0.5));
          vec3 H2 = normalize(L2 + V);
          float rightGlint = smoothstep(0.965, 0.998, max(dot(N, H2), 0.0));

          float rimGleam = smoothstep(2.38, 2.45, vLocalPos.y) * 0.65;
          float puntGleam = (1.0 - smoothstep(0.02, 0.23, vLocalPos.y)) * fresnel * 0.55;

          float whiteSpec = clamp(softbox * 0.42 + rightGlint * 0.52 + rimGleam + puntGleam, 0.0, 0.85);
          vec3 edgeTint = mix(vec3(0.16, 0.22, 0.19), vec3(1.0, 0.99, 0.97), clamp(whiteSpec * 1.4, 0.0, 1.0));
          float alpha = clamp(fresnel * 0.28 + whiteSpec * 0.58, 0.0, 0.72);
          gl_FragColor = vec4(edgeTint, alpha);
        }
      `,
    });
    const glassSheenMesh = new THREE.Mesh(tumblerGeom, glassSheenMat);
    glassSheenMesh.scale.setScalar(1.003);
    glassSheenMesh.renderOrder = 7;
    rootGroup.add(glassSheenMesh);

    // 3. Hot Matte Stoneware Ceramic Mug + Curved Handle
    const mugGroup = new THREE.Group();
    const mugMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#F4EDE2"),
      roughness: 0.54,
      metalness: 0.02,
      clearcoat: 0.24,
      clearcoatRoughness: 0.35,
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

    // 4. Multi-Phase 3D Liquid Mesh with Custom GLSL Shader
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
      uHasSyrup: { value: 1 },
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

    const liquidGeom = new THREE.CylinderGeometry(0.825, 0.59, 1.92, 64, 24, false);
    liquidGeom.translate(0, 1.92 / 2, 0);
    const liquidMesh = new THREE.Mesh(liquidGeom, liquidMat);
    liquidMesh.position.y = 0.22;
    liquidMesh.renderOrder = 2;
    rootGroup.add(liquidMesh);

    // 5. Whipped Sea Salt Cold Foam / Steamed Microfoam 3D Cap
    const foamMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#FFFDF8"),
      roughness: 0.62,
      metalness: 0,
      clearcoat: 0.14,
      sheen: 0.5,
      sheenColor: new THREE.Color("#F5E7D2"),
    });
    const foamGroup = new THREE.Group();
    const foamBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.83, 0.81, 0.22, 48),
      foamMat
    );
    foamGroup.add(foamBase);
    const foamDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.83, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.42),
      foamMat
    );
    foamDome.scale.set(1, 0.28, 1);
    foamDome.position.y = 0.08;
    foamGroup.add(foamDome);
    foamGroup.renderOrder = 4;
    rootGroup.add(foamGroup);

    // 6. Sculpted 3D Crystal Ice Cubes with Gravity Drop & Splash Buoyancy
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#FAF3E8"),
      transparent: true,
      opacity: 0.48,
      roughness: 0.06,
      metalness: 0.04,
      ior: 1.31,
      reflectivity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.4,
      depthWrite: false,
    });
    const iceCoreMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#FFFFFF"),
      transparent: true,
      opacity: 0.28,
      roughness: 0.16,
      clearcoat: 0.8,
      depthWrite: false,
    });

    const iceSpecs = [
      { x: -0.32, y: 1.97, z: 0.14, rx: 0.35, ry: 0.5, rz: -0.22, s: 1.06 },
      { x: 0.22, y: 2.0, z: 0.24, rx: -0.28, ry: 1.1, rz: 0.34, s: 1.02 },
      { x: 0.14, y: 1.94, z: -0.3, rx: 0.42, ry: 2.1, rz: 0.16, s: 1.0 },
      { x: -0.26, y: 1.56, z: -0.2, rx: -0.4, ry: 0.8, rz: 0.44, s: 0.94 },
      { x: 0.28, y: 1.54, z: -0.02, rx: 0.24, ry: 1.7, rz: -0.35, s: 0.92 },
      { x: -0.02, y: 1.24, z: 0.18, rx: 0.52, ry: 2.6, rz: 0.2, s: 0.88 },
    ];
    const iceMeshes: THREE.Object3D[] = iceSpecs.map((spec, idx) => {
      const grp = new THREE.Group();
      const outerGeom = createIceChunkGeometry(idx * 3.1 + 1);
      const outerMesh = new THREE.Mesh(outerGeom, iceMat);
      const coreMesh = new THREE.Mesh(outerGeom, iceCoreMat);
      coreMesh.scale.setScalar(0.58);
      grp.add(outerMesh, coreMesh);
      grp.position.set(spec.x, spec.y, spec.z);
      grp.rotation.set(spec.rx, spec.ry, spec.rz);
      grp.scale.setScalar(spec.s);
      grp.renderOrder = 4;
      rootGroup.add(grp);
      return grp;
    });

    // Expanding 3D Splash Ring on Liquid Surface
    const splashRingMat = new THREE.MeshBasicMaterial({
      color: "#FFF6E5",
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const splashRing = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.26, 36), splashRingMat);
    splashRing.rotation.x = -Math.PI / 2;
    splashRing.position.y = 2.15;
    splashRing.renderOrder = 5;
    rootGroup.add(splashRing);

    sceneHandlesRef.current.triggerIceDrop = () => {
      if (prefersReduced || visualPropsRef.current.isHot) return;
      const st = stateRef.current;
      st.iceFalling = true;
      st.splash = 1.0;
      st.sloshVelX += 0.45;
      iceSpecs.forEach((_, idx) => {
        st.iceY[idx] = 3.4 + idx * 0.48;
        st.iceVy[idx] = -0.8 - idx * 0.35;
      });
    };

    // 7. Glossy 3D Coffee Jelly Cubes
    const jellyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#2D1408"),
      roughness: 0.14,
      metalness: 0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transmission: 0.25,
      transparent: true,
    });
    const jellyGroup = new THREE.Group();
    const jellyGeom = new THREE.BoxGeometry(0.24, 0.19, 0.24);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const rad = i < 6 ? 0.32 : 0.12;
      const jm = new THREE.Mesh(jellyGeom, jellyMat);
      jm.position.set(
        Math.cos(a) * rad,
        0.34 + (i >= 6 ? 0.17 : seeded(i) * 0.04),
        Math.sin(a) * rad
      );
      jm.rotation.set(seeded(i + 2) * 0.5, seeded(i + 5) * 3, seeded(i + 8) * 0.4);
      jellyGroup.add(jm);
    }
    jellyGroup.renderOrder = 3;
    rootGroup.add(jellyGroup);

    // 8. 360-Degree Exterior Water Condensation Micro-Droplets
    const dropCount = 140;
    const dropGeom = new THREE.SphereGeometry(0.012, 10, 10);
    const dropMat = new THREE.MeshPhysicalMaterial({
      color: "#FFFFFF",
      roughness: 0.03,
      metalness: 0.12,
      ior: 1.33,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.4,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const condensationMesh = new THREE.InstancedMesh(dropGeom, dropMat, dropCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dropCount; i++) {
      const t = 0.14 + seeded(i * 3 + 1) * 0.72;
      const y = 0.16 + t * 2.12;
      const rAtY = 0.65 + (0.92 - 0.65) * Math.pow(t, 0.92) + 0.005;
      const theta = seeded(i * 3 + 2) * Math.PI * 2;
      const scale = i % 7 === 0 ? 1.45 : 0.45 + seeded(i * 3 + 3) * 0.75;
      dummy.position.set(Math.cos(theta) * rAtY, y, Math.sin(theta) * rAtY);
      dummy.lookAt(0, y, 0);
      dummy.scale.set(scale, scale * 1.22, scale * 0.42);
      dummy.updateMatrix();
      condensationMesh.setMatrixAt(i, dummy.matrix);
    }
    condensationMesh.renderOrder = 8;
    rootGroup.add(condensationMesh);

    // 9. Effervescent 3D Tonic/Citrus Bubbles Rising Inside Liquid
    const bubbleCount = 24;
    const bubbleMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.02, 8, 8),
      new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.55 }),
      bubbleCount
    );
    bubbleMesh.renderOrder = 4;
    rootGroup.add(bubbleMesh);

    // 10. Floating 3D Orbiting Botanical Props Around Glass (Beans, Citrus Wheels, Pandan Leaves!)
    const orbitPropsGroup = new THREE.Group();
    scene.add(orbitPropsGroup);

    const floatingBeans = Array.from({ length: 4 }, (_, i) => {
      const b = createCoffeeBeanMesh();
      const angle = (i / 4) * Math.PI * 2 + 0.5;
      b.userData = {
        angle,
        radius: 1.56 + (i % 2) * 0.24,
        baseY: 0.7 + i * 0.42,
        speed: 0.4 + i * 0.08,
      };
      orbitPropsGroup.add(b);
      return b;
    });

    const floatingCitrus = Array.from({ length: 2 }, (_, i) => {
      const sl = createCitrusSliceMesh();
      sl.userData = {
        angle: i * Math.PI + 0.9,
        radius: 1.65,
        baseY: 1.15 + i * 0.55,
      };
      orbitPropsGroup.add(sl);
      return sl;
    });

    const floatingPandan = Array.from({ length: 2 }, (_, i) => {
      const lf = createPandanLeafMesh();
      lf.userData = {
        angle: i * Math.PI + 0.3,
        radius: 1.58,
        baseY: 1.05 + i * 0.55,
      };
      orbitPropsGroup.add(lf);
      return lf;
    });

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

    // 12. 3D Overhead Metallic Barista Spout + Color-Matched Liquid Pouring Stream!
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
      new THREE.CylinderGeometry(0.036, 0.05, 1.85, 20),
      pourMat
    );
    pourStream.position.set(0, 2.58, 0);
    pourGroup.add(pourStream);
    pourGroup.visible = false;
    pourGroup.renderOrder = 5;
    rootGroup.add(pourGroup);

    // 13. Rising Translucent Steam Ribbons (HOT Ceramic Mug)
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

    let lastCausticKey = "";
    const updateAppearance = () => {
      const vp = visualPropsRef.current;

      icedGlassMesh.visible = !vp.isHot;
      glassSheenMesh.visible = !vp.isHot;
      condensationMesh.visible = !vp.isHot;
      mugGroup.visible = vp.isHot;
      steamGroup.visible = vp.isHot;
      bubbleMesh.visible = !vp.isHot && (vp.isSparkling || vp.isCitrus);

      // Orbiting 3D botanical props adapt to active recipe!
      floatingCitrus.forEach((m) => {
        m.visible = vp.isCitrus;
      });
      floatingPandan.forEach((m) => {
        m.visible = vp.isPandan;
      });

      const scaleY = vp.isLarge ? 1.07 : 0.98;
      const scaleXZ = vp.isLarge ? 1.04 : 0.98;
      rootGroup.scale.set(scaleXZ, scaleY, scaleXZ);

      if (vp.isHot) {
        liquidMesh.scale.set(0.96, 0.72, 0.96);
        liquidMesh.position.y = 0.2;
        pourGroup.position.y = -0.38;
        splashRing.position.y = 1.6;
      } else {
        liquidMesh.scale.set(1, 1, 1);
        liquidMesh.position.y = 0.22;
        pourGroup.position.y = 0;
        splashRing.position.y = 2.15;
      }

      const showFoam = vp.finishKind === "coldfoam" || vp.finishKind === "microfoam";
      foamGroup.visible = showFoam;
      foamGroup.position.y = vp.isHot ? 1.56 : 2.12;
      foamGroup.scale.set(
        vp.isHot ? 0.92 : 0.98,
        vp.finishKind === "coldfoam" ? 1.15 : 0.72,
        vp.isHot ? 0.92 : 0.98
      );

      iceMeshes.forEach((m, idx) => {
        m.visible = !vp.isHot && idx < vp.cubes;
      });

      jellyGroup.visible = !vp.isHot && vp.finishKind === "jelly";

      const espFrac = Math.min(0.36, 0.16 + vp.shots * 0.065);
      const milkShare = vp.isBlack
        ? 0
        : vp.isSparkling || vp.isCitrus
          ? 0.28
          : Math.max(
              0.24,
              Math.min(0.84, (vp.milkPct / 100) * (1 - (vp.shots - 1) * 0.12))
            );

      liquidUniforms.uMilkShare.value = milkShare;
      liquidUniforms.uEspressoFrac.value = espFrac;
      liquidUniforms.uSyrupFrac.value = vp.hasSyrup
        ? 0.12 + (vp.sweetPct / 100) * 0.16
        : 0;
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
      const cKey = `${causticTint}-${vp.isHot}`;
      if (cKey !== lastCausticKey) {
        lastCausticKey = cKey;
        const mat = causticPlane.material as THREE.MeshBasicMaterial;
        if (mat.map) mat.map.dispose();
        mat.map = createCausticCanvasTexture(causticTint, vp.isHot);
        mat.needsUpdate = true;
      }
    };

    sceneHandlesRef.current.updateAppearance = updateAppearance;
    updateAppearance();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, Math.round(entry.contentRect.width));
        const h = Math.max(280, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    const clock = new THREE.Clock();
    const desiredCamPos = new THREE.Vector3(0, 2.04, 5.7);
    const desiredLookAt = new THREE.Vector3(0, 1.18, 0);
    const bubbleDummy = new THREE.Object3D();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;
      const vp = visualPropsRef.current;

      // Smooth cinematic camera preset transitions
      if (st.cameraPreset === "top") {
        desiredCamPos.set(0, 4.9, 2.05);
        desiredLookAt.set(0, 1.4, 0);
      } else if (st.cameraPreset === "macro") {
        desiredCamPos.set(0, 1.12, 4.45);
        desiredLookAt.set(0, 1.05, 0);
      } else {
        desiredCamPos.set(0, 2.04, 5.7);
        desiredLookAt.set(0, 1.18, 0);
      }
      const camLerp = prefersReduced ? 1 : Math.min(1, dt * 5.2);
      camera.position.lerp(desiredCamPos, camLerp);
      camTarget.lerp(desiredLookAt, camLerp);
      camera.lookAt(camTarget);

      // Hold-to-Pour keeps stream & ripples actively flowing!
      if (st.isHoldingPour) {
        st.pour = Math.min(1, st.pour + dt * 4.5);
        st.sloshVelX = Math.sin(elapsed * 14) * 0.22;
      } else if (st.pour > 0) {
        st.pour = Math.max(0, st.pour - dt * 0.72);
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
        const idleSpin = prefersReduced ? 0 : 0.18 * dt;
        st.orbitY += st.orbitVelY + idleSpin;
        st.orbitX += (0.14 - st.orbitX) * Math.min(1, dt * 3.0);
      }

      rootGroup.rotation.y = st.orbitY;
      rootGroup.rotation.x = st.orbitX;

      liquidUniforms.uTime.value = elapsed;
      liquidUniforms.uBlend.value = st.blendCurrent;
      liquidUniforms.uPour.value = st.pour;
      liquidUniforms.uSplash.value = st.splash;
      liquidUniforms.uSloshX.value = prefersReduced
        ? 0
        : st.sloshX + Math.sin(elapsed * 2.1) * 0.05;
      liquidUniforms.uSloshZ.value = prefersReduced
        ? 0
        : Math.cos(elapsed * 1.9) * 0.05;

      // Ice cube gravity drop physics + floating wave buoyancy!
      if (!prefersReduced) {
        let anyFalling = false;
        iceMeshes.forEach((m, idx) => {
          if (!m.visible) return;
          const spec = iceSpecs[idx];
          if (st.iceFalling) {
            st.iceVy[idx] -= 15.5 * dt;
            st.iceY[idx] += st.iceVy[idx] * dt;
            if (st.iceY[idx] <= spec.y) {
              st.iceY[idx] = spec.y;
              if (Math.abs(st.iceVy[idx]) > 0.6) {
                st.iceVy[idx] = -st.iceVy[idx] * 0.32;
                anyFalling = true;
              } else {
                st.iceVy[idx] = 0;
              }
            } else {
              anyFalling = true;
            }
            m.position.y = st.iceY[idx];
            m.rotation.x += dt * 2.4;
          } else {
            const stirBoost = st.stir > 0.02 ? 0.055 : 0.016;
            m.position.y =
              spec.y + Math.sin(elapsed * 2.5 + idx * 1.3) * stirBoost;
            m.rotation.y =
              spec.ry + Math.sin(elapsed * 0.8 + idx) * 0.14 + st.stir * 2.1;
          }
        });
        if (!anyFalling) st.iceFalling = false;
      }

      // Expanding 3D splash ring during pour or ice drop
      const splashEnergy = Math.max(st.splash, st.pour * 0.65);
      if (splashEnergy > 0.02 && !prefersReduced) {
        const phase = (elapsed * 2.2) % 1;
        const sc = 0.6 + phase * 2.2;
        splashRing.scale.set(sc, sc, 1);
        splashRingMat.opacity = (1 - phase) * splashEnergy * 0.55;
      } else {
        splashRingMat.opacity = 0;
      }

      // Orbiting 3D coffee beans, citrus wheels & pandan leaves
      if (!prefersReduced) {
        floatingBeans.forEach((b, idx) => {
          const d = b.userData;
          const a = d.angle + elapsed * d.speed * 0.35 + st.orbitY * 0.4;
          b.position.set(
            Math.cos(a) * d.radius,
            d.baseY + Math.sin(elapsed * 1.4 + idx * 1.7) * 0.14,
            Math.sin(a) * d.radius * 0.72 - 0.35
          );
          b.rotation.set(elapsed * 0.6 + idx, elapsed * 0.9 + idx, idx * 0.5);
        });
        floatingCitrus.forEach((sl, idx) => {
          if (!sl.visible) return;
          const d = sl.userData;
          const a = d.angle - elapsed * 0.25 + st.orbitY * 0.35;
          sl.position.set(
            Math.cos(a) * d.radius,
            d.baseY + Math.sin(elapsed * 1.6 + idx) * 0.16,
            Math.sin(a) * d.radius * 0.65 - 0.25
          );
          sl.rotation.set(Math.PI * 0.42, elapsed * 0.7 + idx, 0.3);
        });
        floatingPandan.forEach((lf, idx) => {
          if (!lf.visible) return;
          const d = lf.userData;
          const a = d.angle + elapsed * 0.22 + st.orbitY * 0.35;
          lf.position.set(
            Math.cos(a) * d.radius,
            d.baseY + Math.cos(elapsed * 1.5 + idx) * 0.14,
            Math.sin(a) * d.radius * 0.65 - 0.2
          );
          lf.rotation.set(0.2, a + 0.6, Math.sin(elapsed + idx) * 0.25);
        });
      }

      // Effervescent rising tonic/citrus bubbles inside liquid
      if (bubbleMesh.visible && !prefersReduced) {
        for (let i = 0; i < bubbleCount; i++) {
          const speed = 0.45 + (i % 4) * 0.18;
          const prog = (seeded(i * 5 + 1) + elapsed * speed) % 1;
          const y = 0.35 + prog * 1.68;
          const ang = seeded(i * 5 + 2) * Math.PI * 2 + elapsed * 0.4;
          const rad = 0.12 + seeded(i * 5 + 3) * 0.46;
          bubbleDummy.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
          const sc = 0.6 + (i % 3) * 0.45;
          bubbleDummy.scale.setScalar(sc);
          bubbleDummy.updateMatrix();
          bubbleMesh.setMatrixAt(i, bubbleDummy.matrix);
        }
        bubbleMesh.instanceMatrix.needsUpdate = true;
      }

      // 3D Stainless Bar Spoon Orbiting Vortex
      if (st.stir > 0.02 && !prefersReduced) {
        spoonGroup.visible = true;
        const spinA = elapsed * 11.5;
        spoonGroup.position.set(
          Math.cos(spinA) * 0.25,
          0,
          Math.sin(spinA) * 0.25
        );
        spoonGroup.rotation.z = Math.sin(spinA) * 0.16;
        spoonGroup.rotation.x = Math.cos(spinA) * 0.14;
      } else {
        spoonGroup.visible = false;
      }

      // Color-matched 3D Overhead Pouring Stream (Espresso / Milk / Caramel / Citrus)
      if (st.pour > 0.02 && !prefersReduced) {
        pourGroup.visible = true;
        if (st.pourKind === "milk") pourMat.color.set(vp.milkHex);
        else if (st.pourKind === "syrup") pourMat.color.set(vp.syrupHex);
        else if (st.pourKind === "citrus") pourMat.color.set("#F5A62E");
        else pourMat.color.set("#4C200A");

        const pulse = 1 + Math.sin(elapsed * 26) * 0.14;
        pourStream.scale.set(pulse, Math.min(1, st.pour * 2.2), pulse);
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
    isBlack,
    isSparkling,
    isCitrus,
    isPandan,
    hasSyrup,
    milkPct,
    sweetPct,
    cubes,
    finishKind,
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
    if (stateRef.current.dragAccum > 180 && !stateRef.current.stirredProp) {
      stateRef.current.onUserStir?.(true);
    }
  }

  function handlePointerUp() {
    stateRef.current.dragging = false;
  }

  function handleDoubleClick() {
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
        aria-label={`Model 3D interaktif gelas racikan kopi ${isHot ? "panas" : "dingin"} ${shots} shot. Geser untuk memutar 360 derajat atau ketuk dua kali untuk mengaduk.`}
        className="h-[360px] w-full max-w-[460px] cursor-grab touch-none select-none active:cursor-grabbing sm:h-[410px]"
      />
    </div>
  );
}
