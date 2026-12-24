import * as THREE from 'three';
import { PROFILE } from '../data/profile.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

function shadowed(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function rbox(w, h, d, r, mat, seg = 4) {
  return shadowed(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, r), mat));
}

// ============================================================================
// 程序化 PBR 纹理套件（Color + Bump + Roughness + Baked Ambient Occlusion）
// ============================================================================

function createPlasterWallMaps() {
  const w = 512;
  const h = 512;
  const colC = document.createElement('canvas');
  const bumpC = document.createElement('canvas');
  colC.width = bumpC.width = w;
  colC.height = bumpC.height = h;
  const cg = colC.getContext('2d');
  const bg = bumpC.getContext('2d');

  cg.fillStyle = '#ebe3d8';
  cg.fillRect(0, 0, w, h);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, w, h);

  for (let i = 0; i < 6500; i += 1) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 1 + Math.random() * 6;
    const bright = Math.random() > 0.5;
    cg.fillStyle = bright ? 'rgba(255,250,242,0.045)' : 'rgba(130,115,98,0.04)';
    cg.fillRect(x, y, r, r * 0.7);
    bg.fillStyle = bright ? 'rgba(175,175,175,0.12)' : 'rgba(95,95,95,0.12)';
    bg.fillRect(x, y, r, r * 0.7);
  }

  const aoTop = cg.createLinearGradient(0, 0, 0, 95);
  aoTop.addColorStop(0, 'rgba(55, 42, 34, 0.28)');
  aoTop.addColorStop(1, 'rgba(55, 42, 34, 0)');
  cg.fillStyle = aoTop;
  cg.fillRect(0, 0, w, 95);

  const aoBot = cg.createLinearGradient(0, h - 85, 0, h);
  aoBot.addColorStop(0, 'rgba(55, 42, 34, 0)');
  aoBot.addColorStop(1, 'rgba(55, 42, 34, 0.25)');
  cg.fillStyle = aoBot;
  cg.fillRect(0, h - 85, w, 85);

  const aoLeft = cg.createLinearGradient(0, 0, 70, 0);
  aoLeft.addColorStop(0, 'rgba(55, 42, 34, 0.22)');
  aoLeft.addColorStop(1, 'rgba(55, 42, 34, 0)');
  cg.fillStyle = aoLeft;
  cg.fillRect(0, 0, 70, h);

  const aoRight = cg.createLinearGradient(w - 70, 0, w, 0);
  aoRight.addColorStop(0, 'rgba(55, 42, 34, 0)');
  aoRight.addColorStop(1, 'rgba(55, 42, 34, 0.22)');
  cg.fillStyle = aoRight;
  cg.fillRect(w - 70, 0, 70, h);

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpC);
  return { map, bumpMap };
}

function createWoodFloorMaps() {
  const s = 1024;
  const colC = document.createElement('canvas');
  const bumpC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  colC.width = bumpC.width = roughC.width = s;
  colC.height = bumpC.height = roughC.height = s;

  const cg = colC.getContext('2d');
  const bg = bumpC.getContext('2d');
  const rg = roughC.getContext('2d');

  const rows = 10;
  const rowH = s / rows;
  const tones = ['#b98758', '#ad7b4d', '#c29162', '#a47144', '#bc8a5c'];

  bg.fillStyle = '#c8c8c8';
  bg.fillRect(0, 0, s, s);
  rg.fillStyle = '#8a8a8a';
  rg.fillRect(0, 0, s, s);

  for (let r = 0; r < rows; r += 1) {
    const y = r * rowH;
    let x = -((r * 197) % 300);
    while (x < s) {
      const w = 310 + ((r * 89 + Math.abs(x)) % 170);
      const toneIdx = (r * 3 + Math.abs(Math.floor(x / 120))) % tones.length;
      cg.fillStyle = tones[toneIdx];
      cg.fillRect(x, y, w, rowH);

      const rVal = 95 + toneIdx * 16;
      rg.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rg.fillRect(x, y, w, rowH);

      for (let k = 0; k < 14; k += 1) {
        const gy = y + (k + 0.5) * (rowH / 14);
        cg.strokeStyle = k % 3 === 0 ? 'rgba(255,235,210,0.08)' : 'rgba(68,38,16,0.16)';
        cg.lineWidth = 1.4;
        cg.beginPath();
        cg.moveTo(x, gy);
        cg.bezierCurveTo(x + w * 0.35, gy + 2.5, x + w * 0.65, gy - 2.5, x + w, gy);
        cg.stroke();

        bg.strokeStyle = 'rgba(90,90,90,0.35)';
        bg.lineWidth = 1.2;
        bg.beginPath();
        bg.moveTo(x, gy);
        bg.lineTo(x + w, gy);
        bg.stroke();
      }

      cg.strokeStyle = 'rgba(42, 22, 10, 0.58)';
      cg.lineWidth = 3;
      cg.beginPath();
      cg.moveTo(x, y);
      cg.lineTo(x, y + rowH);
      cg.stroke();

      bg.strokeStyle = '#141414';
      bg.lineWidth = 4;
      bg.beginPath();
      bg.moveTo(x, y);
      bg.lineTo(x, y + rowH);
      bg.stroke();

      rg.strokeStyle = '#f5f5f5';
      rg.lineWidth = 4;
      rg.beginPath();
      rg.moveTo(x, y);
      rg.lineTo(x, y + rowH);
      rg.stroke();

      x += w;
    }

    cg.strokeStyle = 'rgba(42, 22, 10, 0.6)';
    cg.lineWidth = 3.2;
    cg.beginPath();
    cg.moveTo(0, y);
    cg.lineTo(s, y);
    cg.stroke();

    bg.strokeStyle = '#141414';
    bg.lineWidth = 4.2;
    bg.beginPath();
    bg.moveTo(0, y);
    bg.lineTo(s, y);
    bg.stroke();
  }

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpC);
  const roughnessMap = new THREE.CanvasTexture(roughC);
  [map, bumpMap, roughnessMap].forEach((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.75, 1.75);
    t.anisotropy = 8;
  });
  return { map, bumpMap, roughnessMap };
}

function createFabricBumpTexture(scale = 6) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 4) {
    g.fillStyle = i % 8 === 0 ? 'rgba(215,215,215,0.45)' : 'rgba(55,55,55,0.45)';
    g.fillRect(0, i, 256, 2);
    g.fillRect(i, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(scale, scale);
  return tex;
}

function createWoodTexture(base = '#9d6b43', grain = '#6b4223') {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 180; i += 1) {
    const y = (i / 180) * 512 + (Math.random() - 0.5) * 4;
    g.strokeStyle = i % 4 === 0 ? 'rgba(255,238,218,0.12)' : grain;
    g.globalAlpha = 0.1 + Math.random() * 0.16;
    g.lineWidth = 1 + Math.random() * 3.2;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= 512; x += 64) {
      g.lineTo(x, y + Math.sin(x * 0.014 + i * 0.35) * 3.2);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function createRugTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#e7dccb';
  g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 5) {
    g.fillStyle = y % 10 === 0 ? 'rgba(135, 108, 82, 0.16)' : 'rgba(255, 250, 240, 0.22)';
    g.fillRect(0, y, 512, 2.5);
  }
  g.strokeStyle = '#c4815e';
  g.lineWidth = 12;
  g.strokeRect(24, 24, 464, 464);
  g.strokeStyle = '#8b7b6e';
  g.lineWidth = 3;
  g.strokeRect(46, 46, 420, 420);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 门外清新明亮的居家客厅一角贴图（浅木地板斜射阳光 + 奶油白沙发一角 + 鲜绿大盆栽，轻松自然生活感）
function createHallwayViewTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const g = c.getContext('2d');

  // 明亮温暖的奶油白客厅墙面 + 浅橡木地板
  const bg = g.createLinearGradient(0, 0, 0, 1024);
  bg.addColorStop(0, '#f8f2e8');
  bg.addColorStop(0.6, '#f2e8da');
  bg.addColorStop(0.62, '#d8b48c');
  bg.addColorStop(1, '#b68c62');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 1024);

  // 柔和墙面转角明暗（非对称自然空间感）
  const wallShade = g.createLinearGradient(0, 0, 512, 0);
  wallShade.addColorStop(0, 'rgba(255, 250, 238, 0.45)');
  wallShade.addColorStop(0.65, 'rgba(255, 248, 236, 0.0)');
  wallShade.addColorStop(1, 'rgba(166, 138, 110, 0.22)');
  g.fillStyle = wallShade;
  g.fillRect(0, 0, 512, 640);

  // 白色踢脚线 + 浅橡木地板拼接线
  g.fillStyle = '#faf6f0';
  g.fillRect(0, 616, 512, 24);
  g.strokeStyle = 'rgba(120, 84, 48, 0.22)';
  g.lineWidth = 2;
  for (let i = -2; i <= 4; i += 1) {
    g.beginPath();
    g.moveTo(90 + i * 78, 640);
    g.lineTo(-40 + i * 145, 1024);
    g.stroke();
  }

  // 从左侧客厅大窗斜射进来的大片温暖阳光光斑（铺在墙面和地板上）
  g.fillStyle = 'rgba(255, 242, 206, 0.48)';
  g.beginPath();
  g.moveTo(0, 140);
  g.lineTo(310, 460);
  g.lineTo(420, 920);
  g.lineTo(0, 820);
  g.closePath();
  g.fill();

  const sunBloom = g.createRadialGradient(70, 260, 20, 120, 340, 320);
  sunBloom.addColorStop(0, 'rgba(255, 250, 230, 0.72)');
  sunBloom.addColorStop(1, 'rgba(255, 240, 205, 0)');
  g.fillStyle = sunBloom;
  g.fillRect(0, 0, 512, 760);

  // 左侧露出半截温暖的奶油白布艺沙发扶手 + 暖橘色抱枕（打破居中对称）
  g.fillStyle = '#e7dfd3';
  g.beginPath();
  g.roundRect(-60, 540, 220, 155, 26);
  g.fill();
  g.fillStyle = '#efe8dd';
  g.beginPath();
  g.roundRect(-40, 588, 210, 95, 22);
  g.fill();
  g.fillStyle = '#e09164';
  g.beginPath();
  g.roundRect(44, 520, 82, 86, 18);
  g.fill();
  // 沙发细木脚
  g.fillStyle = '#8b623f';
  g.fillRect(126, 692, 12, 34);

  // 右侧生机勃勃的高大龟背竹/琴叶榕绿植（鲜亮自然绿意）
  g.fillStyle = '#e8dfd4';
  g.beginPath();
  g.roundRect(350, 610, 118, 126, 16);
  g.fill();
  g.strokeStyle = '#4f7a53';
  g.lineWidth = 7;
  g.lineCap = 'round';
  [
    [408, 612, 368, 430],
    [412, 612, 432, 380],
    [404, 612, 336, 495],
    [416, 612, 466, 465],
  ].forEach(([x1, y1, x2, y2]) => {
    g.beginPath();
    g.moveTo(x1, y1);
    g.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.52, x2, y2);
    g.stroke();
  });
  [
    [356, 425, 44, 24, -0.5, '#4b8a5b'],
    [432, 372, 48, 26, 0.35, '#5ca06c'],
    [324, 490, 42, 22, -0.75, '#3f784d'],
    [468, 462, 40, 22, 0.6, '#67ac75'],
    [396, 456, 46, 25, -0.1, '#539463'],
  ].forEach(([lx, ly, rx, ry, rot, col]) => {
    g.save();
    g.translate(lx, ly);
    g.rotate(rot);
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  });

  // 墙面右上方一盏极简圆球磨砂壁灯（柔和暖点缀）
  const lampGlow = g.createRadialGradient(340, 220, 10, 340, 220, 110);
  lampGlow.addColorStop(0, 'rgba(255, 246, 222, 0.92)');
  lampGlow.addColorStop(0.4, 'rgba(255, 228, 176, 0.32)');
  lampGlow.addColorStop(1, 'rgba(255, 220, 165, 0)');
  g.fillStyle = lampGlow;
  g.fillRect(220, 100, 240, 240);
  g.fillStyle = '#fffaf0';
  g.beginPath();
  g.arc(340, 220, 20, 0, Math.PI * 2);
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 长虹竖纹磨砂玻璃贴图（用于门扇上部透光窄窗）
function createFlutedGlassTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#fff2dc');
  grad.addColorStop(0.5, '#f8dfc0');
  grad.addColorStop(1, '#e8c7a0');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 512);
  for (let x = 0; x < 256; x += 12) {
    const flute = g.createLinearGradient(x, 0, x + 12, 0);
    flute.addColorStop(0, 'rgba(130, 105, 82, 0.24)');
    flute.addColorStop(0.35, 'rgba(255, 252, 245, 0.42)');
    flute.addColorStop(0.75, 'rgba(255, 240, 215, 0.14)');
    flute.addColorStop(1, 'rgba(120, 96, 75, 0.26)');
    g.fillStyle = flute;
    g.fillRect(x, 0, 12, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createArtPosterTexture(variant = 0) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 340;
  const g = c.getContext('2d');
  g.fillStyle = '#f6efe4';
  g.fillRect(0, 0, 256, 340);
  if (variant === 0) {
    g.fillStyle = '#d97a54';
    g.beginPath();
    g.arc(128, 126, 56, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#242b38';
    g.beginPath();
    g.roundRect(46, 170, 164, 134, [82, 82, 0, 0]);
    g.fill();
    g.fillStyle = '#f0bf92';
    g.beginPath();
    g.arc(128, 250, 34, 0, Math.PI * 2);
    g.fill();
  } else {
    g.fillStyle = '#6c8ba1';
    g.fillRect(22, 22, 212, 296);
    g.fillStyle = '#f7cf92';
    g.beginPath();
    g.arc(174, 88, 28, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#b96950';
    g.beginPath();
    g.moveTo(22, 260);
    g.quadraticCurveTo(100, 155, 234, 238);
    g.lineTo(234, 318);
    g.lineTo(22, 318);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 真实 3D 室外建筑玻璃幕墙与暖光窗格贴图 */
function createBuildingFacadeMaps() {
  const w = 256;
  const h = 512;
  const colC = document.createElement('canvas');
  const emiC = document.createElement('canvas');
  colC.width = emiC.width = w;
  colC.height = emiC.height = h;
  const cg = colC.getContext('2d');
  const eg = emiC.getContext('2d');

  cg.fillStyle = '#3c4658';
  cg.fillRect(0, 0, w, h);
  eg.fillStyle = '#000000';
  eg.fillRect(0, 0, w, h);

  const cols = 8;
  const rows = 20;
  const padX = 6;
  const padY = 6;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r += 1) {
    const floorLitBias = Math.sin(r * 1.9) > -0.2 ? 0.42 : 0.14;
    for (let c = 0; c < cols; c += 1) {
      const wx = c * cellW + padX * 0.5;
      const wy = r * cellH + padY * 0.5;
      const ww = cellW - padX;
      const wh = cellH - padY;

      cg.fillStyle = (r + c) % 3 === 0 ? '#55657d' : '#46546b';
      cg.fillRect(wx, wy, ww, wh);

      const seed = Math.abs(Math.sin((r + 1) * 12.9898 + (c + 1) * 78.233) * 43758.5453) % 1;
      if (seed < floorLitBias) {
        const warm = seed < floorLitBias * 0.72;
        const alpha = 0.45 + (seed / floorLitBias) * 0.55;
        eg.fillStyle = warm
          ? `rgba(255, 212, 152, ${alpha.toFixed(2)})`
          : `rgba(215, 232, 255, ${(alpha * 0.85).toFixed(2)})`;
        eg.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
      }
    }
  }

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const emissiveMap = new THREE.CanvasTexture(emiC);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
  return { map, emissiveMap };
}

/** 真实 3D 大气散射天空穹顶 + 体积云层 + 太阳/月光 Shader */
function createAtmosphericSkyDome() {
  const uniforms = {
    uTime: { value: 0 },
    uTopColor: { value: new THREE.Color(0x3a4a82) },
    uMidColor: { value: new THREE.Color(0xc96a74) },
    uHorizonColor: { value: new THREE.Color(0xffa462) },
    uSunDir: { value: new THREE.Vector3(-0.92, 0.2, -0.24).normalize() },
    uSunColor: { value: new THREE.Color(0xffe0ad) },
    uCloudColor: { value: new THREE.Color(0xffbe98) },
    uNightFactor: { value: 0.0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uCloudColor;
      uniform float uNightFactor;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          v += amp * noise(p);
          p = p * 2.05 + vec2(1.7, 9.2);
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.1, 1.0);

        vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(-0.04, 0.24, h));
        sky = mix(sky, uTopColor, smoothstep(0.2, 0.72, h));

        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunGlow = pow(sunDot, 10.0) * 0.42 + pow(sunDot, 120.0) * 0.9;
        float sunDisk = smoothstep(0.9965, 0.9985, sunDot);
        sky += uSunColor * (sunGlow * (1.0 - uNightFactor * 0.65) + sunDisk * 1.1);

        if (dir.y > 0.01) {
          vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.35 + vec2(uTime * 0.008, -uTime * 0.004);
          float c = fbm(cloudUv);
          float cloudMask = smoothstep(0.46, 0.78, c) * smoothstep(0.02, 0.22, dir.y) * smoothstep(0.85, 0.28, dir.y);
          vec3 cloudCol = mix(uCloudColor, uSunColor, pow(sunDot, 4.0) * 0.65);
          sky = mix(sky, cloudCol, cloudMask * (0.62 - uNightFactor * 0.35));
        }

        if (uNightFactor > 0.05 && dir.y > 0.05) {
          vec2 starGrid = floor(dir.xz / (dir.y + 0.35) * 140.0);
          float s = hash(starGrid);
          if (s > 0.992) {
            float twinkle = 0.6 + 0.4 * sin(uTime * 2.5 + s * 100.0);
            sky += vec3(0.9, 0.95, 1.0) * twinkle * uNightFactor * smoothstep(0.05, 0.28, dir.y);
          }
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(56, 32, 24), mat);

  function setMood(mood) {
    if (mood === 'morning') {
      uniforms.uTopColor.value.setHex(0x3a86e8);
      uniforms.uMidColor.value.setHex(0x8ecaff);
      uniforms.uHorizonColor.value.setHex(0xffefd6);
      uniforms.uSunDir.value.set(-0.82, 0.42, -0.32).normalize();
      uniforms.uSunColor.value.setHex(0xfff7e0);
      uniforms.uCloudColor.value.setHex(0xffffff);
      uniforms.uNightFactor.value = 0.0;
    } else if (mood === 'noon') {
      uniforms.uTopColor.value.setHex(0x1f6fe5);
      uniforms.uMidColor.value.setHex(0x6dbaff);
      uniforms.uHorizonColor.value.setHex(0xd8eeff);
      uniforms.uSunDir.value.set(-0.45, 0.84, -0.2).normalize();
      uniforms.uSunColor.value.setHex(0xffffff);
      uniforms.uCloudColor.value.setHex(0xffffff);
      uniforms.uNightFactor.value = 0.0;
    } else if (mood === 'night') {
      uniforms.uTopColor.value.setHex(0x070b22);
      uniforms.uMidColor.value.setHex(0x16204a);
      uniforms.uHorizonColor.value.setHex(0x34305e);
      uniforms.uSunDir.value.set(-0.85, 0.36, -0.35).normalize();
      uniforms.uSunColor.value.setHex(0xdfe8ff);
      uniforms.uCloudColor.value.setHex(0x2d3561);
      uniforms.uNightFactor.value = 1.0;
    } else {
      uniforms.uTopColor.value.setHex(0x3b4880);
      uniforms.uMidColor.value.setHex(0xc86b78);
      uniforms.uHorizonColor.value.setHex(0xffa462);
      uniforms.uSunDir.value.set(-0.92, 0.2, -0.24).normalize();
      uniforms.uSunColor.value.setHex(0xffe0ad);
      uniforms.uCloudColor.value.setHex(0xffbe98);
      uniforms.uNightFactor.value = 0.0;
    }
  }

  return { mesh, uniforms, setMood };
}

/** Studio Display 屏幕：高级深空暖灰 macOS Bento 工作台缩影（与点入后的 OS 风格 100% 统一） */
function createStudioScreen() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 576;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const dockColors = ['#2f7bff', '#ff6a3d', '#8b63ff', '#17a864', '#f5b400'];

  function rrect(x, y, w, h, r, fill, stroke) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
  }

  function draw(t, isHovered = false, mood = 'sunset') {
    // 1) 深炭暖灰高级 macOS 壁纸底色 + 克制流体微光
    const bg = g.createLinearGradient(0, 0, 1024, 576);
    bg.addColorStop(0, '#14171f');
    bg.addColorStop(0.55, '#1b1f29');
    bg.addColorStop(1, '#12151c');
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 576);

    const g1 = g.createRadialGradient(180, 110, 20, 180, 110, 420);
    g1.addColorStop(0, mood === 'morning' || mood === 'noon' ? 'rgba(116, 182, 248, 0.28)' : 'rgba(224, 150, 92, 0.28)');
    g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = g1;
    g.fillRect(0, 0, 1024, 576);

    const g2 = g.createRadialGradient(840, 460, 20, 840, 460, 400);
    g2.addColorStop(0, 'rgba(92, 136, 218, 0.24)');
    g2.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = g2;
    g.fillRect(0, 0, 1024, 576);

    // 2) 顶部超细 macOS 菜单栏
    g.fillStyle = 'rgba(10, 12, 16, 0.55)';
    g.fillRect(0, 0, 1024, 38);
    g.fillStyle = 'rgba(255,255,255,0.88)';
    g.font = '600 15px "Noto Sans SC", Inter, sans-serif';
    g.fillText(`${PROFILE.identity.name} · Studio`, 28, 24);
    const d = new Date();
    g.textAlign = 'right';
    g.fillText(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, 996, 24);
    g.textAlign = 'left';

    const cardFill = isHovered ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.075)';
    const cardStroke = isHovered ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.14)';

    // 3) 左侧 Bento 个人档案卡
    rrect(58, 66, 376, 412, 24, cardFill, cardStroke);
    const av = g.createLinearGradient(86, 94, 134, 142);
    av.addColorStop(0, '#ffb340');
    av.addColorStop(1, '#ff375f');
    rrect(86, 94, 48, 48, 24, av);
    g.fillStyle = '#fff';
    g.font = '800 22px Inter, sans-serif';
    g.textAlign = 'center';
    g.fillText(PROFILE.identity.name[0] || 's', 110, 126);
    g.textAlign = 'left';

    g.font = '700 22px Inter, sans-serif';
    g.fillText(PROFILE.identity.name, 148, 118);
    g.fillStyle = 'rgba(255,255,255,0.62)';
    g.font = '500 14px "Noto Sans SC", sans-serif';
    g.fillText(PROFILE.identity.role, 148, 138);

    g.fillStyle = '#fff';
    g.font = '800 26px "Noto Sans SC", sans-serif';
    g.fillText('AI 助手与交互原型', 86, 206);
    g.fillStyle = 'rgba(255,255,255,0.68)';
    g.font = '400 15px "Noto Sans SC", sans-serif';
    g.fillText('把用户交给 AI 的事真正办成', 86, 238);

    // 3 格数据指标
    PROFILE.identity.metrics.slice(0, 3).forEach((m, i) => {
      const mx = 86 + i * 108;
      rrect(mx, 286, 98, 74, 14, 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0.1)');
      g.fillStyle = '#fff';
      g.font = '700 18px "Noto Sans SC", sans-serif';
      g.fillText(m.value, mx + 12, 318);
      g.fillStyle = 'rgba(255,255,255,0.58)';
      g.font = '400 11px "Noto Sans SC", sans-serif';
      g.fillText(m.label.slice(0, 6), mx + 12, 344);
    });

    const pulse = 0.88 + Math.sin(t * 3.0) * 0.12;
    rrect(86, 404, 320, 44, 22, isHovered ? '#ffffff' : `rgba(245,242,236,${0.92 * pulse})`);
    g.fillStyle = '#16171c';
    g.font = '700 16px "Noto Sans SC", sans-serif';
    g.textAlign = 'center';
    g.fillText('点击屏幕进入工作台  →', 246, 432);
    g.textAlign = 'left';

    // 4) 右上 Bento 作品集列表卡
    rrect(456, 66, 510, 246, 24, cardFill, cardStroke);
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.font = '700 13px "Noto Sans SC", sans-serif';
    g.fillText('代表作品集', 482, 98);
    const dotCols = ['#ff6a3d', '#2f7bff', '#17a864', '#ff6a3d'];
    PROFILE.projects.slice(0, 4).forEach((p, i) => {
      const py = 114 + i * 46;
      rrect(478, py, 466, 38, 10, 'rgba(255,255,255,0.045)');
      g.fillStyle = dotCols[i % 4];
      g.beginPath();
      g.arc(496, py + 19, 4.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.font = '600 15px "Noto Sans SC", sans-serif';
      g.fillText(p.title.split('—')[0].trim(), 512, py + 24);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.font = '400 13px "Noto Sans SC", sans-serif';
      g.textAlign = 'right';
      g.fillText(p.category, 926, py + 24);
      g.textAlign = 'left';
    });

    // 5) 右下双小卡片（核心能力 + 产品手记）
    rrect(456, 330, 246, 148, 22, cardFill, cardStroke);
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.font = '700 13px "Noto Sans SC", sans-serif';
    g.fillText('核心能力', 478, 360);
    g.fillStyle = 'rgba(255,255,255,0.84)';
    g.font = '500 14px "Noto Sans SC", sans-serif';
    PROFILE.capabilities.slice(0, 3).forEach((c, i) => {
      g.fillText(`•  ${c.title.slice(0, 12)}`, 478, 392 + i * 28);
    });

    rrect(720, 330, 246, 148, 22, cardFill, cardStroke);
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.font = '700 13px "Noto Sans SC", sans-serif';
    g.fillText('产品手记', 742, 360);
    g.fillStyle = 'rgba(255,255,255,0.88)';
    g.font = '600 14px "Noto Sans SC", sans-serif';
    PROFILE.articles.slice(0, 2).forEach((a, i) => {
      g.fillText(a.title.slice(0, 13), 742, 396 + i * 42);
    });

    // 6) 底部悬浮 macOS Dock 缩影
    rrect(368, 504, 288, 52, 18, 'rgba(18, 20, 28, 0.78)', 'rgba(255,255,255,0.16)');
    dockColors.forEach((col, i) => {
      rrect(390 + i * 52, 513, 34, 34, 9, col);
    });

    texture.needsUpdate = true;
  }

  draw(0, false, 'sunset');
  return { texture, draw };
}

function createIpadNotesTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const g = c.getContext('2d');
  g.fillStyle = '#fffdf8';
  g.fillRect(0, 0, 512, 384);
  g.fillStyle = '#ffcf40';
  g.fillRect(0, 0, 512, 42);
  g.fillStyle = '#5c4300';
  g.font = '700 17px "Noto Sans SC", Inter, sans-serif';
  g.fillText('← 备忘录 · AI 产品方法论', 20, 27);
  g.fillStyle = 'rgba(255, 214, 10, 0.35)';
  g.fillRect(24, 68, 286, 26);
  g.fillStyle = '#1c1c1e';
  g.font = '800 24px "Noto Sans SC", sans-serif';
  g.fillText('Eval-First 产品原则', 28, 90);
  const lines = [
    '☑  先写 Golden Eval Set，再写 PRD',
    '☑  超越空白聊天框：上下文 + Artifact',
    '☑  大小模型分层路由控制 Token ROI',
    '☐  Human-in-the-Loop 高风险审批',
  ];
  g.font = '500 18px "Noto Sans SC", sans-serif';
  lines.forEach((line, i) => {
    g.fillStyle = i < 3 ? '#2c2c2e' : '#007aff';
    g.fillText(line, 28, 142 + i * 44);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLatteArtTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const bg = g.createRadialGradient(128, 128, 10, 128, 128, 126);
  bg.addColorStop(0, '#8d5524');
  bg.addColorStop(1, '#4c280f');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#f6e7d8';
  g.beginPath();
  g.moveTo(128, 186);
  g.bezierCurveTo(64, 140, 62, 82, 104, 78);
  g.bezierCurveTo(120, 76, 128, 92, 128, 100);
  g.bezierCurveTo(128, 92, 136, 76, 152, 78);
  g.bezierCurveTo(194, 82, 192, 140, 128, 186);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRadialGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.42, 'rgba(255,255,255,0.38)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// ============================================================================
// 柔性雕塑几何体（真实被褥褶皱、波浪纱帘、自然叶片与丁达尔窗光束）
// ============================================================================

function createSculptedSoftGeometry(w, h, d, puff = 0.14, wrinkle = 0.03) {
  const geo = new THREE.BoxGeometry(w, h, d, 24, 6, 24);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / (w * 0.5);
    const nz = z / (d * 0.5);
    const dome = Math.cos(nx * Math.PI * 0.5) * Math.cos(nz * Math.PI * 0.5);
    const fold = Math.sin(x * 3.8 + z * 1.6) * wrinkle * (0.4 + 0.6 * Math.max(0, dome));
    if (y > 0) y += dome * puff + fold;
    else y -= dome * puff * 0.2;
    const edgePinch = 1 - 0.06 * (nx * nx * nz * nz);
    x *= edgePinch;
    z *= edgePinch;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createLinenClothTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#f6efe4';
  g.fillRect(0, 0, 512, 512);
  // 细密亚麻经纬编织纹 + 柔和垂褶纤维明暗
  for (let y = 0; y < 512; y += 3) {
    g.fillStyle = y % 6 === 0 ? 'rgba(182, 164, 142, 0.14)' : 'rgba(255, 252, 246, 0.16)';
    g.fillRect(0, y, 512, 1.4);
  }
  for (let x = 0; x < 512; x += 3) {
    g.fillStyle = x % 9 === 0 ? 'rgba(165, 148, 128, 0.16)' : 'rgba(255, 250, 242, 0.12)';
    g.fillRect(x, 0, 1.3, 512);
  }
  // 亚麻天然粗节（slub）细短丝
  for (let i = 0; i < 420; i += 1) {
    const sx = (i * 97) % 512;
    const sy = (i * 173) % 512;
    const len = 10 + (i % 24);
    g.fillStyle = i % 2 === 0 ? 'rgba(155, 138, 118, 0.12)' : 'rgba(255, 255, 255, 0.18)';
    g.fillRect(sx, sy, len, 1.2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 高档酒店级菱形绗缝床垫纹理（象牙白 + 菱形压线阴影 + 立体蓬松高光）
function createQuiltedMattressTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#f5efe6';
  g.fillRect(0, 0, 512, 512);
  const step = 64;
  for (let y = -step; y < 512 + step; y += step) {
    for (let x = -step; x < 512 + step; x += step) {
      const cx = x + step * 0.5;
      const cy = y + step * 0.5;
      const grad = g.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, step * 0.55);
      grad.addColorStop(0, 'rgba(255, 253, 250, 0.72)');
      grad.addColorStop(0.75, 'rgba(235, 226, 214, 0.16)');
      grad.addColorStop(1, 'rgba(175, 162, 146, 0.34)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(cx, y);
      g.lineTo(x + step, cy);
      g.lineTo(cx, y + step);
      g.lineTo(x, cy);
      g.closePath();
      g.fill();
    }
  }
  g.strokeStyle = 'rgba(150, 138, 124, 0.34)';
  g.lineWidth = 1.6;
  g.setLineDash([4, 3]);
  for (let i = -512; i < 1024; i += step) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 512, 512);
    g.stroke();
    g.beginPath();
    g.moveTo(i, 512);
    g.lineTo(i + 512, 0);
    g.stroke();
  }
  g.setLineDash([]);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 水洗棉羽绒被纹理（柔和织物微纹 + 细腻明暗揉皱感）
function createWashedCottonTexture(baseHex = '#cfa188', shadeHex = 'rgba(128, 82, 58, 0.11)') {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 512, 512);
  // 柔和斜向水洗揉皱光影带
  for (let i = 0; i < 28; i += 1) {
    const x = (i * 73) % 512;
    const y = (i * 119) % 512;
    const r = 60 + (i % 5) * 28;
    const gr = g.createRadialGradient(x, y, 4, x, y, r);
    gr.addColorStop(0, i % 2 === 0 ? 'rgba(255, 248, 240, 0.14)' : shadeHex);
    gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
  }
  // 细密棉麻经纬微织纹
  for (let y = 0; y < 512; y += 3) {
    g.fillStyle = y % 6 === 0 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(60, 40, 28, 0.04)';
    g.fillRect(0, y, 512, 1.2);
  }
  for (let x = 0; x < 512; x += 4) {
    g.fillStyle = x % 8 === 0 ? 'rgba(255, 255, 255, 0.045)' : 'rgba(60, 40, 28, 0.035)';
    g.fillRect(x, 0, 1.2, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 粗针织麻花床尾毛毯纹理（立体 V 字针脚编织感）
function createChunkyKnitTexture(baseHex = '#6d8290') {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 512, 512);
  const colW = 24;
  const rowH = 16;
  for (let col = 0; col < 512 / colW + 1; col += 1) {
    const cx = col * colW;
    // 竖向麻花微凹沟槽
    g.fillStyle = 'rgba(20, 32, 42, 0.22)';
    g.fillRect(cx - 2, 0, 3, 512);
    for (let row = 0; row < 512 / rowH + 1; row += 1) {
      const cy = row * rowH;
      // 左 V 纱线
      g.strokeStyle = 'rgba(235, 245, 252, 0.24)';
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(cx + 4, cy + 2);
      g.lineTo(cx + colW * 0.48, cy + rowH - 3);
      g.stroke();
      // 右 V 纱线
      g.strokeStyle = 'rgba(24, 38, 48, 0.26)';
      g.beginPath();
      g.moveTo(cx + colW - 4, cy + 2);
      g.lineTo(cx + colW * 0.52, cy + rowH - 3);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 真正贴合床垫圆角并垂直自然下垂的布料外壳（羽绒被 / 翻折被头 / 斜搭毛毯）
function createDrapedBedClothGeometry({
  startX,
  endX,
  halfZ,
  topY,
  cornerR = 0.14,
  sideDrop = 0.44,
  footDrop = 0.34,
  puff = 0.14,
  foldSeed = 0,
  diagonalSkew = 0,
  segU = 48,
  segV = 52,
}) {
  const geo = new THREE.PlaneGeometry(1, 1, segU, segV);
  const pos = geo.attributes.position;
  const flatZ = halfZ - cornerR;
  const arcLen = cornerR * (Math.PI * 0.5);
  const halfPerimeterZ = flatZ + arcLen + sideDrop;

  const flatX = endX - startX - cornerR;
  const footArcLen = footDrop > 0 ? cornerR * (Math.PI * 0.5) : 0;
  const totalLenX = flatX + footArcLen + footDrop;

  for (let i = 0; i < pos.count; i += 1) {
    const u = THREE.MathUtils.clamp(pos.getX(i) + 0.5, 0, 1); // 0 = 被头, 1 = 床尾下摆
    const v = THREE.MathUtils.clamp(pos.getY(i) + 0.5, 0, 1); // 0 = 左下摆, 1 = 右下摆

    // 1) 横向 Z 截面：绕过左右床垫圆角后自然垂直下垂
    const sz = (v * 2 - 1) * halfPerimeterZ;
    const absSz = Math.abs(sz);
    const signZ = sz >= 0 ? 1 : -1;
    let z = 0;
    let dropY = 0;
    let sideFactor = 0;
    if (absSz <= flatZ) {
      z = sz;
    } else if (absSz <= flatZ + arcLen) {
      const a = (absSz - flatZ) / cornerR;
      z = signZ * (flatZ + Math.sin(a) * cornerR);
      dropY = -(cornerR - Math.cos(a) * cornerR);
      sideFactor = a / (Math.PI * 0.5);
    } else {
      const d = absSz - flatZ - arcLen;
      const tDrop = sideDrop > 0 ? d / sideDrop : 0;
      // 垂边带柔和重力波浪褶皱与自然微外扩
      const pleat = Math.sin(u * 13.5 + foldSeed + signZ * 0.8) * 0.024 * tDrop;
      z = signZ * (halfZ + tDrop * 0.042 + pleat);
      dropY = -cornerR - d;
      sideFactor = 1;
    }

    // 2) 纵向 X 截面：从被头跨越床面，在床尾绕圆角自然下垂
    const sx = u * totalLenX;
    let x = startX;
    let footDropY = 0;
    let footFactor = 0;
    if (footDrop <= 0 || sx <= flatX) {
      x = startX + sx;
    } else if (sx <= flatX + footArcLen) {
      const a = (sx - flatX) / cornerR;
      x = startX + flatX + Math.sin(a) * cornerR;
      footDropY = -(cornerR - Math.cos(a) * cornerR);
      footFactor = a / (Math.PI * 0.5);
    } else {
      const d = sx - flatX - footArcLen;
      const tDrop = d / footDrop;
      const pleat = Math.sin(v * 14.0 + foldSeed) * 0.022 * tDrop;
      x = endX + tDrop * 0.036 + pleat;
      footDropY = -cornerR - d;
      footFactor = 1;
    }

    // 可选斜搭偏移（用于床尾慵懒斜披的针织毯）
    x += (v - 0.5) * diagonalSkew;

    // 3) 顶面充绒蓬松度 + 自然水洗棉柔皱（侧边和角部平滑衰减）
    const onTop = Math.max(0, 1 - sideFactor) * Math.max(0, 1 - footFactor);
    const domeU = Math.sin(u * Math.PI);
    const domeV = Math.cos(Math.min(1, absSz / Math.max(0.01, flatZ)) * Math.PI * 0.5);
    const loft = puff * (0.35 + 0.65 * Math.sqrt(Math.max(0, domeU * domeV))) * onTop;
    const wrinkles =
      (Math.sin(x * 3.4 + z * 2.1 + foldSeed) * 0.018 +
        Math.cos(x * 5.8 - z * 3.3 + foldSeed * 1.7) * 0.01 +
        Math.sin(x * 2.1 - z * 4.2 + foldSeed) * 0.008) *
      (0.25 + 0.75 * onTop);

    // 4) 垂边角部柔和过渡，防止双垂角互相打结
    const y = topY + Math.min(dropY, footDropY) + Math.max(dropY, footDropY) * 0.18 + loft + wrinkles;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// 真实雕塑感羽绒枕几何体（超椭球饱满鼓包 + 四角轻捏 + 边缘缝线压边 + 中心微塌）
function createSculptedPillowGeometry(w, h, d, { pinch = 0.24, sag = 0.018, wrinkle = 0.012 } = {}) {
  const geo = new THREE.SphereGeometry(0.5, 32, 22);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    // 将球面归一化坐标转为超椭球（圆润方形枕头轮廓）
    const sx = pos.getX(i) * 2;
    const sy = pos.getY(i) * 2;
    const sz = pos.getZ(i) * 2;
    const ax = Math.abs(sx);
    const ay = Math.abs(sy);
    const az = Math.abs(sz);
    // 枕头平面投影更接近圆角矩形
    const p = 0.68;
    const nx = Math.sign(sx) * Math.pow(ax, p);
    const nz = Math.sign(sz) * Math.pow(az, p);
    const r2 = Math.min(1, nx * nx * 0.55 + nz * nz * 0.55);
    // 边缘自然收薄成缝线脊，四角微翘捏角
    const cornerBoost = 1 + 0.14 * (nx * nx * nz * nz);
    const edgeThin = Math.pow(Math.max(0, 1 - r2 * 0.72), 0.75 + pinch * 0.5);
    const centerSag = sy > 0 ? -sag * Math.exp(-(nx * nx + nz * nz) * 3.2) : 0;
    const fold = Math.sin(nx * 6.5 + nz * 4.2) * wrinkle * (0.3 + 0.7 * (1 - r2));

    const x = nx * (w * 0.5) * cornerBoost;
    const z = nz * (d * 0.5) * cornerBoost;
    const y = sy * (h * 0.5) * edgeThin + centerSag + fold;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// 实时可拉动且带惯性飘动物理的布料窗帘网格
function createDynamicCurtainPanel(height, segU = 34, segV = 20) {
  const geo = new THREE.PlaneGeometry(1, height, segU, segV);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 1) {
    // u: 0(固定外侧) -> 1(可拉动内侧); v: 0(顶部挂环) -> 1(底部下摆)，严格钳制到 [0, 1] 防止浮点误差产生负值导致 Math.pow 返回 NaN
    uv[i * 2] = THREE.MathUtils.clamp(pos.getX(i) + 0.5, 0, 1);
    uv[i * 2 + 1] = THREE.MathUtils.clamp(0.5 - pos.getY(i) / height, 0, 1);
  }
  geo.userData = { uv, height };
  return geo;
}

function updateDynamicCurtainPanel(geo, { side, anchorZ, span, openRatio, sway, windPhase, time }) {
  // side: -1 左帘(向 +Z 展开), +1 右帘(向 -Z 展开)
  const pos = geo.attributes.position;
  const { uv, height } = geo.userData;
  const folds = 7.5;
  // 收拢时褶皱更深更密，拉满时舒展更柔和
  const foldDepth = 0.048 + openRatio * 0.052;
  const dir = -side; // 左帘(-1)展开方向 +1，右帘(+1)展开方向 -1

  for (let i = 0; i < pos.count; i += 1) {
    const u = Math.max(0, Math.min(1, uv[i * 2]));
    const v = Math.max(0, Math.min(1, uv[i * 2 + 1]));
    // 顶部挂环几乎固定，越往下摆动与飘动越明显（真实布料垂坠物理）
    const hang = v * Math.sqrt(v);
    const hemFlare = v * v * 0.032;

    // 沿窗帘杆 Z 方向分布 + 拉动时的惯性滞后拖尾（下摆慢半拍）
    const dragLag = -sway * dir * hang * (0.15 + 0.85 * u) * 0.36;
    const microPinch = Math.sin(u * Math.PI * folds * 2) * (0.012 + openRatio * 0.014) * (1 - v * 0.35);
    const z = anchorZ + dir * (u * span) + dragLag + microPinch;

    // 垂直窗面 X 方向：主褶皱 + 柔和空气风浪 + 拉动风压鼓起（严格限制向窗台侧 -X 的最大摆幅，绝不穿窗台）
    const primaryFold = Math.sin(u * Math.PI * folds * 2 + side * 0.6) * foldDepth * (0.72 + 0.32 * v);
    const windWave =
      Math.sin(time * 1.65 + u * 4.6 + v * 2.4 + windPhase) * (0.016 + Math.abs(sway) * 0.055) * hang +
      Math.cos(time * 2.3 - u * 3.1 + v * 3.5 + windPhase) * 0.008 * hang;
    const pullBillow = Math.sin(v * Math.PI) * Math.abs(sway) * (0.045 + 0.06 * u);
    const x = Math.max(-0.085, primaryFold + windWave + pullBillow + hemFlare * Math.sin(u * Math.PI));

    // 底部轻微起拱随风微抬
    const y = height * (0.5 - v) + Math.abs(sway) * hang * 0.035 * u;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

function createLeafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.22, 0.14, 0.28, 0.44, 0, 0.68);
  shape.bezierCurveTo(-0.28, 0.44, -0.22, 0.14, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.01,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const x = pos.getX(i);
    pos.setZ(i, pos.getZ(i) - y * y * 0.36 + Math.abs(x) * 0.14);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSunbeamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xff9f55) },
      uOpacity: { value: 0.2 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float fadeLen = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.15, vUv.x);
        float fadeEdge = sin(vUv.y * 3.14159);
        float rays = 0.7 + 0.3 * sin(vUv.y * 22.0);
        gl_FragColor = vec4(uColor, fadeLen * fadeEdge * rays * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

// ============================================================================
// 四套电影级室内光影预设（清晨 / 正午 / 落日 / 深夜）+ 真实时钟自动推断
// ============================================================================
export function inferMoodByTime(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 10) return 'morning';
  if (h >= 10 && h < 16) return 'noon';
  if (h >= 16 && h < 19) return 'sunset';
  return 'night';
}

/** 卧室灯自动亮灯时段：早 7:00–8:00、晚 17:00–23:00 */
export function shouldMainLightBeOnByTime(date = new Date()) {
  const h = date.getHours();
  return h === 7 || (h >= 17 && h < 23);
}

const MOOD_PRESETS = {
  morning: {
    sunColor: 0xfff2d6,
    sunIntensity: 2.25,
    sunPos: [-11.0, 5.8, 2.0],
    hemiSky: 0xcbe4ff,
    hemiGround: 0x9b8672,
    hemiIntensity: 0.48,
    envIntensity: 0.34,
    ceilingIntensity: 2.4,
    ceilingColor: 0xfff2d8,
    lampIntensity: 3.4,
    lampEmissive: 0.95,
    ledIntensity: 1.4,
    ledColor: 0x93c5fd,
    sunbeamColor: 0xfff0c8,
    sunbeamOpacity: 0.14,
    bloomStrength: 0.16,
    exposure: 0.84,
  },
  noon: {
    sunColor: 0xffffff,
    sunIntensity: 2.65,
    sunPos: [-7.5, 11.2, 1.5],
    hemiSky: 0xdff0ff,
    hemiGround: 0xa89b8c,
    hemiIntensity: 0.62,
    envIntensity: 0.42,
    ceilingIntensity: 2.2,
    ceilingColor: 0xfff9ee,
    lampIntensity: 2.6,
    lampEmissive: 0.8,
    ledIntensity: 0.9,
    ledColor: 0x7dd3fc,
    sunbeamColor: 0xffffff,
    sunbeamOpacity: 0.1,
    bloomStrength: 0.14,
    exposure: 0.86,
  },
  sunset: {
    sunColor: 0xff8d42,
    sunIntensity: 2.35,
    sunPos: [-12.0, 3.8, 1.6],
    hemiSky: 0xd99f82,
    hemiGround: 0x4a3345,
    hemiIntensity: 0.32,
    envIntensity: 0.24,
    ceilingIntensity: 2.6,
    ceilingColor: 0xffb878,
    lampIntensity: 4.2,
    lampEmissive: 1.15,
    ledIntensity: 2.8,
    ledColor: 0xff8240,
    sunbeamColor: 0xff9f55,
    sunbeamOpacity: 0.2,
    bloomStrength: 0.22,
    exposure: 0.78,
  },
  night: {
    sunColor: 0x5c82e8,
    sunIntensity: 0.38,
    sunPos: [-10.5, 6.8, 1.8],
    hemiSky: 0x222e58,
    hemiGround: 0x141022,
    hemiIntensity: 0.22,
    envIntensity: 0.14,
    ceilingIntensity: 3.1,
    ceilingColor: 0xffa65c,
    lampIntensity: 5.4,
    lampEmissive: 1.5,
    ledIntensity: 4.2,
    ledColor: 0x9b7bf5,
    sunbeamColor: 0x6b93f5,
    sunbeamOpacity: 0.06,
    bloomStrength: 0.28,
    exposure: 0.76,
  },
};

/** 轻柔治愈的 Web Audio Lo-fi 氛围音合成器（默认静音，用户点击 HomePod 才启动） */
/** 纯 Web Audio API 物理拟真音效 + 随窗帘隔音联动的窗外微风环境音引擎（零外部音频依赖） */
function createRoomSfxEngine() {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let ambGain = null;
  let ambFilter = null;
  let muted = false;
  let ambientCurtain = 0;
  let ambientMood = 'sunset';
  const lastPlayAt = new Map();
  const COOLDOWN_MS = {
    switch: 180,
    curtain: 420,
    door: 380,
    wardrobe: 340,
    bed: 320,
    chair: 380,
    mirror: 320,
    macbook: 280,
    computer: 350,
    coffee: 280,
    robot: 320,
    mood: 280,
    ui: 140,
  };

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(ctx.destination);

      // 生成 2 秒高质量粉红噪声缓冲（供布料摩擦、羽绒轻拍、窗外微风复用）
      const len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i += 1) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.045;
        b6 = w * 0.115926;
      }

      // 窗外极轻自然微风环境白噪音（带慢速呼吸起伏 + 随窗帘拉合自动隔音变闷）
      const ambSrc = ctx.createBufferSource();
      ambSrc.buffer = noiseBuf;
      ambSrc.loop = true;
      ambFilter = ctx.createBiquadFilter();
      ambFilter.type = 'lowpass';
      ambFilter.frequency.value = 620;
      ambFilter.Q.value = 0.7;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 130;
      lfo.connect(lfoGain);
      lfoGain.connect(ambFilter.frequency);
      lfo.start();

      ambGain = ctx.createGain();
      ambGain.gain.value = 0.0001;
      ambSrc.connect(ambFilter);
      ambFilter.connect(ambGain);
      ambGain.connect(master);
      ambSrc.start();
      applyAmbient();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function applyAmbient() {
    if (!ctx || !ambGain || !ambFilter) return;
    const now = ctx.currentTime;
    const moodFreq = ambientMood === 'night' ? 380 : ambientMood === 'morning' ? 760 : ambientMood === 'noon' ? 680 : 540;
    const moodVol = ambientMood === 'night' ? 0.055 : 0.085;
    // 拉上窗帘时截止频率降低、音量衰减，真实模拟布料隔音
    const freq = moodFreq * (1 - ambientCurtain * 0.62);
    const vol = muted ? 0.0001 : moodVol * (1 - ambientCurtain * 0.64);
    ambFilter.frequency.setTargetAtTime(Math.max(160, freq), now, 0.18);
    ambGain.gain.setTargetAtTime(vol, now, 0.25);
  }

  function tone(freq, dur, { type = 'sine', vol = 0.08, delay = 0, freqEnd = null } = {}) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.015, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function burst(dur, { freq = 900, q = 1.0, filter = 'bandpass', vol = 0.14, delay = 0, freqEnd = null } = {}) {
    const c = ensure();
    if (!c || !noiseBuf) return;
    const t0 = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, t0);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), t0 + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0, Math.random() * 1.2);
    src.stop(t0 + dur + 0.03);
  }

  function play(kind, opts = {}) {
    if (muted) return;
    const nowMs = performance.now();
    const minGap = COOLDOWN_MS[kind] || 180;
    if (nowMs - (lastPlayAt.get(kind) || 0) < minGap) return;
    lastPlayAt.set(kind, nowMs);
    if (!ensure()) return;
    if (kind === 'switch') {
      const on = opts.on !== false;
      // 机械翘板开关清脆「咔哒」双响
      burst(0.03, { freq: on ? 2600 : 1850, q: 1.8, vol: 0.28 });
      tone(on ? 1480 : 980, 0.035, { type: 'triangle', vol: 0.06, freqEnd: on ? 620 : 420 });
      burst(0.025, { freq: on ? 3200 : 1400, q: 2.2, vol: 0.18, delay: 0.022 });
      return;
    }
    if (kind === 'curtain') {
      // 布料沙沙摩擦 + 金属滑环轻滑细响
      burst(0.55, { freq: opts.closed ? 1100 : 1450, freqEnd: opts.closed ? 620 : 880, q: 0.85, vol: 0.22 });
      [0.04, 0.14, 0.25].forEach((d, idx) => {
        tone(2400 + idx * 320, 0.055, { type: 'sine', vol: 0.022, delay: d, freqEnd: 1800 });
      });
      return;
    }
    if (kind === 'door') {
      const open = opts.open !== false;
      // 门把手下压「咔嗒」 + 木门柔和开合声
      burst(0.035, { freq: 2100, q: 2.0, vol: 0.2 });
      tone(780, 0.04, { type: 'triangle', vol: 0.045, freqEnd: 380 });
      burst(0.32, { freq: 340, freqEnd: open ? 480 : 220, filter: 'lowpass', vol: 0.18, delay: 0.06 });
      if (!open) {
        // 关门结尾沉稳落锁轻碰
        tone(115, 0.11, { type: 'sine', vol: 0.12, delay: 0.26, freqEnd: 52 });
        burst(0.055, { freq: 420, filter: 'lowpass', vol: 0.24, delay: 0.26 });
      }
      return;
    }
    if (kind === 'wardrobe') {
      const open = opts.open !== false;
      burst(0.28, { freq: open ? 520 : 380, freqEnd: open ? 320 : 240, filter: 'lowpass', vol: 0.16 });
      if (!open) tone(155, 0.08, { type: 'sine', vol: 0.08, delay: 0.2, freqEnd: 78 });
      return;
    }
    if (kind === 'bed') {
      // 羽绒枕闷软「噗噗」轻拍
      tone(105, 0.11, { type: 'sine', vol: 0.13, freqEnd: 46 });
      burst(0.11, { freq: 320, filter: 'lowpass', vol: 0.24 });
      tone(96, 0.09, { type: 'sine', vol: 0.08, delay: 0.12, freqEnd: 44 });
      burst(0.09, { freq: 280, filter: 'lowpass', vol: 0.16, delay: 0.12 });
      return;
    }
    if (kind === 'chair') {
      // 顺滑轴承轻转呼呼声
      burst(0.42, { freq: 420, freqEnd: 920, q: 1.4, vol: 0.16 });
      return;
    }
    if (kind === 'mirror') {
      const on = opts.on !== false;
      const notes = on ? [1046.5, 1318.5, 1568] : [784, 659.25];
      notes.forEach((f, idx) => tone(f, 0.48, { type: 'sine', vol: 0.036, delay: idx * 0.06 }));
      return;
    }
    if (kind === 'macbook') {
      const open = opts.open !== false;
      burst(0.18, { freq: open ? 1500 : 1200, freqEnd: open ? 2200 : 850, q: 1.5, vol: 0.13 });
      tone(open ? 660 : 440, 0.09, { type: 'sine', vol: 0.032, delay: 0.05, freqEnd: open ? 880 : 330 });
      return;
    }
    if (kind === 'computer') {
      const enter = opts.enter !== false;
      burst(0.28, { freq: enter ? 600 : 1200, freqEnd: enter ? 1600 : 420, q: 0.9, vol: 0.12 });
      tone(enter ? 440 : 587, 0.2, { type: 'sine', vol: 0.04, freqEnd: enter ? 660 : 392 });
      return;
    }
    if (kind === 'coffee') {
      // 清脆陶瓷杯轻碰杯垫 + 柔和黄铜小勺轻叮一声
      tone(2380, 0.14, { type: 'sine', vol: 0.042, freqEnd: 2260 });
      tone(3560, 0.09, { type: 'sine', vol: 0.02, delay: 0.015, freqEnd: 3420 });
      tone(1780, 0.12, { type: 'triangle', vol: 0.025, delay: 0.08, freqEnd: 1620 });
      return;
    }
    if (kind === 'robot') {
      // 可爱灵动的桌面 AI 机器人双音节电子问候「哔-啵♪」
      tone(660, 0.09, { type: 'sine', vol: 0.048, freqEnd: 1040 });
      tone(880, 0.13, { type: 'sine', vol: 0.048, delay: 0.085, freqEnd: 1320 });
      tone(1320, 0.08, { type: 'triangle', vol: 0.018, delay: 0.16, freqEnd: 1480 });
      return;
    }
    if (kind === 'mood') {
      const chords = {
        morning: [523.25, 659.25, 783.99],
        noon: [587.33, 739.99, 880],
        sunset: [440, 523.25, 659.25],
        night: [329.63, 392, 493.88],
      };
      (chords[opts.mood] || chords.sunset).forEach((f, idx) => {
        tone(f, 0.55, { type: 'sine', vol: 0.026, delay: idx * 0.05 });
      });
      return;
    }
    if (kind === 'ui') {
      tone(1180, 0.028, { type: 'sine', vol: 0.024, freqEnd: 820 });
    }
  }

  return {
    play,
    unlock() { ensure(); },
    setAmbient(curtainProgress, mood) {
      ambientCurtain = curtainProgress;
      if (mood) ambientMood = mood;
      applyAmbient();
    },
    setMuted(v) {
      muted = Boolean(v);
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0.0001 : 0.85, ctx.currentTime, 0.08);
      applyAmbient();
    },
    isMuted: () => muted,
  };
}

/** 卧室多曲目音乐播放器引擎（4 首不同风格内置编曲 + 支持导入本地 MP3/WAV/OGG 音频，绝不与窗外环境音重复） */
function createLofiAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let stepTimer = null;
  let playing = false;
  let volume = 0.7;
  let currentIdx = 0;
  let stepCount = 0;
  let htmlAudio = null;

  // 用户自定义歌单（public/music/ 下的真实音频，优先排在歌单最前面）
  const customTracks = [
    { file: 'Adele - Easy On Me.mp3', title: 'Easy On Me', artist: 'Adele' },
    { file: 'Adele - Someone Like You.mp3', title: 'Someone Like You', artist: 'Adele' },
    { file: 'Adele - Love In The Dark.mp3', title: 'Love In The Dark', artist: 'Adele' },
    { file: 'Adele - Set Fire to the Rain.mp3', title: 'Set Fire to the Rain', artist: 'Adele' },
    { file: 'cici_ - 小幸运 (催泪版).mp3', title: '小幸运 (催泪版)', artist: 'cici_' },
    { file: '李雨霏_晚饭 - 睡前别想太多.mp3', title: '睡前别想太多', artist: '李雨霏_晚饭' },
    { file: '苏艺馨Chency - 时过境迁.mp3', title: '时过境迁', artist: '苏艺馨Chency' },
    { file: '心馨昕 - 说好的幸福呢 Jason Chen.mp3', title: '说好的幸福呢', artist: '心馨昕 / Jason Chen' },
    { file: '槑槑MEIMEI乐队 - 我曾诅咒你.mp3', title: '我曾诅咒你', artist: '槑槑MEIMEI乐队' },
  ].map((t, idx) => ({
    id: `custom-${idx}`,
    title: t.title,
    artist: t.artist,
    type: 'local',
    url: encodeURI(`/music/${t.file}`),
  }));

  const tracks = [
    ...customTracks,
    {
      id: 'sunset-lofi',
      title: 'Sunset Lo-fi',
      artist: '落日微醺 · 电钢爵士',
      type: 'synth',
      stepMs: 620,
      wave: 'triangle',
      chords: [
        [174.61, 220.0, 261.63, 329.63],
        [164.81, 196.0, 246.94, 293.66],
        [146.83, 174.61, 220.0, 261.63],
        [130.81, 164.81, 196.0, 246.94],
      ],
      melody: [523.25, 0, 659.25, 587.33, 493.88, 0, 587.33, 523.25, 440, 0, 523.25, 493.88, 392, 440, 493.88, 0],
    },
    {
      id: 'midnight-piano',
      title: 'Midnight Piano',
      artist: '深夜书房 · 慢板钢琴',
      type: 'synth',
      stepMs: 780,
      wave: 'sine',
      chords: [
        [130.81, 196.0, 246.94, 293.66],
        [110.0, 164.81, 220.0, 261.63],
        [146.83, 220.0, 261.63, 329.63],
        [123.47, 185.0, 246.94, 293.66],
      ],
      melody: [392, 493.88, 587.33, 0, 329.63, 440, 523.25, 0, 440, 523.25, 659.25, 587.33, 493.88, 0, 392, 0],
    },
    {
      id: 'morning-cafe',
      title: 'Morning Cafe',
      artist: '清晨咖啡 · 轻快木琴',
      type: 'synth',
      stepMs: 480,
      wave: 'sine',
      chords: [
        [196.0, 246.94, 293.66, 369.99],
        [164.81, 196.0, 246.94, 329.63],
        [130.81, 164.81, 196.0, 246.94],
        [146.83, 185.0, 220.0, 293.66],
      ],
      melody: [587.33, 739.99, 783.99, 0, 659.25, 587.33, 493.88, 0, 523.25, 659.25, 587.33, 493.88, 587.33, 0, 440, 0],
    },
    {
      id: 'deep-focus',
      title: 'Deep Focus Pad',
      artist: '深度专注 · 温暖合成器',
      type: 'synth',
      stepMs: 920,
      wave: 'sine',
      chords: [
        [146.83, 220.0, 293.66, 369.99],
        [130.81, 196.0, 261.63, 329.63],
        [116.54, 174.61, 233.08, 293.66],
        [130.81, 196.0, 261.63, 329.63],
      ],
      melody: [0, 440, 0, 523.25, 0, 392, 0, 440, 0, 349.23, 0, 440, 0, 392, 0, 0],
    },
  ];

  function ensureSynthCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = volume * 0.85;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function clearSynthTimer() {
    if (stepTimer) {
      clearInterval(stepTimer);
      stepTimer = null;
    }
  }

  function stopHtmlAudio() {
    if (htmlAudio) {
      htmlAudio.pause();
    }
  }

  function playSynthStep() {
    const tr = tracks[currentIdx];
    if (!playing || !tr || tr.type !== 'synth' || !ctx || !masterGain) return;
    const now = ctx.currentTime;

    // 每 4 拍铺一层温暖和弦 Pad
    if (stepCount % 4 === 0) {
      const chord = tr.chords[Math.floor(stepCount / 4) % tr.chords.length];
      chord.forEach((f) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        const dur = (tr.stepMs * 4) / 1000;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.024, now + 0.35);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.25);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + dur + 0.3);
      });
    }

    // 柔和旋律音符
    const note = tr.melody[stepCount % tr.melody.length];
    if (note > 0) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = tr.wave || 'triangle';
      osc.frequency.setValueAtTime(note, now);
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      const dur = (tr.stepMs * 1.45) / 1000;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.042, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(filter);
      filter.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
    stepCount += 1;
  }

  function startCurrent() {
    clearSynthTimer();
    stopHtmlAudio();
    const tr = tracks[currentIdx];
    if (!tr) return false;
    playing = true;
    stepCount = 0;

    if (tr.type === 'local') {
      if (!htmlAudio) {
        htmlAudio = new Audio();
        htmlAudio.addEventListener('ended', () => {
          next();
        });
      }
      htmlAudio.src = tr.url;
      htmlAudio.volume = volume;
      htmlAudio.play().catch(() => {});
      return true;
    }

    if (!ensureSynthCtx()) {
      playing = false;
      return false;
    }
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setTargetAtTime(volume * 0.85, ctx.currentTime, 0.12);
    playSynthStep();
    stepTimer = setInterval(playSynthStep, tr.stepMs);
    return true;
  }

  function stop() {
    playing = false;
    clearSynthTimer();
    stopHtmlAudio();
    if (ctx && masterGain) {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
    }
  }

  function toggle() {
    if (playing) {
      stop();
      return false;
    }
    return startCurrent();
  }

  function selectTrack(idx, autoPlay = true) {
    currentIdx = ((idx % tracks.length) + tracks.length) % tracks.length;
    if (autoPlay || playing) startCurrent();
    return getState();
  }

  function next() {
    return selectTrack(currentIdx + 1, true);
  }

  function prev() {
    return selectTrack(currentIdx - 1, true);
  }

  function setVolume(v) {
    volume = THREE.MathUtils.clamp(Number(v) || 0, 0, 1);
    if (htmlAudio) htmlAudio.volume = volume;
    if (ctx && masterGain && playing) {
      masterGain.gain.setTargetAtTime(volume * 0.85, ctx.currentTime, 0.08);
    }
  }

  function addLocalFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac)$/i.test(f.name));
    if (!files.length) return getState();
    const firstNewIdx = tracks.length;
    files.forEach((file) => {
      const cleanName = file.name.replace(/\.[^.]+$/, '');
      tracks.push({
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: cleanName,
        artist: '本地音频',
        type: 'local',
        url: URL.createObjectURL(file),
      });
    });
    return selectTrack(firstNewIdx, true);
  }

  function getState() {
    return {
      playing,
      currentIdx,
      volume,
      track: tracks[currentIdx],
      tracks: tracks.map((t, i) => ({ idx: i, title: t.title, artist: t.artist, type: t.type })),
    };
  }

  function getProgress() {
    const tr = tracks[currentIdx];
    if (!tr) return { current: 0, duration: 0, ratio: 0 };
    if (tr.type === 'local' && htmlAudio) {
      const dur = Number.isFinite(htmlAudio.duration) && htmlAudio.duration > 0 ? htmlAudio.duration : 0;
      const cur = Number.isFinite(htmlAudio.currentTime) ? htmlAudio.currentTime : 0;
      return { current: cur, duration: dur, ratio: dur > 0 ? Math.min(1, cur / dur) : 0 };
    }
    // 内置合成曲目按 16 拍一个循环周期显示进度
    const totalSteps = tr.melody ? tr.melody.length : 16;
    const dur = (totalSteps * (tr.stepMs || 600)) / 1000;
    const curStep = stepCount % totalSteps;
    const cur = (curStep * (tr.stepMs || 600)) / 1000;
    return { current: cur, duration: dur, ratio: dur > 0 ? cur / dur : 0 };
  }

  function seek(ratio) {
    const r = THREE.MathUtils.clamp(Number(ratio) || 0, 0, 1);
    const tr = tracks[currentIdx];
    if (!tr) return;
    if (tr.type === 'local' && htmlAudio && Number.isFinite(htmlAudio.duration) && htmlAudio.duration > 0) {
      htmlAudio.currentTime = r * htmlAudio.duration;
      return;
    }
    const totalSteps = tr.melody ? tr.melody.length : 16;
    stepCount = Math.floor(r * totalSteps);
  }

  return { start: startCurrent, stop, toggle, selectTrack, next, prev, setVolume, addLocalFiles, getProgress, seek, getState };
}

/** 音符图标贴图（用于 HomePod 播放时的飘浮微光音符） */
function createNoteSpriteTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.font = '700 42px Inter, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('♪', 32, 34);
  return new THREE.CanvasTexture(c);
}

/** 穿衣镜隐藏发光手写座右铭贴图 */
function createMirrorMottoTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 680;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 680);

  // 柔和发光星芒装饰
  g.fillStyle = 'rgba(255, 240, 200, 0.95)';
  g.font = '600 26px Inter, sans-serif';
  g.textAlign = 'center';
  g.fillText('✦', 128, 175);

  g.shadowColor = 'rgba(255, 210, 150, 0.9)';
  g.shadowBlur = 16;
  g.fillStyle = '#fff9ee';
  g.font = 'italic 700 32px Georgia, serif';
  g.fillText('Stay Curious', 128, 255);
  g.font = 'italic 600 22px Georgia, serif';
  g.fillText('Ship AI', 128, 308);
  g.fillText('That Matters.', 128, 344);

  g.shadowBlur = 8;
  g.fillStyle = 'rgba(255, 245, 228, 0.86)';
  g.font = '500 18px "Noto Sans SC", sans-serif';
  g.fillText('保持好奇 · 持续交付', 128, 412);
  g.fillText(PROFILE.identity.name, 128, 456);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDeskScene({ canvas, container, onPick, onHover, onMoodChange, onLightChange, onEasterEgg }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.78;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x161220);
  scene.fog = new THREE.FogExp2(0xd88878, 0.014);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.24;
  pmrem.dispose();

  // 全景看房式室内 360° 中心视角：站在房间中央安全区域，默认朝向最美工作台+落地窗构图
  const defaultTarget = new THREE.Vector3(0.25, 1.78, 0.15);
  const defaultCamPos = new THREE.Vector3(1.85, 2.02, 1.95);

  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 120);
  camera.position.copy(defaultCamPos);

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.22, 0.58, 0.92);
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  const hemiLight = new THREE.HemisphereLight(0xd99f82, 0x4a3345, 0.32);
  scene.add(hemiLight);

  const keySun = new THREE.DirectionalLight(0xff8d42, 2.35);
  keySun.position.set(-12.0, 3.8, 1.6);
  keySun.castShadow = true;
  keySun.shadow.mapSize.set(2048, 2048);
  keySun.shadow.camera.left = -7.5;
  keySun.shadow.camera.right = 7.5;
  keySun.shadow.camera.top = 7.5;
  keySun.shadow.camera.bottom = -7.5;
  keySun.shadow.bias = -0.0005;
  keySun.shadow.radius = 4;
  scene.add(keySun);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(defaultTarget);
  controls.enableZoom = false; // 改用光学 FOV 平滑变焦，360° 任意角度缩放永不穿墙
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.rotateSpeed = 0.5;
  controls.minPolarAngle = 0.85;
  controls.maxPolarAngle = 2.02;
  controls.minAzimuthAngle = -Infinity;
  controls.maxAzimuthAngle = Infinity;
  controls.update();

  // =========================================================================
  // PBR 材质库
  // =========================================================================
  const floorMaps = createWoodFloorMaps();
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorMaps.map,
    bumpMap: floorMaps.bumpMap,
    bumpScale: 0.025,
    roughnessMap: floorMaps.roughnessMap,
    roughness: 0.52,
    metalness: 0.04,
  });

  const plasterMaps = createPlasterWallMaps();
  const wallMat = new THREE.MeshStandardMaterial({
    map: plasterMaps.map,
    bumpMap: plasterMaps.bumpMap,
    bumpScale: 0.015,
    roughness: 0.9,
    metalness: 0.01,
  });

  const fabricBump = createFabricBumpTexture(7);
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf6f0e6, roughness: 0.55 });
  const oakMat = new THREE.MeshStandardMaterial({ map: createWoodTexture('#c99666', '#916036'), roughness: 0.46, metalness: 0.04 });
  const walnutMat = new THREE.MeshStandardMaterial({ map: createWoodTexture('#6e482b', '#442814'), roughness: 0.42, metalness: 0.06 });
  const blackAlumMat = new THREE.MeshPhysicalMaterial({ color: 0x20232b, metalness: 0.85, roughness: 0.28, clearcoat: 0.35 });
  const aluminumMat = new THREE.MeshPhysicalMaterial({ color: 0xe0e4ec, metalness: 0.9, roughness: 0.2, clearcoat: 0.45 });
  const brassMat = new THREE.MeshPhysicalMaterial({ color: 0xdba968, metalness: 0.88, roughness: 0.22 });
  const ceramicMat = new THREE.MeshPhysicalMaterial({ color: 0xfbf8f3, roughness: 0.16, clearcoat: 0.85, clearcoatRoughness: 0.1 });
  const darkGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x0a0d16, roughness: 0.06, metalness: 0.15, clearcoat: 1.0 });
  const liquidGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transmission: 0.82,
    transparent: true,
    roughness: 0.06,
    ior: 1.46,
    thickness: 0.3,
    clearcoat: 1.0,
  });
  const feltMat = new THREE.MeshStandardMaterial({ color: 0x2d303c, bumpMap: fabricBump, bumpScale: 0.015, roughness: 0.94 });
  const linenMat = new THREE.MeshStandardMaterial({ color: 0xf4ede2, bumpMap: fabricBump, bumpScale: 0.02, roughness: 0.92 });
  const duvetMat = new THREE.MeshStandardMaterial({ color: 0xd48e6f, bumpMap: fabricBump, bumpScale: 0.028, roughness: 0.9 });
  const blanketMat = new THREE.MeshStandardMaterial({ color: 0x7b93a3, bumpMap: fabricBump, bumpScale: 0.035, roughness: 0.94 });
  const linenClothTex = createLinenClothTexture();
  const curtainMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbf4ea,
    map: linenClothTex,
    bumpMap: fabricBump,
    bumpScale: 0.022,
    roughness: 0.9,
    metalness: 0.0,
    sheen: 0.65,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(0xfff7ec),
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });

  const world = new THREE.Group();
  scene.add(world);

  const pickables = [];
  const mark = (group, target, label) => {
    group.userData = { target, label, baseScale: group.scale.x };
    pickables.push(group);
    world.add(group);
  };

  // =========================================================================
  // 1. 全封闭温馨卧室建筑结构 + 胡桃木格栅背景墙 + 吊顶灯槽
  // =========================================================================
  const floorMesh = shadowed(new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.12, 10.4), floorMat), false, true);
  floorMesh.position.y = -0.04;
  world.add(floorMesh);

  const backWall = shadowed(new THREE.Mesh(new THREE.BoxGeometry(10.6, 5.2, 0.36), wallMat), false, true);
  backWall.position.set(0, 2.55, -5.1);
  const rightWall = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.36, 5.2, 10.6), wallMat), false, true);
  rightWall.position.set(5.1, 2.55, 0);
  const frontWall = shadowed(new THREE.Mesh(new THREE.BoxGeometry(10.6, 5.2, 0.36), wallMat), false, true);
  frontWall.position.set(0, 2.55, 5.1);

  const slatBacking = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.9, 0.04), feltMat);
  slatBacking.position.set(1.75, 2.55, -4.9);
  world.add(slatBacking);
  const slatGeo = new RoundedBoxGeometry(0.085, 4.9, 0.08, 2, 0.015);
  const slatCount = 24;
  const slats = new THREE.InstancedMesh(slatGeo, walnutMat, slatCount);
  const slatDummy = new THREE.Object3D();
  for (let i = 0; i < slatCount; i += 1) {
    slatDummy.position.set(-0.08 + i * 0.16, 2.55, -4.87);
    slatDummy.updateMatrix();
    slats.setMatrixAt(i, slatDummy.matrix);
  }
  slats.castShadow = true;
  slats.receiveShadow = true;
  world.add(slats);
  // 格栅墙与微水泥墙交界处的极细黄铜收边压条
  const wallBrassTrim = rbox(0.025, 4.9, 0.09, 0.006, brassMat);
  wallBrassTrim.position.set(-0.18, 2.55, -4.87);
  world.add(wallBrassTrim);

  const ceiling = shadowed(new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.24, 10.6), new THREE.MeshStandardMaterial({ color: 0xf4eee6, roughness: 0.92 })), false, true);
  ceiling.position.set(0, 5.18, 0);
  const coveMat = new THREE.MeshBasicMaterial({ color: 0xffb878 });
  [
    [0, 5.05, -4.65, 9.4, 0.035, 0.05],
    [0, 5.05, 4.65, 9.4, 0.035, 0.05],
    [-4.65, 5.05, 0, 0.05, 0.035, 9.4],
    [4.65, 5.05, 0, 0.05, 0.035, 9.4],
  ].forEach(([cx, cy, cz, cw, ch, cd]) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), coveMat);
    strip.position.set(cx, cy, cz);
    world.add(strip);
  });

  // 野口勇 Akari 风格精细纸灯笼吊灯（带上下胡桃木收口与 7 道细竹骨圆环）
  const pendantGroup = new THREE.Group();
  pendantGroup.position.set(-0.2, 5.06, -0.35);
  const ceilingCanopy = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.05, 24), brassMat);
  ceilingCanopy.position.y = -0.025;
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.88, 8), blackAlumMat);
  cord.position.y = -0.45;
  const pendantMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff5e4,
    emissive: 0xffb974,
    emissiveIntensity: 1.05,
    roughness: 0.55,
  });
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.42, 36, 28), pendantMat);
  lantern.scale.set(1.22, 0.84, 1.22);
  lantern.position.y = -1.08;
  // 上下木质收口环 + 精细横向竹骨线环
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.06, 24), walnutMat);
  topCap.position.y = -0.74;
  const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.04, 24), walnutMat);
  botCap.position.y = -1.42;
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xb89674, roughness: 0.7 });
  for (let r = -3; r <= 3; r += 1) {
    const phi = (r / 4) * (Math.PI * 0.44);
    const ribRadius = Math.cos(phi) * 0.425 * 1.22;
    const ribY = -1.08 + Math.sin(phi) * 0.42 * 0.84;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(ribRadius, 0.0055, 8, 48), ribMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = ribY;
    pendantGroup.add(rib);
  }
  const ceilingLight = new THREE.PointLight(0xffb878, 1.35, 14.5);
  ceilingLight.position.set(0, -1.6, 0);
  pendantGroup.add(ceilingCanopy, cord, lantern, topCap, botCap, ceilingLight);
  world.add(pendantGroup);

  [
    [0, 0.14, -4.9, 10.0, 0.24, 0.07],
    [-4.9, 0.14, 0, 0.07, 0.24, 10.0],
    [4.9, 0.14, 0, 0.07, 0.24, 10.0],
    // 前墙踢脚线在卧室门洞（x ∈ [-0.44, +1.64]）处断开，彻底消除踢脚线横穿门底
    [-2.72, 0.14, 4.9, 4.56, 0.24, 0.07],
    [3.32, 0.14, 4.9, 3.36, 0.24, 0.07],
  ].forEach(([x, y, z, w, h, d]) => {
    const b = rbox(w, h, d, 0.02, trimMat);
    b.position.set(x, y, z);
    world.add(b);
  });
  world.add(backWall, rightWall, frontWall, ceiling);

  // =========================================================================
  // 右墙可双开极简衣柜（含内部挂衣杆、4 件极简衣物、收纳盒与铰链双开门）
  // =========================================================================
  const wardrobeGroup = new THREE.Group();
  wardrobeGroup.position.set(4.48, 0, -0.35);
  const wDepth = 0.84;
  const wHeight = 3.9;
  const wWidth = 2.36;
  const wallT = 0.06;

  // 柜体空腔外壳（背板、顶底板、左右侧板与内部隔板）
  const wBack = rbox(wallT, wHeight, wWidth, 0.015, linenMat);
  wBack.position.set(wDepth / 2 - wallT / 2, wHeight / 2 + 0.02, 0);
  const wTop = rbox(wDepth, wallT, wWidth, 0.015, linenMat);
  wTop.position.set(0, wHeight, 0);
  const wBot = rbox(wDepth, 0.08, wWidth, 0.015, linenMat);
  wBot.position.set(0, 0.06, 0);
  const wSideL = rbox(wDepth, wHeight, wallT, 0.015, linenMat);
  wSideL.position.set(0, wHeight / 2 + 0.02, -wWidth / 2 + wallT / 2);
  const wSideR = rbox(wDepth, wHeight, wallT, 0.015, linenMat);
  wSideR.position.set(0, wHeight / 2 + 0.02, wWidth / 2 - wallT / 2);
  const wShelf = rbox(wDepth - 0.1, 0.05, wWidth - 0.12, 0.01, oakMat);
  wShelf.position.set(0.02, 2.95, 0);
  wardrobeGroup.add(wBack, wTop, wBot, wSideL, wSideR, wShelf);

  // 内部顶部亚麻收纳盒（带盖沿与棕色皮质拉手）+ 开门感应暖光灯带 + 黄铜挂衣杆
  const storageBoxMat = new THREE.MeshStandardMaterial({ color: 0xddd0bf, bumpMap: fabricBump, bumpScale: 0.024, roughness: 0.92 });
  const leatherStrapMat = new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.58 });
  [-0.54, 0.54].forEach((bz) => {
    const box = rbox(0.56, 0.36, 0.78, 0.028, storageBoxMat);
    box.position.set(0.02, 3.16, bz);
    const lid = rbox(0.59, 0.06, 0.81, 0.02, linenMat);
    lid.position.set(0.02, 3.35, bz);
    const strap = rbox(0.025, 0.05, 0.16, 0.008, leatherStrapMat);
    strap.position.set(-0.27, 3.17, bz);
    wardrobeGroup.add(box, lid, strap);
  });

  // 隔板下方隐藏式开门感应暖白灯带 + 内部柔和照明
  const wardrobeLedMat = new THREE.MeshBasicMaterial({ color: 0xffe4b8, transparent: true, opacity: 0.0 });
  const wardrobeLedStrip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.016, wWidth - 0.24), wardrobeLedMat);
  wardrobeLedStrip.position.set(-0.18, 2.91, 0);
  const wardrobeLight = new THREE.PointLight(0xffdfa8, 0, 3.6);
  wardrobeLight.position.set(-0.1, 2.5, 0);
  wardrobeGroup.add(wardrobeLedStrip, wardrobeLight);

  const closetRod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, wWidth - 0.14, 14), brassMat);
  closetRod.rotation.x = Math.PI / 2;
  closetRod.position.set(0.02, 2.72, 0);
  wardrobeGroup.add(closetRod);

  // 4 件精细简约日常挂衣（金属钩 + 原木斜肩衣架 + 溜肩衣身 + 垂袖 + 领口细节）
  const garmentSpecs = [
    { z: -0.72, color: 0xf4efe6, len: 1.04, type: 'shirt', tilt: 0.03 },    // 奶白翻领衬衫
    { z: -0.26, color: 0x454b58, len: 1.08, type: 'hoodie', tilt: -0.02 },  // 深灰极简卫衣
    { z: 0.22, color: 0xd2c0a8, len: 1.02, type: 'knit', tilt: 0.025 },     // 燕麦针织开衫
    { z: 0.7, color: 0x2c3340, len: 1.24, type: 'coat', tilt: -0.02 },      // 炭黑极简外套
  ];
  garmentSpecs.forEach(({ z, color, len, type, tilt }) => {
    const gUnit = new THREE.Group();
    gUnit.position.set(0.02, 2.72, z);
    gUnit.rotation.x = tilt;

    // 黄铜挂钩 + 原木斜肩三角衣架
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 8, 16, Math.PI * 1.25), brassMat);
    hook.rotation.y = Math.PI / 2;
    hook.position.set(0, -0.02, 0);
    const armL = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 8), oakMat));
    armL.rotation.z = 1.15;
    armL.position.set(-0.12, -0.11, 0);
    const armR = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 8), oakMat));
    armR.rotation.z = -1.15;
    armR.position.set(0.12, -0.11, 0);
    const bar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.44, 8), oakMat));
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, -0.18, 0);
    gUnit.add(hook, armL, armR, bar);

    const clothMat = new THREE.MeshPhysicalMaterial({
      color,
      bumpMap: fabricBump,
      bumpScale: 0.024,
      roughness: 0.9,
      sheen: 0.45,
      sheenRoughness: 0.82,
    });

    // 溜肩圆润衣身（上窄下略垂，带柔和褶皱质感）
    const shoulder = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.36, 8, 14), clothMat));
    shoulder.rotation.z = Math.PI / 2;
    shoulder.scale.set(1, 1, 0.85);
    shoulder.position.set(0, -0.19, 0);

    const torso = shadowed(new THREE.Mesh(createSculptedSoftGeometry(0.44, len, 0.11, 0.02, 0.012), clothMat));
    torso.position.set(0, -0.22 - len * 0.5, 0);

    // 左右自然垂落衣袖（紧贴衣身两侧，层次感强）
    [-0.23, 0.23].forEach((sx) => {
      const sleeve = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.044, len * 0.62, 6, 12), clothMat));
      sleeve.position.set(sx, -0.22 - len * 0.34, 0.01);
      sleeve.rotation.z = sx > 0 ? 0.06 : -0.06;
      gUnit.add(sleeve);
    });

    // 领口 / 门襟 / 连帽精致小细节
    if (type === 'shirt' || type === 'coat') {
      const lapelL = rbox(0.065, 0.18, 0.125, 0.01, clothMat);
      lapelL.position.set(-0.045, -0.22, 0);
      lapelL.rotation.z = 0.24;
      const lapelR = rbox(0.065, 0.18, 0.125, 0.01, clothMat);
      lapelR.position.set(0.045, -0.22, 0);
      lapelR.rotation.z = -0.24;
      gUnit.add(lapelL, lapelR);
    } else if (type === 'hoodie') {
      const hood = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), clothMat));
      hood.scale.set(1.05, 0.85, 0.9);
      hood.position.set(0, -0.15, 0.04);
      gUnit.add(hood);
    }
    gUnit.add(shoulder, torso);
    wardrobeGroup.add(gUnit);
  });

  // 衣柜底层：左叠放 3 件圆润莫兰迪针织衫 + 右一双极简小白鞋
  const foldedColors = [0x8b9dad, 0xe8dfd2, 0xb8967c];
  foldedColors.forEach((fc, idx) => {
    const folded = shadowed(
      new THREE.Mesh(
        createSculptedSoftGeometry(0.46, 0.11, 0.56, 0.022, 0.008),
        new THREE.MeshStandardMaterial({ color: fc, bumpMap: fabricBump, bumpScale: 0.025, roughness: 0.93 })
      )
    );
    folded.position.set(0.02, 0.16 + idx * 0.115, -0.56);
    folded.rotation.y = (idx - 1) * 0.05;
    wardrobeGroup.add(folded);
  });

  const sneakerSoleMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.55 });
  const sneakerUpperMat = new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.78 });
  [0.36, 0.62].forEach((sz, idx) => {
    const shoe = new THREE.Group();
    shoe.position.set(-0.02, 0.1, sz);
    shoe.rotation.y = idx === 0 ? -0.1 : 0.08;
    const sole = rbox(0.42, 0.045, 0.16, 0.015, sneakerSoleMat);
    sole.position.y = 0.022;
    const upper = rbox(0.32, 0.095, 0.145, 0.04, sneakerUpperMat);
    upper.position.set(0.03, 0.08, 0);
    const toe = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), sneakerUpperMat));
    toe.scale.set(1.25, 0.65, 1.0);
    toe.position.set(-0.13, 0.068, 0);
    shoe.add(sole, upper, toe);
    wardrobeGroup.add(shoe);
  });

  // 左右两扇可绕铰链向外打开的柜门
  const doorW = (wWidth - 0.14) / 2;
  const wDoorLeftPivot = new THREE.Group();
  wDoorLeftPivot.position.set(-wDepth / 2 + 0.03, 0, -wWidth / 2 + 0.06);
  const wDoorLeft = rbox(0.045, wHeight - 0.14, doorW, 0.015, linenMat);
  wDoorLeft.position.set(0, wHeight / 2 + 0.02, doorW / 2);
  const wHandleL = rbox(0.04, 0.65, 0.035, 0.01, brassMat);
  wHandleL.position.set(-0.04, 1.95, doorW - 0.12);
  wDoorLeftPivot.add(wDoorLeft, wHandleL);

  const wDoorRightPivot = new THREE.Group();
  wDoorRightPivot.position.set(-wDepth / 2 + 0.03, 0, wWidth / 2 - 0.06);
  const wDoorRight = rbox(0.045, wHeight - 0.14, doorW, 0.015, linenMat);
  wDoorRight.position.set(0, wHeight / 2 + 0.02, -doorW / 2);
  const wHandleR = rbox(0.04, 0.65, 0.035, 0.01, brassMat);
  wHandleR.position.set(-0.04, 1.95, -doorW + 0.12);
  wDoorRightPivot.add(wDoorRight, wHandleR);

  wardrobeGroup.add(wDoorLeftPivot, wDoorRightPivot);
  mark(wardrobeGroup, 'toggle-wardrobe', '打开衣柜 · 看看 AI PM 今日穿搭');

  // =========================================================================
  // 黄铜全身穿衣镜（点击点亮隐藏发光手写座右铭）
  // =========================================================================
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(4.86, 1.38, 1.65);
  const mirrorFrame = rbox(0.07, 2.45, 0.92, 0.03, brassMat);
  const mirrorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 2.34),
    new THREE.MeshPhysicalMaterial({ color: 0xe6ecf2, metalness: 0.95, roughness: 0.05, clearcoat: 1.0 })
  );
  mirrorGlass.rotation.y = -Math.PI / 2;
  mirrorGlass.position.set(-0.04, 0, 0);
  const mirrorMottoMat = new THREE.MeshBasicMaterial({
    map: createMirrorMottoTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });
  const mirrorMottoMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.25), mirrorMottoMat);
  mirrorMottoMesh.rotation.y = -Math.PI / 2;
  mirrorMottoMesh.position.set(-0.046, 0, 0);
  mirrorGroup.add(mirrorFrame, mirrorGlass, mirrorMottoMesh);
  mark(mirrorGroup, 'toggle-mirror', '点击穿衣镜 · 点亮隐藏座右铭');

  // =========================================================================
  // 前墙精致原木卧室门（双层精装门套 + 长虹玻璃窄窗 + 立体凹框门芯 + 黄铜合页与 L 型执手 + 真实走廊透视景）
  // =========================================================================
  const roomDoorGroup = new THREE.Group();
  roomDoorGroup.position.set(0.6, 0, 4.88);

  // 1) 双层阶梯式精装门套（外宽线条 + 内凹止口门框 + 底部拉丝黄铜门槛压条）
  const doorOuterTop = rbox(2.08, 0.16, 0.14, 0.02, trimMat);
  doorOuterTop.position.set(0, 3.64, -0.02);
  const doorInnerTop = rbox(1.86, 0.08, 0.2, 0.015, walnutMat);
  doorInnerTop.position.set(0, 3.55, 0.01);
  [-0.98, 0.98].forEach((dx) => {
    const outerPost = rbox(0.14, 3.7, 0.14, 0.02, trimMat);
    outerPost.position.set(dx, 1.85, -0.02);
    const innerJamb = rbox(0.06, 3.56, 0.2, 0.012, walnutMat);
    innerJamb.position.set(dx - Math.sign(dx) * 0.08, 1.78, 0.01);
    roomDoorGroup.add(outerPost, innerJamb);
  });
  const threshold = rbox(1.86, 0.024, 0.18, 0.008, brassMat);
  threshold.position.set(0, 0.028, 0);
  // 地面小巧黄铜防撞门吸（位于门轴侧内地板上）
  const doorStop = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.09, 16), brassMat));
  doorStop.position.set(0.95, 0.06, -0.35);

  // 2) 门后真实走廊透视暖景（含挂画、边几、地板透视与暖光照入卧室）
  const hallwayTex = createHallwayViewTexture();
  const hallwayMat = new THREE.MeshBasicMaterial({ map: hallwayTex, transparent: true, opacity: 0.0 });
  const hallwayBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 3.5), hallwayMat);
  hallwayBackdrop.rotation.y = Math.PI;
  hallwayBackdrop.position.set(0, 1.77, 0.02);
  const hallwayLight = new THREE.PointLight(0xffcf94, 0, 6.2);
  hallwayLight.position.set(0, 2.25, -0.5);

  // 3) 绕右侧门轴向室内平滑推开的精致原木门扇
  const roomDoorPivot = new THREE.Group();
  roomDoorPivot.position.set(0.86, 0, -0.03);

  const doorPanelRecessMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#b88456', '#7c4e28'),
    roughness: 0.5,
    metalness: 0.05,
  });
  const flutedGlassTex = createFlutedGlassTexture();
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    map: flutedGlassTex,
    color: 0xfff4e2,
    emissive: 0xffc688,
    emissiveIntensity: 0.26,
    roughness: 0.24,
    metalness: 0.04,
    clearcoat: 0.7,
  });

  // 门扇主体结构（底边留出 4.5cm 真实门缝高于门槛与地毯，零刮擦）
  const doorCore = rbox(1.72, 3.46, 0.072, 0.016, oakMat);
  doorCore.position.set(-0.86, 1.795, 0);

  // 用 4 条真实立体凸起木框条围出真正内凹的 Shaker 门芯（彻底告别实心块互穿或遮挡）
  const addRecessedFrame = (cx, cy, w, h, border = 0.07, frameDepth = 0.098, mat = walnutMat) => {
    const topBar = rbox(w, border, frameDepth, 0.008, mat);
    topBar.position.set(cx, cy + (h - border) * 0.5, 0);
    const botBar = rbox(w, border, frameDepth, 0.008, mat);
    botBar.position.set(cx, cy - (h - border) * 0.5, 0);
    const leftBar = rbox(border, h - border * 2, frameDepth, 0.008, mat);
    leftBar.position.set(cx - (w - border) * 0.5, cy, 0);
    const rightBar = rbox(border, h - border * 2, frameDepth, 0.008, mat);
    rightBar.position.set(cx + (w - border) * 0.5, cy, 0);
    const recessPanel = rbox(w - border * 2 + 0.01, h - border * 2 + 0.01, 0.08, 0.006, doorPanelRecessMat);
    recessPanel.position.set(cx, cy, 0);
    roomDoorPivot.add(topBar, botBar, leftBar, rightBar, recessPanel);
  };
  addRecessedFrame(-0.86, 0.88, 1.28, 1.22, 0.075, 0.098, walnutMat);
  addRecessedFrame(-0.86, 2.47, 1.28, 1.46, 0.075, 0.098, walnutMat);

  // 上半部竖向长虹磨砂透光玻璃窄窗（四边细黑框围住长虹玻璃，透出柔和光感）
  const gw = 0.36;
  const gh = 1.14;
  const gb = 0.032;
  const gTop = rbox(gw, gb, 0.104, 0.006, blackAlumMat);
  gTop.position.set(-0.86, 2.47 + (gh - gb) * 0.5, 0);
  const gBot = rbox(gw, gb, 0.104, 0.006, blackAlumMat);
  gBot.position.set(-0.86, 2.47 - (gh - gb) * 0.5, 0);
  const gLeft = rbox(gb, gh - gb * 2, 0.104, 0.006, blackAlumMat);
  gLeft.position.set(-0.86 - (gw - gb) * 0.5, 2.47, 0);
  const gRight = rbox(gb, gh - gb * 2, 0.104, 0.006, blackAlumMat);
  gRight.position.set(-0.86 + (gw - gb) * 0.5, 2.47, 0);
  const glassPane = new THREE.Mesh(new THREE.BoxGeometry(gw - gb * 2 + 0.008, gh - gb * 2 + 0.008, 0.09), doorGlassMat);
  glassPane.position.set(-0.86, 2.47, 0);
  roomDoorPivot.add(gTop, gBot, gLeft, gRight, glassPane);

  // 门扇上下横向极细黄铜装饰嵌线
  [1.6, 3.3].forEach((by) => {
    const brassInlay = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.012, 0.078), brassMat);
    brassInlay.position.set(-0.86, by, 0);
    roomDoorPivot.add(brassInlay);
  });

  // 3 枚拉丝黄铜门轴合页（上、中、下真实位置）
  [0.52, 1.78, 3.06].forEach((hy) => {
    const hinge = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 12), brassMat));
    hinge.position.set(-0.005, hy, -0.042);
    roomDoorPivot.add(hinge);
  });

  // 真实 L 型杠杆门把手 + 圆形锁座 + 下方独立反锁旋钮（开门瞬间带下压回弹动画）
  const handleBase = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.018, 22), brassMat));
  handleBase.rotation.x = Math.PI / 2;
  handleBase.position.set(-1.54, 1.66, -0.045);

  const doorHandlePivot = new THREE.Group();
  doorHandlePivot.position.set(-1.54, 1.66, -0.055);
  const handleStem = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.075, 14), brassMat));
  handleStem.rotation.x = Math.PI / 2;
  handleStem.position.z = -0.036;
  const handleLever = rbox(0.24, 0.032, 0.022, 0.01, brassMat);
  handleLever.position.set(0.105, 0, -0.072);
  doorHandlePivot.add(handleStem, handleLever);

  // 下方圆形钥匙锁孔 / 反锁旋钮座
  const lockRosette = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.016, 20), brassMat));
  lockRosette.rotation.x = Math.PI / 2;
  lockRosette.position.set(-1.54, 1.48, -0.045);
  const lockThumb = rbox(0.018, 0.052, 0.026, 0.006, blackAlumMat);
  lockThumb.position.set(-1.54, 1.48, -0.06);

  roomDoorPivot.add(
    doorCore,
    handleBase,
    doorHandlePivot,
    lockRosette,
    lockThumb
  );
  roomDoorGroup.add(doorOuterTop, doorInnerTop, threshold, doorStop, hallwayBackdrop, hallwayLight, roomDoorPivot);
  mark(roomDoorGroup, 'toggle-door', '推开卧室门 · 看看门外走廊');

  // 卧室门左侧墙面：3D 智能卧室主灯开关面板（带拨片倾斜与微光指示灯）
  const wallSwitchGroup = new THREE.Group();
  wallSwitchGroup.position.set(-0.78, 1.88, 4.9);
  const swPlate = rbox(0.26, 0.28, 0.03, 0.012, ceramicMat);
  const swRocker = rbox(0.14, 0.17, 0.028, 0.008, linenMat);
  swRocker.position.set(0, 0, -0.018);
  const swLedMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  const swLed = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.012, 0.01), swLedMat);
  swLed.position.set(0, -0.095, -0.02);
  // 稍微扩大点击热区方便从房间内点中墙面开关
  const swHit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.12), new THREE.MeshBasicMaterial({ visible: false }));
  wallSwitchGroup.add(swPlate, swRocker, swLed, swHit);
  mark(wallSwitchGroup, 'toggle-main-light', '卧室主灯墙壁开关（早7-8点 / 晚17-23点自动开启）');

  // 身后前墙软装（360° 回头看同样丰满）：复古胡桃木黑胶唱片边柜 + 唱机 + 原木落地衣帽架
  const vinylCabinet = new THREE.Group();
  vinylCabinet.position.set(2.95, 0, 4.42);
  const vcBody = rbox(1.72, 1.12, 0.82, 0.04, walnutMat);
  vcBody.position.y = 0.72;
  [[-0.72, -0.28], [0.72, -0.28], [-0.72, 0.28], [0.72, 0.28]].forEach(([lx, lz]) => {
    const leg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.22, 12), walnutMat));
    leg.position.set(lx, 0.11, lz);
    vinylCabinet.add(leg);
  });
  [-0.4, 0.4].forEach((dx) => {
    const door = rbox(0.76, 0.96, 0.04, 0.02, oakMat);
    door.position.set(dx, 0.72, -0.41);
    const knob = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), brassMat));
    knob.position.set(dx > 0 ? dx - 0.24 : dx + 0.24, 0.74, -0.45);
    vinylCabinet.add(door, knob);
  });
  // 复古黑胶唱片机
  const turntableBase = rbox(0.66, 0.1, 0.52, 0.02, oakMat);
  turntableBase.position.set(-0.28, 1.33, 0);
  const vinylDisc = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.015, 32), darkGlassMat));
  vinylDisc.position.set(-0.34, 1.39, 0);
  const vinylLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.018, 24), new THREE.MeshStandardMaterial({ color: 0xd97a54, roughness: 0.5 }));
  vinylLabel.position.set(-0.34, 1.392, 0);
  const toneArm = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 8), aluminumMat));
  toneArm.rotation.z = Math.PI / 2;
  toneArm.rotation.y = 0.55;
  toneArm.position.set(-0.14, 1.42, -0.06);
  // 边柜上方两张装裱唱片封面画
  [2.45, 3.45].forEach((ax, idx) => {
    const f = rbox(0.76, 0.76, 0.05, 0.02, walnutMat);
    f.position.set(ax, 2.55, 4.88);
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.68),
      new THREE.MeshStandardMaterial({ map: createArtPosterTexture(idx % 2), roughness: 0.4 })
    );
    art.rotation.y = Math.PI;
    art.position.set(ax, 2.55, 4.85);
    world.add(f, art);
  });
  vinylCabinet.add(vcBody, turntableBase, vinylDisc, vinylLabel, toneArm);
  mark(vinylCabinet, 'open-music-player', '复古黑胶唱机 · 打开卧室音乐播放器');

  // 右前角（穿衣镜与黑胶柜之间）：原木落地衣帽架 + 编织收纳篮（彻底避开床侧，动线自然零穿模）
  const coatRack = new THREE.Group();
  coatRack.position.set(4.28, 0, 3.62);
  const rackPole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 2.95, 14), oakMat));
  rackPole.position.y = 1.48;
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    const foot = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.65, 10), oakMat));
    foot.position.set(Math.cos(a) * 0.22, 0.22, Math.sin(a) * 0.22);
    foot.rotation.set(Math.sin(a) * 0.65, 0, -Math.cos(a) * 0.65);
    const peg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.32, 8), oakMat));
    peg.position.set(Math.cos(a) * 0.14, 2.58 + i * 0.08, Math.sin(a) * 0.14);
    peg.rotation.set(-Math.sin(a) * 0.75, 0, Math.cos(a) * 0.75);
    coatRack.add(foot, peg);
  }
  const basket = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.27, 0.54, 24), new THREE.MeshStandardMaterial({ color: 0xd9bfa0, bumpMap: fabricBump, bumpScale: 0.03, roughness: 0.92 })));
  basket.position.set(-0.18, 0.28, -0.72);
  coatRack.add(rackPole, basket);
  world.add(coatRack);

  // =========================================================================
  // 2. 大落地窗 + 真实 3D 室外世界（大气穹顶、阳台、树影与三层 3D 城市群）
  // =========================================================================
  const leftWallBottom = rbox(0.36, 1.0, 10.4, 0.04, wallMat);
  leftWallBottom.position.set(-5.1, 0.48, 0);
  const leftWallTop = rbox(0.36, 0.95, 10.4, 0.04, wallMat);
  leftWallTop.position.set(-5.1, 4.68, 0);
  const leftWallBackPillar = rbox(0.36, 3.4, 2.1, 0.04, wallMat);
  leftWallBackPillar.position.set(-5.1, 2.6, -4.15);
  const leftWallFrontPillar = rbox(0.36, 3.4, 3.9, 0.04, wallMat);
  leftWallFrontPillar.position.set(-5.1, 2.6, 3.25);
  world.add(leftWallBottom, leftWallTop, leftWallBackPillar, leftWallFrontPillar);

  const windowGroup = new THREE.Group();
  windowGroup.position.set(-4.98, 2.6, -0.9);

  const skyDome = createAtmosphericSkyDome();
  scene.add(skyDome.mesh);

  const exteriorGroup = new THREE.Group();
  scene.add(exteriorGroup);

  const balconySlab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 6.2), new THREE.MeshStandardMaterial({ color: 0x7c746c, roughness: 0.85 }));
  balconySlab.position.set(-5.95, 0.65, -0.9);
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 6.0), blackAlumMat);
  railTop.position.set(-6.72, 1.78, -0.9);
  const railGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.98, 5.95),
    new THREE.MeshPhysicalMaterial({ color: 0xcbe2f6, transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.1 })
  );
  railGlass.position.set(-6.72, 1.25, -0.9);
  [-3.6, -1.8, 0.0, 1.8].forEach((rz) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.12, 0.05), blackAlumMat);
    post.position.set(-6.72, 1.22, rz);
    exteriorGroup.add(post);
  });
  exteriorGroup.add(balconySlab, railTop, railGlass);

  // 窗外阳台真实弯曲枝干与多片舒展自然叶片（告别低模球体树冠）
  const outsideTree = new THREE.Group();
  outsideTree.position.set(-6.25, 0.72, -3.1);
  const outBranches = [
    [[0, 0, 0], [0.15, 1.4, 0.25], [0.35, 2.55, 0.75]],
    [[0.08, 1.1, 0.15], [-0.1, 2.2, 0.55], [0.12, 3.15, 1.15]],
    [[0.12, 1.6, 0.3], [0.42, 2.15, 1.05], [0.58, 2.55, 1.55]],
  ];
  outBranches.forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    outsideTree.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.032, 8, false), walnutMat));
  });
  const outLeafGeo = createLeafGeometry();
  const outLeafMats = [
    new THREE.MeshStandardMaterial({ color: 0x2d5e3f, roughness: 0.65, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0x3f7852, roughness: 0.58, side: THREE.DoubleSide }),
  ];
  const outLeaves = [];
  for (let i = 0; i < 24; i += 1) {
    const bPts = outBranches[i % outBranches.length];
    const end = bPts[2];
    const mid = bPts[1];
    const tMix = 0.45 + ((i * 37) % 55) / 100;
    const lx = THREE.MathUtils.lerp(mid[0], end[0], tMix) + Math.sin(i * 2.3) * 0.45;
    const ly = THREE.MathUtils.lerp(mid[1], end[1], tMix) + Math.cos(i * 1.7) * 0.35;
    const lz = THREE.MathUtils.lerp(mid[2], end[2], tMix) + Math.sin(i * 1.9) * 0.45;
    const leaf = new THREE.Mesh(outLeafGeo, outLeafMats[i % 2]);
    leaf.position.set(lx, ly, lz);
    leaf.rotation.set(0.35 + (i % 5) * 0.16, (i * 1.1) % (Math.PI * 2), (i % 3 - 1) * 0.25);
    leaf.scale.setScalar(0.55 + (i % 4) * 0.14);
    outsideTree.add(leaf);
    outLeaves.push({ mesh: leaf, baseZ: lz, phase: i * 0.65 });
  }
  exteriorGroup.add(outsideTree);

  const facadeMaps = createBuildingFacadeMaps();
  const buildingMat = new THREE.MeshStandardMaterial({
    map: facadeMaps.map,
    emissive: new THREE.Color(0xffdfa8),
    emissiveMap: facadeMaps.emissiveMap,
    emissiveIntensity: 0.72,
    roughness: 0.42,
    metalness: 0.35,
  });
  const farBuildingMat = new THREE.MeshStandardMaterial({
    color: 0x454e66,
    emissive: new THREE.Color(0xffcf94),
    emissiveMap: facadeMaps.emissiveMap,
    emissiveIntensity: 0.5,
    roughness: 0.65,
    metalness: 0.2,
  });

  const beaconLights = [];
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const citySpecs = [
    [-16.5, -9.5, 4.2, 16.0, 4.4, false, true],
    [-18.0, -3.2, 3.8, 13.5, 4.0, false, false],
    [-17.2, 3.0, 4.6, 18.5, 4.6, false, true],
    [-19.5, 9.2, 4.0, 14.5, 4.2, false, false],
    [-28.0, -14.0, 5.8, 25.0, 5.8, true, true],
    [-26.5, -6.5, 5.2, 29.0, 5.2, true, true],
    [-29.5, 0.5, 6.0, 22.0, 5.6, true, false],
    [-27.5, 7.2, 5.4, 27.5, 5.4, true, true],
    [-31.0, 14.5, 6.2, 23.0, 6.0, true, false],
    [-36.5, -3.5, 7.0, 34.0, 6.8, true, true],
    [-35.0, 4.8, 6.4, 31.0, 6.4, true, false],
  ];

  citySpecs.forEach(([bx, bz, bw, bh, bd, isFar, hasBeacon], idx) => {
    const bMesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), isFar ? farBuildingMat : buildingMat);
    bMesh.position.set(bx, bh * 0.5 - 10.5, bz);
    exteriorGroup.add(bMesh);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.62, 1.35, bd * 0.62), isFar ? farBuildingMat : buildingMat);
    crown.position.set(bx, bh - 10.5 + 0.65, bz);
    exteriorGroup.add(crown);

    if (hasBeacon) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.2, 6), blackAlumMat);
      spire.position.set(bx, bh - 10.5 + 2.3, bz);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), beaconMat.clone());
      beacon.position.set(bx, bh - 10.5 + 3.45, bz);
      exteriorGroup.add(spire, beacon);
      beaconLights.push({ mesh: beacon, phase: idx * 1.3 });
    }
  });

  const windowHitGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(4.32, 3.24),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, roughness: 0.05, metalness: 0.15, depthWrite: false })
  );
  windowHitGlass.rotation.y = Math.PI / 2;
  windowHitGlass.position.x = -0.02;

  const winTop = rbox(0.32, 0.09, 4.42, 0.015, blackAlumMat);
  winTop.position.set(0.02, 1.62, 0);
  const winBot = rbox(0.58, 0.12, 4.6, 0.03, oakMat);
  winBot.position.set(0.14, -1.62, 0);
  const winMidV = rbox(0.08, 3.2, 0.06, 0.01, blackAlumMat);
  winMidV.position.set(0.04, 0, 0);
  const winMidH = rbox(0.08, 0.06, 4.3, 0.01, blackAlumMat);
  winMidH.position.set(0.04, 0.45, 0);

  for (let b = 0; b < 6; b += 1) {
    const blind = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 4.26), oakMat));
    blind.position.set(0.14, 1.45 - b * 0.14, 0);
    blind.rotation.z = 0.42;
    windowGroup.add(blind);
  }

  const curtainRod = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 4.66, 16), blackAlumMat));
  curtainRod.rotation.x = Math.PI / 2;
  // 窗帘杆前移至 x = 0.58（比宽窗台最前缘 x = 0.43 净空多出 15cm），彻底消除窗帘穿窗台与绿植
  curtainRod.position.set(0.58, 1.84, 0);
  // 窗帘杆两端装饰金属球头与加长墙面支架
  [-2.34, 2.34].forEach((fz) => {
    const finial = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), brassMat));
    finial.position.set(0.58, 1.84, fz);
    windowGroup.add(finial);
  });
  [-2.1, 0, 2.1].forEach((bz) => {
    const bracket = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.035, 0.035), blackAlumMat));
    bracket.position.set(0.3, 1.84, bz);
    windowGroup.add(bracket);
  });

  // 左右双开全落地可拉动亚麻布料窗帘 + 顶部黄铜滑环（严格悬垂在宽窗台前方，优雅垂至距地 14cm）
  const curtainGroup = new THREE.Group();
  curtainGroup.position.set(-4.98 + 0.58, 2.6, -0.9);
  const curtainH = 4.3;
  const leftCurtainGeo = createDynamicCurtainPanel(curtainH, 34, 20);
  const rightCurtainGeo = createDynamicCurtainPanel(curtainH, 34, 20);
  const leftCurtainMesh = shadowed(new THREE.Mesh(leftCurtainGeo, curtainMat));
  const rightCurtainMesh = shadowed(new THREE.Mesh(rightCurtainGeo, curtainMat));
  // 顶边 y = -0.33 + 2.15 = +1.82，紧扣在 y = 1.84 的窗帘杆滑环下缘；底边 y = -2.48（世界 y = 0.12m）
  leftCurtainMesh.position.y = -0.33;
  rightCurtainMesh.position.y = -0.33;
  leftCurtainMesh.frustumCulled = false;
  rightCurtainMesh.frustumCulled = false;
  curtainGroup.add(leftCurtainMesh, rightCurtainMesh);

  const curtainRingsLeft = [];
  const curtainRingsRight = [];
  const ringGeo = new THREE.TorusGeometry(0.036, 0.006, 8, 16);
  for (let r = 0; r < 9; r += 1) {
    const rl = new THREE.Mesh(ringGeo, brassMat);
    rl.position.set(0, 1.84, -2.1);
    curtainGroup.add(rl);
    curtainRingsLeft.push(rl);
    const rr = new THREE.Mesh(ringGeo, brassMat);
    rr.position.set(0, 1.84, 2.1);
    curtainGroup.add(rr);
    curtainRingsRight.push(rr);
  }
  mark(curtainGroup, 'toggle-curtains', '拉动窗帘 · 调节自然采光');

  const sunbeamMat = createSunbeamMaterial();
  const sunbeam1 = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.8), sunbeamMat);
  sunbeam1.position.set(2.4, -0.55, 0.1);
  sunbeam1.rotation.set(0.15, -0.18, -0.34);
  sunbeam1.raycast = () => {};
  const sunbeam2 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.5), sunbeamMat);
  sunbeam2.position.set(2.2, -0.65, -0.8);
  sunbeam2.rotation.set(-0.18, 0.12, -0.34);
  sunbeam2.raycast = () => {};

  // 宽窗台微距小品：两盆错落精致小绿植 + 一叠杂志
  const sillPot1 = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.22, 20), ceramicMat));
  sillPot1.position.set(0.2, -1.45, -1.25);
  const sillPlant1 = shadowed(new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), new THREE.MeshStandardMaterial({ color: 0x458b5b, roughness: 0.65 })));
  sillPlant1.position.set(0.2, -1.28, -1.25);
  const sillPot2 = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.18, 20), new THREE.MeshStandardMaterial({ color: 0xcf7c5c, roughness: 0.6 })));
  sillPot2.position.set(0.22, -1.47, -0.82);
  const sillPlant2 = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), new THREE.MeshStandardMaterial({ color: 0x5ca672, roughness: 0.6 })));
  sillPlant2.scale.set(1, 1.35, 1);
  sillPlant2.position.set(0.22, -1.32, -0.82);
  const sillBook1 = rbox(0.32, 0.04, 0.44, 0.01, new THREE.MeshStandardMaterial({ color: 0xd98a6c, roughness: 0.6 }));
  sillBook1.position.set(0.18, -1.54, 1.1);
  sillBook1.rotation.y = 0.12;
  const sillBook2 = rbox(0.3, 0.036, 0.42, 0.01, linenMat);
  sillBook2.position.set(0.18, -1.5, 1.12);
  sillBook2.rotation.y = -0.08;

  windowGroup.add(windowHitGlass, winTop, winBot, winMidV, winMidH, curtainRod, sunbeam1, sunbeam2, sillPot1, sillPlant1, sillPot2, sillPlant2, sillBook1, sillBook2);
  world.add(windowGroup);

  // =========================================================================
  // 3. 温馨生活区：大地毯、柔性雕塑软包床、床头柜蘑菇台灯、落地灯
  // =========================================================================
  const rug = shadowed(
    new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.04, 4.0),
      new THREE.MeshStandardMaterial({ map: createRugTexture(), bumpMap: fabricBump, bumpScale: 0.025, roughness: 0.96 })
    ),
    false,
    true
  );
  // 留出门扇向内推开的回转净空（z <= 3.55），绝不与推开的门底穿模
  rug.position.set(-1.35, 0.035, 1.55);
  world.add(rug);

  // 精细轻奢双人软包床（胡桃木环抱耳翼床头 + 9 道竖条饱满软包 + 菱形绗缝床垫 + 严格分层无穿模垂落被褥与多层软枕）
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-2.55, 0, 3.05);

  const quiltedTex = createQuiltedMattressTexture();
  const washedDuvetTex = createWashedCottonTexture('#ce9477', 'rgba(116, 66, 44, 0.13)');
  const washedWhiteTex = createWashedCottonTexture('#f6f0e7', 'rgba(155, 142, 126, 0.11)');
  const chunkyKnitTex = createChunkyKnitTexture('#687f8e');

  const bedUpholsteryMat = new THREE.MeshPhysicalMaterial({
    color: 0xebe2d5,
    map: linenClothTex,
    bumpMap: fabricBump,
    bumpScale: 0.028,
    roughness: 0.92,
    sheen: 0.55,
    sheenRoughness: 0.84,
    sheenColor: new THREE.Color(0xfff6ea),
  });
  const quiltedMattressMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: quiltedTex,
    bumpMap: quiltedTex,
    bumpScale: 0.022,
    roughness: 0.9,
    sheen: 0.35,
  });
  const washedDuvetMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: washedDuvetTex,
    bumpMap: fabricBump,
    bumpScale: 0.024,
    roughness: 0.92,
    sheen: 0.45,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color(0xffdfc9),
    side: THREE.DoubleSide,
  });
  const washedCuffMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: washedWhiteTex,
    bumpMap: fabricBump,
    bumpScale: 0.018,
    roughness: 0.91,
    sheen: 0.4,
    sheenRoughness: 0.85,
    side: THREE.DoubleSide,
  });
  const chunkyKnitMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: chunkyKnitTex,
    bumpMap: chunkyKnitTex,
    bumpScale: 0.042,
    roughness: 0.96,
    sheen: 0.48,
    sheenRoughness: 0.9,
    sheenColor: new THREE.Color(0xcbdbe6),
    side: THREE.DoubleSide,
  });
  const pipingMat = new THREE.MeshStandardMaterial({ color: 0xc9bcab, roughness: 0.86 });
  const velvetPillowMat = new THREE.MeshPhysicalMaterial({
    color: 0xd99646,
    bumpMap: fabricBump,
    bumpScale: 0.02,
    roughness: 0.82,
    sheen: 0.85,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xffe4ad),
  });
  const bolsterMat = new THREE.MeshPhysicalMaterial({
    color: 0x6c8494,
    map: chunkyKnitTex,
    bumpMap: chunkyKnitTex,
    bumpScale: 0.032,
    roughness: 0.92,
    sheen: 0.45,
  });

  // 1) 内收胡桃木支撑底框 + 4 条微外撇实木圆锥床脚（带拉丝黄铜脚套）
  const bedSubFrame = rbox(3.74, 0.1, 2.72, 0.03, walnutMat);
  bedSubFrame.position.y = 0.17;
  [[-1.72, -1.18], [1.72, -1.18], [-1.72, 1.18], [1.72, 1.18]].forEach(([lx, lz]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 0.22, lz);
    legPivot.rotation.z = lx > 0 ? 0.09 : -0.09;
    legPivot.rotation.x = lz > 0 ? -0.09 : 0.09;
    const leg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.038, 0.24, 18), walnutMat));
    leg.position.y = -0.11;
    const brassFoot = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.037, 0.055, 16), brassMat));
    brassFoot.position.y = -0.205;
    legPivot.add(leg, brassFoot);
    bedGroup.add(legPivot);
  });

  // 2) 齐边内收软包床围（与床垫同宽，给垂落被褥外侧留足悬空安全间距，彻底零穿模）
  const bedBase = rbox(3.92, 0.34, 2.9, 0.075, bedUpholsteryMat);
  bedBase.position.y = 0.37;
  const bedWoodTrim = rbox(3.96, 0.055, 2.94, 0.02, walnutMat);
  bedWoodTrim.position.y = 0.21;
  const basePiping = rbox(3.94, 0.02, 2.92, 0.01, pipingMat);
  basePiping.position.y = 0.535;
  bedGroup.add(basePiping);

  // 3) 胡桃木环抱耳翼床头（Wingback）+ 9 道竖直饱满软包绗缝 + 拉丝黄铜饰条 + 隐藏洗墙暖光灯带
  const headBackBoard = rbox(0.14, 1.62, 3.12, 0.055, walnutMat);
  headBackBoard.position.set(-2.06, 1.04, 0);
  const headTopCap = rbox(0.26, 0.06, 3.16, 0.028, walnutMat);
  headTopCap.position.set(-1.98, 1.85, 0);
  [-1.55, 1.55].forEach((wz) => {
    const wingOuter = rbox(0.42, 1.62, 0.085, 0.035, walnutMat);
    wingOuter.position.set(-1.9, 1.04, wz);
    const wingPad = rbox(0.32, 1.44, 0.055, 0.026, bedUpholsteryMat);
    wingPad.position.set(-1.87, 1.05, wz - Math.sign(wz) * 0.038);
    bedGroup.add(wingOuter, wingPad);
  });
  const headBrassLine = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.02, 3.02), brassMat), false, false);
  headBrassLine.position.set(-1.84, 1.8, 0);
  const headLedMat = new THREE.MeshBasicMaterial({ color: 0xffd296 });
  const headLedStrip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 2.86), headLedMat);
  headLedStrip.position.set(-2.14, 1.79, 0);
  bedGroup.add(headBackBoard, headTopCap, headBrassLine, headLedStrip);

  const channelGeo = new THREE.CapsuleGeometry(0.155, 1.14, 10, 20);
  channelGeo.scale(0.66, 1, 1.04);
  for (let s = 0; s < 9; s += 1) {
    const channel = shadowed(new THREE.Mesh(channelGeo, bedUpholsteryMat));
    channel.position.set(-1.92, 1.08, -1.32 + s * 0.33);
    bedGroup.add(channel);
  }

  // 4) 酒店级菱形绗缝厚实乳胶床垫（宽 3.88 × 深 2.86，顶面严格在 y = 0.87）
  const mattress = rbox(3.88, 0.38, 2.86, 0.12, quiltedMattressMat);
  mattress.position.set(0.02, 0.68, 0);
  const pipingTop = rbox(3.9, 0.022, 2.88, 0.011, pipingMat);
  pipingTop.position.set(0.02, 0.855, 0);
  const pipingBot = rbox(3.9, 0.022, 2.88, 0.011, pipingMat);
  pipingBot.position.set(0.02, 0.52, 0);
  bedGroup.add(pipingTop, pipingBot);

  // 5) 严格分层无穿模的垂落羽绒被、翻折白被头与斜搭粗针织毛毯（外扩间距递增：1.50 -> 1.54 -> 1.58）
  const duvet = shadowed(
    new THREE.Mesh(
      createDrapedBedClothGeometry({
        startX: -0.44,
        endX: 2.02,
        halfZ: 1.5,
        topY: 0.895,
        cornerR: 0.13,
        sideDrop: 0.38,
        footDrop: 0.32,
        puff: 0.085,
        foldSeed: 0.4,
      }),
      washedDuvetMat
    )
  );
  const duvetCuff = shadowed(
    new THREE.Mesh(
      createDrapedBedClothGeometry({
        startX: -0.78,
        endX: -0.32,
        halfZ: 1.545,
        topY: 0.945,
        cornerR: 0.14,
        sideDrop: 0.33,
        footDrop: 0,
        puff: 0.055,
        foldSeed: 2.1,
        segU: 20,
        segV: 48,
      }),
      washedCuffMat
    )
  );
  const throwBlanket = shadowed(
    new THREE.Mesh(
      createDrapedBedClothGeometry({
        startX: 1.06,
        endX: 1.88,
        halfZ: 1.585,
        topY: 0.985,
        cornerR: 0.14,
        sideDrop: 0.42,
        footDrop: 0,
        puff: 0.042,
        foldSeed: 4.3,
        diagonalSkew: 0.18,
        segU: 26,
        segV: 50,
      }),
      chunkyKnitMat
    )
  );
  // 粗针织毛毯两侧垂落的手工流苏（严格挂在毛毯下摆外侧，零穿模）
  [-1, 1].forEach((sz) => {
    for (let k = 0; k < 8; k += 1) {
      const tX = 1.08 + k * 0.11 + sz * 0.09;
      const tassel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.019, 0.1, 8), washedCuffMat));
      tassel.position.set(tX, 0.39 + Math.sin(k * 1.4) * 0.012, sz * 1.635);
      tassel.rotation.z = Math.sin(k * 1.7 + sz) * 0.07;
      bedGroup.add(tassel);
    }
  });

  // 6) 雕塑感多层次软枕（精确计算倾角与高度，稳落床垫与软包前侧，互不穿插）
  const bedPillows = [];
  [-0.68, 0.68].forEach((pz, idx) => {
    const backPillow = shadowed(
      new THREE.Mesh(createSculptedPillowGeometry(0.58, 0.22, 1.0, { pinch: 0.26, sag: 0.012, wrinkle: 0.012 }), washedCuffMat)
    );
    backPillow.position.set(-1.52, 1.15, pz);
    backPillow.rotation.set(0, idx === 0 ? 0.04 : -0.05, -0.58);
    const frontPillow = shadowed(
      new THREE.Mesh(createSculptedPillowGeometry(0.52, 0.19, 0.9, { pinch: 0.24, sag: 0.02, wrinkle: 0.014 }), washedDuvetMat)
    );
    frontPillow.position.set(-1.12, 1.01, pz + (idx === 0 ? 0.04 : -0.03));
    frontPillow.rotation.set(0, idx === 0 ? -0.05 : 0.04, -0.22);
    bedGroup.add(backPillow, frontPillow);
    bedPillows.push(frontPillow);
  });

  const accentPillowGroup = new THREE.Group();
  const accentPillow = shadowed(
    new THREE.Mesh(createSculptedPillowGeometry(0.44, 0.18, 0.46, { pinch: 0.32, sag: 0.022, wrinkle: 0.01 }), velvetPillowMat)
  );
  const pillowButton = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 16), brassMat));
  pillowButton.position.set(0, 0.068, 0);
  accentPillowGroup.add(accentPillow, pillowButton);
  accentPillowGroup.position.set(-0.84, 1.11, 0.3);
  accentPillowGroup.rotation.set(0.1, 0.28, -0.68);

  const bolsterPillow = new THREE.Group();
  const bolsterBody = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.54, 12, 20), bolsterMat));
  bolsterBody.rotation.x = Math.PI / 2;
  const bolsterCapL = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), pipingMat));
  bolsterCapL.position.z = -0.37;
  const bolsterCapR = bolsterCapL.clone();
  bolsterCapR.position.z = 0.37;
  bolsterPillow.add(bolsterBody, bolsterCapL, bolsterCapR);
  bolsterPillow.rotation.y = 0.14;
  bolsterPillow.position.set(-0.86, 1.02, -0.42);

  bedGroup.add(bedBase, bedWoodTrim, bedSubFrame, mattress, duvet, duvetCuff, throwBlanket, accentPillowGroup, bolsterPillow);
  mark(bedGroup, 'pat-bed', '拍拍枕头 · 整理被褥');

  // 床头柜 + 暖橙蘑菇台灯 + 极简数字电子床头钟（紧邻床头一侧，且完全位于落地窗帘前方，绝不穿窗帘）
  const nightstandGroup = new THREE.Group();
  nightstandGroup.position.set(-3.82, 0, 0.96);
  nightstandGroup.scale.setScalar(0.86);
  const nsBody = rbox(1.05, 0.92, 1.05, 0.06, oakMat);
  nsBody.position.y = 0.58;
  [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].forEach(([lx, lz]) => {
    const leg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.18, 12), oakMat));
    leg.position.set(lx, 0.09, lz);
    nightstandGroup.add(leg);
  });
  [0.36, 0.78].forEach((dy) => {
    const drawer = rbox(0.04, 0.33, 0.88, 0.02, oakMat);
    drawer.position.set(0.52, dy, 0);
    const knob = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 14), brassMat));
    knob.position.set(0.57, dy, 0);
    nightstandGroup.add(drawer, knob);
  });

  // 极简胡桃木 LED 数字床头闹钟（摆在蘑菇灯旁）
  const clockCanvas = document.createElement('canvas');
  clockCanvas.width = 160;
  clockCanvas.height = 72;
  const clkG = clockCanvas.getContext('2d');
  clkG.fillStyle = '#1b1410';
  clkG.fillRect(0, 0, 160, 72);
  clkG.fillStyle = '#ffbe78';
  clkG.font = '700 38px "JetBrains Mono", Inter, monospace';
  clkG.textAlign = 'center';
  clkG.textBaseline = 'middle';
  const nowClk = new Date();
  clkG.fillText(`${String(nowClk.getHours()).padStart(2, '0')}:${String(nowClk.getMinutes()).padStart(2, '0')}`, 80, 38);
  const clockTex = new THREE.CanvasTexture(clockCanvas);
  clockTex.colorSpace = THREE.SRGBColorSpace;
  const bedClock = rbox(0.14, 0.15, 0.32, 0.02, walnutMat);
  bedClock.position.set(0.24, 1.11, 0.32);
  bedClock.rotation.y = -0.35;
  const clockFace = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.12), new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false }));
  clockFace.rotation.y = Math.PI / 2;
  clockFace.position.set(0.072, 0, 0);
  bedClock.add(clockFace);
  nightstandGroup.add(bedClock);

  // 床头柜睡前读物 + 极细黄铜圆框眼镜（拉近看超有生活细节）
  const nightBook = rbox(0.42, 0.055, 0.3, 0.012, new THREE.MeshStandardMaterial({ color: 0x4f7091, roughness: 0.65 }));
  nightBook.position.set(0.2, 1.068, -0.26);
  nightBook.rotation.y = 0.24;
  const glasses = new THREE.Group();
  glasses.position.set(0.2, 1.105, -0.26);
  glasses.rotation.y = 0.55;
  [-0.068, 0.068].forEach((gx) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.005, 8, 24), brassMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.x = gx;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.18, 6), brassMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(gx * 1.68, 0, -0.09);
    glasses.add(rim, arm);
  });
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 6), brassMat);
  bridge.rotation.z = Math.PI / 2;
  glasses.add(bridge);
  nightstandGroup.add(nightBook, glasses);

  const mushroomLampMat = new THREE.MeshPhysicalMaterial({
    color: 0xffb376,
    emissive: 0xff8c42,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    clearcoat: 0.9,
  });
  const mushroomLamp = shadowed(
    new THREE.Mesh(
      new THREE.LatheGeometry([
        new THREE.Vector2(0, 0), new THREE.Vector2(0.18, 0), new THREE.Vector2(0.15, 0.14),
        new THREE.Vector2(0.12, 0.34), new THREE.Vector2(0.32, 0.38), new THREE.Vector2(0.31, 0.56),
        new THREE.Vector2(0.16, 0.68), new THREE.Vector2(0, 0.7),
      ], 40),
      mushroomLampMat
    )
  );
  mushroomLamp.position.set(-0.08, 1.04, -0.1);
  const nightstandLight = new THREE.PointLight(0xffa458, 4.2, 7.5);
  nightstandLight.position.set(0.22, 1.55, 0.1);
  nightstandGroup.add(nsBody, mushroomLamp, nightstandLight);
  mark(nightstandGroup, 'toggle-nightstand', '点击蘑菇台灯 · 独立开关床头小夜灯');

  // 角落暖光落地灯（增加内发光灯泡、金属配重环与黄铜拉线开关）
  const floorLamp = new THREE.Group();
  floorLamp.position.set(-4.05, 0, -3.95);
  const flBase = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.08, 28), walnutMat));
  flBase.position.y = 0.04;
  const flCollar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.08, 20), brassMat));
  flCollar.position.y = 0.1;
  const flPole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 3.25, 16), brassMat));
  flPole.position.y = 1.65;
  const flBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), new THREE.MeshBasicMaterial({ color: 0xfff2cc }));
  flBulb.position.y = 3.18;
  const pullChain = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.42, 6), brassMat);
  pullChain.position.set(0.12, 2.86, 0.08);
  const pullBead = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), brassMat);
  pullBead.position.set(0.12, 2.64, 0.08);
  const flShadeMat = new THREE.MeshStandardMaterial({
    color: 0xfff0d4,
    emissive: 0xffa857,
    emissiveIntensity: 1.05,
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  const flShade = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.5, 0.62, 32, 1, true), flShadeMat));
  flShade.position.y = 3.25;
  const floorLampLight = new THREE.PointLight(0xffb266, 3.8, 9.2);
  floorLampLight.position.set(0.35, 3.1, 0.35);
  const pullCordGroup = new THREE.Group();
  pullCordGroup.add(pullChain, pullBead);
  floorLamp.add(flBase, flCollar, flPole, flBulb, pullCordGroup, flShade, floorLampLight);
  mark(floorLamp, 'toggle-lamp', '拉动开关 · 角落落地灯');

  // =========================================================================
  // 4. 核心工作区：原木电脑桌、弯管人体工学椅、艺术画与桌面 6 物件
  // =========================================================================
  const deskCenterX = 0.85;
  const deskCenterZ = -3.72;
  const deskTopY = 1.44;

  const deskTop = rbox(5.45, 0.14, 2.25, 0.05, oakMat);
  deskTop.position.set(deskCenterX, deskTopY - 0.07, deskCenterZ);
  const drawerUnit = rbox(1.15, 1.32, 1.98, 0.05, walnutMat);
  drawerUnit.position.set(deskCenterX + 2.02, 0.66, deskCenterZ);
  [0.24, 0.66, 1.08].forEach((dy) => {
    const face = rbox(1.02, 0.34, 0.04, 0.02, linenMat);
    face.position.set(deskCenterX + 2.02, dy, deskCenterZ + 1.0);
    const bar = rbox(0.28, 0.032, 0.04, 0.01, brassMat);
    bar.position.set(deskCenterX + 2.02, dy, deskCenterZ + 1.03);
    world.add(face, bar);
  });
  [-0.85, 0.85].forEach((dz) => {
    const leg = rbox(0.1, 1.36, 0.1, 0.02, blackAlumMat);
    leg.position.set(deskCenterX - 2.48, 0.68, deskCenterZ + dz);
    world.add(leg);
  });
  const deskFootBar = rbox(0.1, 0.07, 1.85, 0.02, aluminumMat);
  deskFootBar.position.set(deskCenterX - 2.48, 0.055, deskCenterZ);

  const ledStripMat = new THREE.MeshBasicMaterial({ color: 0xff8240 });
  const ledStrip = new THREE.Mesh(new RoundedBoxGeometry(4.8, 0.04, 0.04, 2, 0.02), ledStripMat);
  ledStrip.position.set(deskCenterX, deskTopY - 0.04, deskCenterZ - 1.13);
  const deskBackLight = new THREE.PointLight(0xff8240, 2.8, 6.5);
  deskBackLight.position.set(deskCenterX, deskTopY + 0.55, deskCenterZ - 0.95);

  const deskMat = rbox(2.95, 0.024, 1.25, 0.01, feltMat);
  deskMat.position.set(deskCenterX - 0.15, deskTopY + 0.012, deskCenterZ + 0.28);
  world.add(deskTop, drawerUnit, deskFootBar, ledStrip, deskBackLight, deskMat);

  [
    { x: -1.75, y: 3.45, w: 0.98, h: 1.3, v: 0 },
    { x: -0.55, y: 3.3, w: 0.86, h: 1.12, v: 1 },
  ].forEach((art) => {
    const frame = rbox(art.w + 0.1, art.h + 0.1, 0.06, 0.02, walnutMat);
    frame.position.set(art.x, art.y, -4.88);
    const canvasMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(art.w, art.h),
      new THREE.MeshStandardMaterial({ map: createArtPosterTexture(art.v), roughness: 0.35 })
    );
    canvasMesh.position.set(art.x, art.y, -4.845);
    world.add(frame, canvasMesh);
  });

  // 高精弯管弧面人体工学椅（双轮万向轮 + 倾仰机构拨杆 + 铝制Y型靠背骨架 + 独立弧形腰托 + 头枕连杆）
  const chairGroup = new THREE.Group();
  chairGroup.position.set(deskCenterX - 0.35, 0, deskCenterZ + 1.88);
  chairGroup.rotation.y = 0.56;
  const chairMeshMat = new THREE.MeshStandardMaterial({ color: 0x454b58, bumpMap: fabricBump, bumpScale: 0.025, roughness: 0.88 });
  const chairFrameMat = new THREE.MeshPhysicalMaterial({ color: 0x262a33, metalness: 0.45, roughness: 0.35 });
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = rbox(0.06, 0.055, 0.6, 0.02, aluminumMat);
    spoke.position.set(Math.sin(a) * 0.28, 0.11, Math.cos(a) * 0.28);
    spoke.rotation.y = a;
    // 双片式万向轮 + 金属轮罩
    const casterGroup = new THREE.Group();
    casterGroup.position.set(Math.sin(a) * 0.55, 0.048, Math.cos(a) * 0.55);
    casterGroup.rotation.y = a;
    const hood = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.068, 14, 1, false, 0, Math.PI), blackAlumMat));
    hood.rotation.z = Math.PI / 2;
    [-0.022, 0.022].forEach((wx) => {
      const wheel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.018, 16), blackAlumMat));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.x = wx;
      casterGroup.add(wheel);
    });
    casterGroup.add(hood);
    chairGroup.add(spoke, casterGroup);
  }
  const piston = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.62, 16), blackAlumMat));
  piston.position.y = 0.43;
  // 坐垫下方倾仰机构底盘 + 升降调节拨杆
  const tiltBox = rbox(0.38, 0.12, 0.42, 0.03, chairFrameMat);
  tiltBox.position.set(0, 0.72, 0.02);
  const lever = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 8), blackAlumMat));
  lever.rotation.z = Math.PI / 2;
  lever.position.set(0.28, 0.72, -0.02);
  const leverPaddle = rbox(0.08, 0.016, 0.05, 0.006, blackAlumMat);
  leverPaddle.position.set(0.42, 0.72, -0.02);

  const seat = shadowed(new THREE.Mesh(createSculptedSoftGeometry(1.04, 0.12, 0.94, 0.06, 0.006), chairMeshMat));
  seat.position.y = 0.83;

  // 压铸铝 Y 型双翼靠背主脊 + 外框 + 独立腰托
  const backSpine = shadowed(new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.72, 0.06),
      new THREE.Vector3(0, 0.78, 0.48),
      new THREE.Vector3(0, 1.48, 0.56),
      new THREE.Vector3(0, 1.98, 0.56),
    ]), 24, 0.038, 12, false),
    aluminumMat
  ));
  [-1, 1].forEach((side) => {
    const wingCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.15, 0.52),
      new THREE.Vector3(side * 0.28, 1.32, 0.52),
      new THREE.Vector3(side * 0.44, 1.66, 0.48),
    ]);
    chairGroup.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(wingCurve, 14, 0.022, 10, false), aluminumMat)));
  });
  const backOuterFrame = rbox(0.96, 1.0, 0.06, 0.03, chairFrameMat);
  backOuterFrame.position.set(0, 1.42, 0.48);
  backOuterFrame.rotation.x = 0.12;
  const backrest = shadowed(new THREE.Mesh(createSculptedSoftGeometry(0.88, 0.92, 0.065, 0.04, 0.006), chairMeshMat));
  backrest.position.set(0, 1.42, 0.465);
  backrest.rotation.x = 0.12;
  // 独立弧形人体工学腰托（Lumbar Support）
  const lumbar = rbox(0.68, 0.18, 0.07, 0.03, chairFrameMat);
  lumbar.position.set(0, 1.14, 0.51);
  lumbar.rotation.x = 0.08;
  const headrest = rbox(0.54, 0.21, 0.085, 0.045, chairMeshMat);
  headrest.position.set(0, 2.04, 0.52);
  headrest.rotation.x = 0.18;
  [-0.55, 0.55].forEach((ax) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ax * 0.82, 0.78, 0.02),
      new THREE.Vector3(ax, 0.92, 0.06),
      new THREE.Vector3(ax, 1.16, 0.06),
    ]);
    chairGroup.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.026, 10, false), aluminumMat)));
    const armPad = rbox(0.11, 0.042, 0.5, 0.02, blackAlumMat);
    armPad.position.set(ax, 1.18, 0.06);
    chairGroup.add(armPad);
  });
  chairGroup.add(piston, tiltBox, lever, leverPaddle, seat, backSpine, backOuterFrame, backrest, lumbar, headrest);
  mark(chairGroup, 'spin-chair', '点一下转一圈 · 人体工学椅');

  // 胡桃木桌面增高架（Monitor Desk Shelf）+ 底部闭合 MacBook Pro + 收纳托盘
  const riserH = 0.22;
  const deskShelf = new THREE.Group();
  deskShelf.position.set(deskCenterX - 0.12, deskTopY, deskCenterZ - 0.42);
  const shelfBoard = rbox(2.58, 0.045, 0.78, 0.015, walnutMat);
  shelfBoard.position.y = riserH;
  [-1.06, 1.06].forEach((lx) => {
    const leg = rbox(0.06, riserH - 0.01, 0.68, 0.015, blackAlumMat);
    leg.position.set(lx, (riserH - 0.01) / 2, 0);
    deskShelf.add(leg);
  });
  // 增高架下方放置一台闭合的深空灰 MacBook Pro（点击可向前丝滑滑出并弹出 AI 工具箱）
  const macbook = new THREE.Group();
  macbook.position.set(-0.42, 0.032, 0.06);
  const mbBody = rbox(0.98, 0.048, 0.66, 0.018, blackAlumMat);
  const mbNotch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.014, 0.01), aluminumMat);
  mbNotch.position.set(0, 0.008, 0.332);
  const mbLedMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  const mbLed = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), mbLedMat);
  mbLed.position.set(0.32, 0.0, 0.333);
  // 扩大轻微点击热区方便轻松点中增高架下的笔电
  const mbHit = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 0.78), new THREE.MeshBasicMaterial({ visible: false }));
  mbHit.position.set(0, 0.04, 0.06);
  macbook.add(mbBody, mbNotch, mbLed, mbHit);
  macbook.userData = { target: 'toggle-macbook', label: '拉出 MacBook Pro · 查看 AI 工具箱', baseScale: 1 };
  pickables.push(macbook);
  // 增高架右侧下方胡桃木小收纳盘（内放一支银色钢笔与迷你笔记本）
  const tray = rbox(0.72, 0.04, 0.44, 0.015, oakMat);
  tray.position.set(0.52, 0.02, 0.08);
  const deskPen = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.46, 12), aluminumMat));
  deskPen.rotation.z = Math.PI / 2;
  deskPen.rotation.y = 0.18;
  deskPen.position.set(0.5, 0.055, 0.16);
  const miniPad = rbox(0.34, 0.028, 0.24, 0.008, linenMat);
  miniPad.position.set(0.46, 0.052, 0.0);
  miniPad.rotation.y = -0.08;
  deskShelf.add(shelfBoard, macbook, tray, deskPen, miniPad);
  world.add(deskShelf);

  // MagSafe 磁吸支架上的 iPhone 16 Pro（置于鼠标右前方，带灵动岛与微亮锁屏时间）
  const phoneStand = new THREE.Group();
  phoneStand.position.set(deskCenterX + 1.38, deskTopY, deskCenterZ + 0.18);
  phoneStand.rotation.y = -0.42;
  const pBase = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.026, 24), aluminumMat));
  pBase.position.y = 0.013;
  const pNeck = rbox(0.04, 0.28, 0.025, 0.008, aluminumMat);
  pNeck.position.set(0, 0.14, -0.05);
  pNeck.rotation.x = -0.25;
  const phoneBody = new THREE.Group();
  phoneBody.position.set(0, 0.24, 0.02);
  phoneBody.rotation.x = -0.35;
  const phoneChassis = rbox(0.22, 0.44, 0.024, 0.012, aluminumMat);
  const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.195, 0.415), darkGlassMat);
  phoneScreen.position.z = 0.013;
  const dynamicIsland = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.015), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  dynamicIsland.position.set(0, 0.175, 0.014);
  const phoneGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.03), new THREE.MeshBasicMaterial({ color: 0x93c5fd }));
  phoneGlow.position.set(0, 0.09, 0.014);
  phoneBody.add(phoneChassis, phoneScreen, dynamicIsland, phoneGlow);
  phoneStand.add(pBase, pNeck, phoneBody);
  world.add(phoneStand);

  // 透明玻璃水培小花瓶（立在增高架右角，折射环境微光）
  const deskVase = new THREE.Group();
  deskVase.position.set(deskCenterX + 0.94, deskTopY + riserH + 0.022, deskCenterZ - 0.42);
  const glassBottle = new THREE.Mesh(
    new THREE.LatheGeometry([
      new THREE.Vector2(0, 0), new THREE.Vector2(0.095, 0), new THREE.Vector2(0.11, 0.14),
      new THREE.Vector2(0.045, 0.28), new THREE.Vector2(0.052, 0.34),
    ], 24),
    liquidGlassMat
  );
  const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.48, 8), new THREE.MeshStandardMaterial({ color: 0x2f6b43, roughness: 0.7 }));
  twig.position.set(0.01, 0.26, 0);
  twig.rotation.z = -0.15;
  const tinyLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshStandardMaterial({ color: 0x4ca66b, roughness: 0.45 }));
  tinyLeaf.scale.set(0.6, 1.4, 0.2);
  tinyLeaf.position.set(0.06, 0.48, 0);
  tinyLeaf.rotation.z = -0.5;
  deskVase.add(glassBottle, twig, tinyLeaf);
  world.add(deskVase);

  // Studio Display 背后优雅垂落的黑色编织电源线
  const powerCable = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(deskCenterX - 0.12, deskTopY + riserH + 0.52, deskCenterZ - 0.56),
      new THREE.Vector3(deskCenterX - 0.12, deskTopY + 0.25, deskCenterZ - 0.72),
      new THREE.Vector3(deskCenterX - 0.12, deskTopY - 0.06, deskCenterZ - 1.12),
    ]), 16, 0.012, 8, false),
    blackAlumMat
  );
  world.add(powerCable);

  // ① Studio Display + 屏幕挂灯（稳稳架在胡桃木增高架顶面，点击 → 镜头推入电脑 OS）
  const monitor = new THREE.Group();
  monitor.position.set(deskCenterX - 0.12, deskTopY + riserH + 0.022, deskCenterZ - 0.42);
  const standBase = rbox(0.86, 0.036, 0.62, 0.015, aluminumMat);
  standBase.position.set(0, 0.018, -0.04);
  const standNeck = rbox(0.26, 0.72, 0.055, 0.015, aluminumMat);
  standNeck.position.set(0, 0.4, -0.14);
  standNeck.rotation.x = -0.1;
  // 支架理线圆孔细节
  const cableHole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.065, 20), blackAlumMat);
  cableHole.rotation.x = Math.PI / 2;
  cableHole.position.set(0, 0.24, -0.12);
  const bodyShell = rbox(2.42, 1.46, 0.08, 0.035, aluminumMat);
  bodyShell.position.set(0, 1.18, 0);
  const glassBezel = rbox(2.36, 1.4, 0.025, 0.02, darkGlassMat);
  glassBezel.position.set(0, 1.18, 0.04);
  // 顶部前置镜头微点
  const camDot = new THREE.Mesh(new THREE.CircleGeometry(0.016, 16), new THREE.MeshBasicMaterial({ color: 0x1e293b }));
  camDot.position.set(0, 1.845, 0.056);

  const screen = createStudioScreen();
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.24, 1.26),
    new THREE.MeshBasicMaterial({ map: screen.texture, toneMapped: false })
  );
  screenMesh.position.set(0, 1.18, 0.056);

  const lightBar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.32, 16), blackAlumMat));
  lightBar.rotation.z = Math.PI / 2;
  lightBar.position.set(0, 1.94, 0.12);
  const lightEmitter = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.028), new THREE.MeshBasicMaterial({ color: 0xfff3d1 }));
  lightEmitter.position.set(0, 1.91, 0.12);
  const lightClamp = rbox(0.18, 0.1, 0.2, 0.02, blackAlumMat);
  lightClamp.position.set(0, 1.93, 0.02);
  const monitorLampLight = new THREE.PointLight(0xffebd0, 2.5, 4.8);
  monitorLampLight.position.set(0, 1.76, 0.38);

  monitor.add(standBase, standNeck, cableHole, bodyShell, glassBezel, camDot, screenMesh, lightBar, lightEmitter, lightClamp, monitorLampLight);
  mark(monitor, 'computer', '点击进入电脑桌面');

  // 精细客制化机械键盘（阳极铝底壳 + 奶油白字母区 + 深灰修饰键 + 橙色 ESC/Enter 点缀 + 长空格键）
  const kbChassis = rbox(1.58, 0.052, 0.56, 0.02, aluminumMat);
  kbChassis.position.set(deskCenterX - 0.22, deskTopY + 0.044, deskCenterZ + 0.34);
  kbChassis.rotation.x = 0.06;
  world.add(kbChassis);
  const kbAccentMat = new THREE.MeshStandardMaterial({ color: 0xe67e51, roughness: 0.45 });
  const kbModMat = new THREE.MeshStandardMaterial({ color: 0x4c5261, roughness: 0.5 });
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 14; c += 1) {
      // 最底行中间留出长空格键
      if (r === 3 && c >= 4 && c <= 9) continue;
      const isEsc = r === 0 && c === 0;
      const isEnter = r === 2 && c === 13;
      const isMod = c === 0 || c === 13 || r === 3;
      const kMat = isEsc || isEnter ? kbAccentMat : isMod ? kbModMat : ceramicMat;
      const key = rbox(0.09, 0.024, 0.084, 0.008, kMat, 2);
      key.position.set(deskCenterX - 0.9 + c * 0.105, deskTopY + 0.076 + (3 - r) * 0.007, deskCenterZ + 0.18 + r * 0.105);
      key.rotation.x = 0.06;
      world.add(key);
    }
  }
  const spaceBar = rbox(0.61, 0.024, 0.084, 0.008, ceramicMat, 2);
  spaceBar.position.set(deskCenterX - 0.22, deskTopY + 0.076, deskCenterZ + 0.18 + 3 * 0.105);
  spaceBar.rotation.x = 0.06;
  world.add(spaceBar);

  const mouseMesh = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.135, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), ceramicMat));
  mouseMesh.scale.set(0.82, 0.45, 1.48);
  mouseMesh.position.set(deskCenterX + 0.88, deskTopY + 0.03, deskCenterZ + 0.36);
  world.add(mouseMesh);

  // ② 磁悬浮液态玻璃 AI 伴侣（点击 → 直达关于我）
  const companion = new THREE.Group();
  companion.position.set(deskCenterX + 1.92, deskTopY, deskCenterZ + 0.45);
  companion.rotation.y = -0.35;
  companion.scale.setScalar(0.76);
  const padBase = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.09, 32), aluminumMat));
  padBase.position.y = 0.045;
  const padGlow = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.018, 12, 40), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  padGlow.rotation.x = Math.PI / 2;
  padGlow.position.y = 0.095;
  companion.add(padBase, padGlow);

  const floatBody = new THREE.Group();
  floatBody.position.y = 0.76;
  companion.add(floatBody);
  const torso = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.4, 28, 20), ceramicMat));
  torso.scale.set(1, 0.92, 0.88);
  torso.position.y = -0.22;
  floatBody.add(torso);

  const head = new THREE.Group();
  head.position.y = 0.32;
  floatBody.add(head);
  const helmet = shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.6, 0.66, 5, 0.26), ceramicMat));
  const oledFace = rbox(0.66, 0.36, 0.08, 0.14, darkGlassMat);
  oledFace.position.set(0, 0, 0.3);
  const visorGlass = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.44, 0.12, 4, 0.16), liquidGlassMat);
  visorGlass.position.set(0, 0, 0.33);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
  const eyes = [-0.15, 0.15].map((x) => {
    const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.08, 6, 12), eyeMat);
    e.position.set(x, 0.02, 0.355);
    return e;
  });
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.02, 14, 40), new THREE.MeshBasicMaterial({ color: 0x818cf8 }));
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = 0.42;
  head.add(helmet, oledFace, visorGlass, ...eyes, haloRing);

  const handL = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.15, 6, 10), ceramicMat));
  handL.position.set(-0.54, -0.14, 0.05);
  handL.rotation.z = 0.28;
  const handRPivot = new THREE.Group();
  handRPivot.position.set(0.54, -0.05, 0.05);
  const handR = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.15, 6, 10), ceramicMat));
  handR.position.set(0, -0.1, 0);
  handRPivot.add(handR);
  floatBody.add(handL, handRPivot);
  mark(companion, 'about', '自我介绍 · AI 伴侣');

  // ③ 磁吸支架 iPad Pro（点击 → 直达手记）
  const ipadGroup = new THREE.Group();
  ipadGroup.position.set(deskCenterX - 1.98, deskTopY, deskCenterZ - 0.12);
  ipadGroup.rotation.y = 0.45;
  ipadGroup.scale.setScalar(0.8);
  const ipadFoot = rbox(0.58, 0.032, 0.52, 0.015, aluminumMat);
  ipadFoot.position.set(0, 0.016, -0.04);
  const ipadArm = rbox(0.16, 0.5, 0.04, 0.015, aluminumMat);
  ipadArm.position.set(0, 0.26, -0.16);
  ipadArm.rotation.x = -0.35;
  const ipadBody = new THREE.Group();
  ipadBody.position.set(0, 0.52, -0.02);
  ipadBody.rotation.x = -0.45;
  const ipadShell = rbox(1.22, 0.9, 0.04, 0.02, blackAlumMat);
  const ipadScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.82), new THREE.MeshBasicMaterial({ map: createIpadNotesTexture(), toneMapped: false }));
  ipadScreen.position.z = 0.023;
  ipadBody.add(ipadShell, ipadScreen);
  ipadGroup.add(ipadFoot, ipadArm, ipadBody);
  mark(ipadGroup, 'notes', 'AI 产品手记 · iPad Notes');

  // ④ 拉花手冲陶瓷杯（点击 → 直达联系我）
  const coffeeGroup = new THREE.Group();
  coffeeGroup.position.set(deskCenterX - 1.78, deskTopY, deskCenterZ + 0.62);
  coffeeGroup.scale.setScalar(0.82);
  const coaster = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.04, 32), walnutMat));
  coaster.position.y = 0.02;
  const cupMesh = shadowed(new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0, 0.04), new THREE.Vector2(0.21, 0.04), new THREE.Vector2(0.26, 0.13),
    new THREE.Vector2(0.29, 0.4), new THREE.Vector2(0.31, 0.52), new THREE.Vector2(0.28, 0.53),
    new THREE.Vector2(0.25, 0.48), new THREE.Vector2(0.22, 0.11), new THREE.Vector2(0, 0.11),
  ], 36), ceramicMat));
  const handleMesh = shadowed(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.27, 0.43, 0), new THREE.Vector3(0.42, 0.39, 0), new THREE.Vector3(0.43, 0.22, 0), new THREE.Vector3(0.24, 0.15, 0),
  ]), 20, 0.03, 10, false), ceramicMat));
  const latteSurface = new THREE.Mesh(new THREE.CircleGeometry(0.265, 32), new THREE.MeshStandardMaterial({ map: createLatteArtTexture(), roughness: 0.22 }));
  latteSurface.rotation.x = -Math.PI / 2;
  latteSurface.position.y = 0.47;
  const glowTex = createRadialGlowTexture();
  const steam = [0, 1, 2].map((i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff7ed, transparent: true, opacity: 0.42, depthWrite: false }));
    s.userData.phase = i / 3;
    coffeeGroup.add(s);
    return s;
  });
  coffeeGroup.add(coaster, cupMesh, handleMesh, latteSurface);
  // 搭在木杯垫旁的小黄铜咖啡搅拌勺
  const spoonHandle = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.46, 8), brassMat));
  spoonHandle.rotation.z = Math.PI / 2;
  spoonHandle.rotation.y = 0.55;
  spoonHandle.position.set(-0.22, 0.055, 0.34);
  const spoonBowl = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), brassMat));
  spoonBowl.scale.set(1.3, 0.35, 0.85);
  spoonBowl.position.set(-0.02, 0.052, 0.21);
  coffeeGroup.add(spoonHandle, spoonBowl);
  const hasContactInfo = Boolean(PROFILE.contact?.emails?.length || PROFILE.contact?.wechat || PROFILE.contact?.socials?.length);
  mark(coffeeGroup, 'contact', hasContactInfo ? '联系我 · 喝杯咖啡' : '热拿铁 · 休息一下');

  // ⑤ AirPods Max 耳机架（点击 → 直达能力矩阵）
  const capStation = new THREE.Group();
  capStation.position.set(deskCenterX + 1.88, deskTopY, deskCenterZ - 0.48);
  capStation.rotation.y = -0.35;
  capStation.scale.setScalar(0.84);
  const hpBase = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.035, 28), aluminumMat));
  hpBase.position.y = 0.018;
  const hpPole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.02, 14), aluminumMat));
  hpPole.position.y = 0.52;
  const hpRest = rbox(0.22, 0.04, 0.12, 0.015, blackAlumMat);
  hpRest.position.y = 1.04;
  const headphones = new THREE.Group();
  headphones.position.set(0, 0.64, 0);
  headphones.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.32, -0.04, 0), new THREE.Vector3(-0.3, 0.34, 0), new THREE.Vector3(0, 0.44, 0),
    new THREE.Vector3(0.3, 0.34, 0), new THREE.Vector3(0.32, -0.04, 0),
  ]), 28, 0.034, 12, false), aluminumMat)));
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x3b4150, bumpMap: fabricBump, bumpScale: 0.015, roughness: 0.88 });
  [-1, 1].forEach((side) => {
    const cup = new THREE.Group();
    cup.position.set(side * 0.32, -0.14, 0);
    cup.rotation.z = side * 0.12;
    const shell = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.11, 24), aluminumMat));
    shell.rotation.z = Math.PI / 2;
    shell.scale.set(1, 1, 1.2);
    const pad = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.05, 14, 24), cushionMat));
    pad.rotation.y = Math.PI / 2;
    pad.position.x = -side * 0.055;
    cup.add(shell, pad);
    headphones.add(cup);
  });
  capStation.add(hpBase, hpPole, hpRest, headphones);
  mark(capStation, 'capabilities', '能力矩阵 · AirPods Max');

  // =========================================================================
  // 5. 四层原木书架 + 落地雕塑大盆栽（点击 → 履历）+ 柔光微尘
  // =========================================================================
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(4.32, 0, -4.18);
  [-0.68, 0.68].forEach((sx) => {
    const sidePanel = rbox(0.08, 3.6, 1.05, 0.02, walnutMat);
    sidePanel.position.set(sx, 1.82, 0);
    shelfGroup.add(sidePanel);
  });
  [0.22, 1.15, 2.08, 3.0, 3.58].forEach((sy) => {
    const board = rbox(1.38, 0.07, 1.02, 0.02, walnutMat);
    board.position.set(0, sy, 0);
    shelfGroup.add(board);
  });
  const bookColors = [0xc96b47, 0x4f7091, 0x5c8d69, 0xd9a852, 0x7c5e8c, 0xb85e70];
  [0.26, 1.19, 2.12].forEach((baseY, rowIdx) => {
    for (let b = 0; b < 5; b += 1) {
      const bh = 0.42 + ((b + rowIdx) % 3) * 0.09;
      const book = rbox(0.14, bh, 0.56, 0.02, new THREE.MeshStandardMaterial({ color: bookColors[(b + rowIdx * 2) % bookColors.length], roughness: 0.65 }));
      book.position.set(-0.44 + b * 0.16, baseY + bh / 2, 0.05);
      shelfGroup.add(book);
    }
  });
  // 书架顶层：暖陶土花瓶 + 横叠艺术画册 + 黄铜球形雕塑
  const shelfVase = shadowed(new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(0.13, 0), new THREE.Vector2(0.2, 0.18), new THREE.Vector2(0.1, 0.44), new THREE.Vector2(0.13, 0.52),
  ], 24), new THREE.MeshStandardMaterial({ color: 0xd98a6c, roughness: 0.6 })));
  shelfVase.position.set(0.28, 3.04, 0.06);
  const flatBook1 = rbox(0.46, 0.065, 0.38, 0.012, linenMat);
  flatBook1.position.set(-0.26, 3.07, 0.08);
  flatBook1.rotation.y = 0.1;
  const flatBook2 = rbox(0.42, 0.055, 0.34, 0.012, new THREE.MeshStandardMaterial({ color: 0x4f7091, roughness: 0.6 }));
  flatBook2.position.set(-0.26, 3.13, 0.08);
  flatBook2.rotation.y = -0.06;
  const brassOrb = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), brassMat));
  brassOrb.position.set(-0.26, 3.27, 0.08);
  shelfGroup.add(shelfVase, flatBook1, flatBook2, brassOrb);
  world.add(shelfGroup);

  // HomePod 迷你音箱（移至桌面左后方显眼易点位置，点击开启/关闭治愈 Lo-fi 氛围音与飘浮音符）
  const homePod = new THREE.Group();
  homePod.position.set(deskCenterX - 1.56, deskTopY, deskCenterZ - 0.62);
  const podSphere = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.23, 28, 22), feltMat));
  podSphere.scale.set(1, 0.86, 1);
  podSphere.position.y = 0.19;
  const podCap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.145, 0.02, 24), darkGlassMat);
  podCap.position.y = 0.38;
  const podRingMat = new THREE.MeshBasicMaterial({ color: 0xffa857 });
  const podRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 10, 28), podRingMat);
  podRing.rotation.x = Math.PI / 2;
  podRing.position.y = 0.395;
  const noteTex = createNoteSpriteTexture();
  const noteSprites = [0, 1, 2].map((i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex, color: 0xffd79a, transparent: true, opacity: 0, depthWrite: false }));
    sp.userData.phase = i / 3;
    sp.scale.setScalar(0.2);
    homePod.add(sp);
    return sp;
  });
  homePod.add(podSphere, podCap, podRing);
  mark(homePod, 'toggle-music', 'HomePod · 点击播放治愈 Lo-fi 氛围音');

  // ⑥ 落地大琴叶榕（置于书架与衣柜之间，不遮挡镜头）
  const plantGroup = new THREE.Group();
  plantGroup.position.set(4.02, 0, -2.35);
  plantGroup.scale.setScalar(0.76);
  const potMesh = shadowed(new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(0.42, 0), new THREE.Vector2(0.58, 0.34),
    new THREE.Vector2(0.60, 0.82), new THREE.Vector2(0.52, 1.05), new THREE.Vector2(0.46, 1.05),
    new THREE.Vector2(0.48, 0.82), new THREE.Vector2(0, 0.82),
  ], 32), new THREE.MeshPhysicalMaterial({ color: 0xcf7c5c, roughness: 0.62, clearcoat: 0.15 })));
  const soilMesh = new THREE.Mesh(new THREE.CircleGeometry(0.47, 24), new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.95 }));
  soilMesh.rotation.x = -Math.PI / 2;
  soilMesh.position.y = 0.88;
  plantGroup.add(potMesh, soilMesh);

  const leafGeo = createLeafGeometry();
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x357d50, roughness: 0.38, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: 0x469663, roughness: 0.34, side: THREE.DoubleSide }),
  ];
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2b5f3c, roughness: 0.7 });
  const leaves = [];
  [
    { angle: 0.1, h: 1.15, spread: 0.48, scale: 1.35, tilt: 0.52 },
    { angle: 1.05, h: 1.45, spread: 0.42, scale: 1.45, tilt: 0.4 },
    { angle: 2.0, h: 1.05, spread: 0.52, scale: 1.25, tilt: 0.6 },
    { angle: 2.95, h: 1.55, spread: 0.36, scale: 1.5, tilt: 0.35 },
    { angle: 3.9, h: 1.2, spread: 0.5, scale: 1.3, tilt: 0.55 },
    { angle: 4.85, h: 1.38, spread: 0.44, scale: 1.38, tilt: 0.45 },
    { angle: 5.7, h: 1.68, spread: 0.24, scale: 1.18, tilt: 0.26 },
  ].forEach((cfg, idx) => {
    const bx = Math.cos(cfg.angle) * cfg.spread;
    const bz = Math.sin(cfg.angle) * cfg.spread;
    plantGroup.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.84, 0),
      new THREE.Vector3(bx * 0.45, 0.84 + cfg.h * 0.55, bz * 0.45),
      new THREE.Vector3(bx, 0.84 + cfg.h, bz),
    ]), 12, 0.025, 8, false), stemMat)));
    const leafPivot = new THREE.Group();
    leafPivot.position.set(bx, 0.84 + cfg.h, bz);
    leafPivot.rotation.y = -cfg.angle + Math.PI / 2;
    const leaf = shadowed(new THREE.Mesh(leafGeo, leafMats[idx % 2]));
    leaf.rotation.x = cfg.tilt;
    leaf.scale.setScalar(cfg.scale);
    leafPivot.add(leaf);
    plantGroup.add(leafPivot);
    leaves.push({ pivot: leafPivot, phase: idx * 0.85 });
  });
  mark(plantGroup, 'experience', '成长履历 · 落地琴叶榕');

  const dustCount = 68;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    dustPos[i * 3] = (Math.random() - 0.5) * 8.4;
    dustPos[i * 3 + 1] = 0.6 + Math.random() * 3.8;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 8.4;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xffd49e,
    size: 0.042,
    map: glowTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  world.add(dustPoints);

  // =========================================================================
  // 氛围切换（清晨 / 正午 / 落日 / 深夜）+ 卧室主灯定时自动开关 & 人为覆盖
  // =========================================================================
  const roomSfx = createRoomSfxEngine();
  // 首次点击页面任意位置时自动解锁 Web Audio 并柔和淡入窗外极轻微风
  window.addEventListener('pointerdown', () => roomSfx.unlock(), { once: true, passive: true });

  let currentMood = inferMoodByTime();
  let mainLightOn = shouldMainLightBeOnByTime();
  let mainLightManual = false; // 一旦人为拨动开关，则不再被自动时间规则覆盖
  let nightstandOn = mainLightOn;
  let floorLampOn = mainLightOn;

  // 窗帘开合与布料飘动物理状态（0 = 完全拉开收拢在两侧，1 = 完全拉上合拢在中央）
  let isCurtainClosed = false;
  let curtainProgress = 0;
  let curtainVel = 0;
  let curtainSway = 0;
  let curtainSwayVel = 0;

  function applyCurtainLightFactor() {
    const p = MOOD_PRESETS[currentMood] || MOOD_PRESETS.sunset;
    const transmit = 1 - curtainProgress * 0.56;
    keySun.intensity = p.sunIntensity * transmit;
    sunbeamMat.uniforms.uOpacity.value = p.sunbeamOpacity * Math.max(0.14, 1 - curtainProgress * 0.86);
  }

  function applyRoomLights() {
    const p = MOOD_PRESETS[currentMood] || MOOD_PRESETS.sunset;

    // 卧室主灯（野口勇吊灯 + 回字形灯槽 + 桌面挂灯/灯带）
    ceilingLight.intensity = mainLightOn ? p.ceilingIntensity : 0;
    ceilingLight.color.setHex(p.ceilingColor);
    pendantMat.emissiveIntensity = mainLightOn ? Math.max(p.lampEmissive * 0.9, 0.85) : 0.04;
    coveMat.color.setHex(mainLightOn ? p.ceilingColor : 0x3b3530);
    swRocker.rotation.x = mainLightOn ? -0.18 : 0.18;
    swLedMat.color.setHex(mainLightOn ? 0x34d399 : 0xf59e0b);

    // 桌后氛围灯与挂灯随主灯或夜间电脑点亮
    deskBackLight.color.setHex(p.ledColor);
    deskBackLight.intensity = mainLightOn ? p.ledIntensity : (currentMood === 'night' ? p.ledIntensity * 0.32 : 0.25);
    ledStripMat.color.setHex(mainLightOn ? p.ledColor : 0x3a3645);
    monitorLampLight.intensity = mainLightOn ? p.lampIntensity * 0.6 : 0.2;

    // 床头蘑菇台灯（独立可开关）
    nightstandLight.intensity = nightstandOn ? Math.max(p.lampIntensity, 3.2) : 0;
    mushroomLampMat.emissiveIntensity = nightstandOn ? Math.max(p.lampEmissive, 0.95) : 0.05;

    // 角落落地灯（独立可开关）
    floorLampLight.intensity = floorLampOn ? Math.max(p.lampIntensity * 0.9, 3.0) : 0;
    flShadeMat.emissiveIntensity = floorLampOn ? Math.max(p.lampEmissive * 0.85, 0.85) : 0.05;
    flBulb.visible = floorLampOn;

    // 软包床头隐藏洗墙灯带（主灯或床头灯亮时柔和点亮）
    headLedMat.color.setHex(mainLightOn || nightstandOn ? 0xffd296 : 0x3b332c);
  }

  function resetToNow() {
    const nowMood = inferMoodByTime();
    const autoLight = shouldMainLightBeOnByTime();
    mainLightManual = false;
    mainLightOn = autoLight;
    floorLampOn = autoLight;
    nightstandOn = autoLight;
    setMood(nowMood, { notify: false });
    onLightChange?.({ on: mainLightOn, manual: false });
    return { mood: nowMood, lightOn: mainLightOn };
  }

  function setMainLight(on, isManual = true) {
    mainLightOn = Boolean(on);
    if (isManual) {
      mainLightManual = true;
      // 手动开/关卧室主灯时同步联动落地灯与蘑菇灯，体验最直观
      floorLampOn = mainLightOn;
      nightstandOn = mainLightOn;
      roomSfx.play('switch', { on: mainLightOn });
    }
    applyRoomLights();
    onLightChange?.({ on: mainLightOn, manual: mainLightManual });
  }

  function setMood(mood, { notify = true } = {}) {
    if (!MOOD_PRESETS[mood]) return;
    currentMood = mood;
    const p = MOOD_PRESETS[mood];
    keySun.color.setHex(p.sunColor);
    keySun.intensity = p.sunIntensity;
    keySun.position.set(...p.sunPos);
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;
    scene.environmentIntensity = p.envIntensity;
    renderer.toneMappingExposure = p.exposure;
    bloomPass.strength = p.bloomStrength;

    sunbeamMat.uniforms.uColor.value.setHex(p.sunbeamColor);
    sunbeamMat.uniforms.uOpacity.value = p.sunbeamOpacity;

    skyDome.setMood(mood);
    if (mood === 'morning' || mood === 'noon') {
      scene.fog.color.setHex(mood === 'noon' ? 0xcfe8ff : 0xb8d8f2);
      scene.fog.density = 0.01;
      buildingMat.emissiveIntensity = 0.04;
      farBuildingMat.emissiveIntensity = 0.02;
    } else if (mood === 'night') {
      scene.fog.color.setHex(0x1d2348);
      scene.fog.density = 0.015;
      buildingMat.emissiveIntensity = 1.65;
      farBuildingMat.emissiveIntensity = 1.25;
    } else {
      scene.fog.color.setHex(0xd88878);
      scene.fog.density = 0.014;
      buildingMat.emissiveIntensity = 0.72;
      farBuildingMat.emissiveIntensity = 0.5;
    }

    applyRoomLights();
    applyCurtainLightFactor();
    roomSfx.setAmbient(curtainProgress, mood);
    screen.draw(clock.elapsedTime, hovered === monitor, mood);
    if (notify) {
      roomSfx.play('mood', { mood });
      onMoodChange?.(mood);
    }
  }

  // 每分钟检查一次真实时间：若用户未人为干涉开关，则严格按 7-8 点 & 17-23 点自动开关主灯
  setInterval(() => {
    if (!mainLightManual) {
      const autoOn = shouldMainLightBeOnByTime();
      if (autoOn !== mainLightOn) {
        mainLightOn = autoOn;
        floorLampOn = autoOn;
        nightstandOn = autoOn;
        applyRoomLights();
        onLightChange?.({ on: mainLightOn, manual: false });
      }
    }
  }, 60000);

  // =========================================================================
  // 射线交互与相机推拉动画
  // =========================================================================
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointer = new THREE.Vector2();
  let hovered = null;
  let downAt = null;

  function pick(ev) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, true)[0];
    if (!hit) return null;
    let o = hit.object;
    while (o && !pickables.includes(o)) o = o.parent;
    return o;
  }

  canvas.addEventListener('pointermove', (ev) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    const g = pick(ev);
    if (g !== hovered) {
      hovered = g;
      canvas.style.cursor = g ? 'pointer' : 'grab';
    }
    onHover?.(g ? g.userData.label : null, ev.clientX, ev.clientY);
  });
  canvas.addEventListener('pointerleave', () => { hovered = null; onHover?.(null); });
  canvas.addEventListener('pointerdown', (ev) => { downAt = { x: ev.clientX, y: ev.clientY }; });
  // =========================================================================
  // 4 大家具物理彩蛋状态管理
  // =========================================================================
  let chairSpinVel = 0;
  let chairQuoteIdx = 0;
  const chairQuotes = [
    '💺 每天在这把椅子上打磨 200 版 Prompt',
    '💺 旋转 360°，产品灵感 +10%',
    '💺 只要转得够快，临时需求就追不上我',
  ];

  let pullBounce = 0;

  const lofiAudio = createLofiAudioEngine();
  let isMusicPlaying = false;

  let isMacbookOpen = false;
  function setMacbookOpen(open) {
    isMacbookOpen = Boolean(open);
  }

  let isWardrobeOpen = false;
  let wardrobeQuoteIdx = 0;
  const wardrobeQuotes = [
    '👔 今日 OOTD：深灰极简卫衣 + 降噪耳机，进入深度思考模式',
    '👔 衣柜打开：白衬衫留给产品评审会，针织衫留给写文档',
    '👔 AI PM 的衣橱法则：配色克制，把算力留给产品决策',
  ];

  let isRoomDoorOpen = false;
  let doorHandlePress = 0;
  let isMirrorLit = false;
  let bedBounce = 0;
  let bedQuoteIdx = 0;
  const bedQuotes = [
    '🛏️ 拍松了羽绒枕，工作累了记得躺平充会儿电',
    '🛏️ 整理好棉被啦，今晚争取 12 点前睡！',
    '🛏️ 蓬松软枕 + 亚麻床品，AI 产品经理的灵感温床',
  ];

  canvas.addEventListener('pointerup', (ev) => {
    if (!downAt || Math.hypot(ev.clientX - downAt.x, ev.clientY - downAt.y) > 8) return;
    const g = pick(ev);
    if (!g) return;
    const tgt = g.userData.target;
    if (tgt === 'toggle-main-light') {
      setMainLight(!mainLightOn, true);
      onEasterEgg?.({
        type: 'main-light',
        message: mainLightOn ? '💡 已手动打开卧室主灯（已覆盖定时策略）' : '🌑 已手动关闭卧室主灯（已覆盖定时策略）',
      });
      return;
    }
    if (tgt === 'toggle-nightstand') {
      nightstandOn = !nightstandOn;
      applyRoomLights();
      roomSfx.play('switch', { on: nightstandOn });
      onEasterEgg?.({
        type: 'nightstand',
        message: nightstandOn ? '🛋️ 已点亮床头蘑菇小夜灯' : '🛋️ 已关闭床头蘑菇小夜灯',
      });
      return;
    }
    if (tgt === 'spin-chair') {
      chairSpinVel = Math.min(chairSpinVel + 10.5, 22);
      roomSfx.play('chair');
      const quote = chairQuotes[chairQuoteIdx % chairQuotes.length];
      chairQuoteIdx += 1;
      onEasterEgg?.({ type: 'chair', message: quote });
      return;
    }
    if (tgt === 'toggle-lamp') {
      floorLampOn = !floorLampOn;
      pullBounce = 1.0;
      applyRoomLights();
      roomSfx.play('switch', { on: floorLampOn });
      onEasterEgg?.({ type: 'lamp', on: floorLampOn, message: floorLampOn ? '💡 已点亮角落落地灯' : '💡 已拉线关闭角落落地灯' });
      return;
    }
    if (tgt === 'toggle-music' || tgt === 'open-music-player') {
      if (tgt === 'toggle-music' && !isMusicPlaying) {
        isMusicPlaying = lofiAudio.toggle();
      }
      onEasterEgg?.({
        type: 'music-player',
        state: lofiAudio.getState(),
      });
      return;
    }
    if (tgt === 'toggle-macbook') {
      isMacbookOpen = !isMacbookOpen;
      roomSfx.play('macbook', { open: isMacbookOpen });
      onEasterEgg?.({ type: 'macbook', open: isMacbookOpen });
      return;
    }
    if (tgt === 'toggle-wardrobe') {
      isWardrobeOpen = !isWardrobeOpen;
      roomSfx.play('wardrobe', { open: isWardrobeOpen });
      const q = wardrobeQuotes[wardrobeQuoteIdx % wardrobeQuotes.length];
      if (isWardrobeOpen) wardrobeQuoteIdx += 1;
      onEasterEgg?.({ type: 'wardrobe', message: isWardrobeOpen ? q : '🚪 已合上极简衣柜' });
      return;
    }
    if (tgt === 'toggle-door') {
      isRoomDoorOpen = !isRoomDoorOpen;
      doorHandlePress = 1.0;
      roomSfx.play('door', { open: isRoomDoorOpen });
      onEasterEgg?.({
        type: 'door',
        message: isRoomDoorOpen ? '🚪 压下门把手推开卧室门，走廊暖光透进来啦' : '🚪 已轻轻关上卧室门，保持专注',
      });
      return;
    }
    if (tgt === 'toggle-mirror') {
      isMirrorLit = !isMirrorLit;
      roomSfx.play('mirror', { on: isMirrorLit });
      onEasterEgg?.({
        type: 'mirror',
        message: isMirrorLit ? '✨ 镜面座右铭已点亮：Stay Curious · Ship AI That Matters.' : '✨ 已熄灭镜面座右铭',
      });
      return;
    }
    if (tgt === 'toggle-curtains') {
      isCurtainClosed = !isCurtainClosed;
      roomSfx.play('curtain', { closed: isCurtainClosed });
      // 给一个轻微的初始拉动冲击，让布料下摆立刻带出飘动惯性
      curtainSwayVel += isCurtainClosed ? 3.2 : -3.2;
      onEasterEgg?.({
        type: 'curtains',
        closed: isCurtainClosed,
        message: isCurtainClosed ? '🪟 已拉上亚麻窗帘，光线与窗外风声都变得更柔和啦' : '🪟 已拉开亚麻窗帘，让阳光和微风洒进房间',
      });
      return;
    }
    if (tgt === 'pat-bed') {
      bedBounce = 1.0;
      roomSfx.play('bed');
      const q = bedQuotes[bedQuoteIdx % bedQuotes.length];
      bedQuoteIdx += 1;
      onEasterEgg?.({ type: 'bed', message: q });
      return;
    }
    onPick?.(tgt);
  });
  canvas.style.cursor = 'grab';

  const screenWorldPos = new THREE.Vector3(deskCenterX - 0.12, deskTopY + riserH + 1.2, deskCenterZ - 0.36);
  const screenCamPos = new THREE.Vector3(screenWorldPos.x, screenWorldPos.y, screenWorldPos.z + 2.05);
  const screenTarget = screenWorldPos.clone();

  let camAnim = null;
  let isZoomedIn = false;
  let baseFov = 52;
  let targetFov = 52;
  let hasUserZoomed = false;

  function syncDefaultCameraByAspect(aspect) {
    if (aspect < 0.85) {
      // 手机竖屏：默认微转向书桌中心，一打开即完整呈现 Studio Display 工作台与温馨卧室
      defaultTarget.set(0.92, 1.74, -0.55);
      defaultCamPos.set(1.55, 2.02, 2.15);
    } else {
      defaultTarget.set(0.25, 1.78, 0.15);
      defaultCamPos.set(1.85, 2.02, 1.95);
    }
  }

  function applyViewportCamera(w, h, useOffset = !isZoomedIn) {
    camera.aspect = w / h;
    const prevBase = baseFov;
    baseFov = camera.aspect < 0.72 ? 64 : camera.aspect < 1.0 ? 58 : camera.aspect < 1.3 ? 54 : 52;
    if (!hasUserZoomed || prevBase !== baseFov) {
      targetFov = baseFov;
    }
    if (useOffset) {
      targetFov = THREE.MathUtils.clamp(targetFov, 26, 66);
      camera.fov = targetFov;
    } else {
      camera.fov = 36;
    }
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  // 鼠标滚轮光学 FOV 平滑缩放（拉近看微距细节 / 拉远看广角全景，永不穿墙）
  canvas.addEventListener(
    'wheel',
    (ev) => {
      if (isZoomedIn || camAnim) return;
      ev.preventDefault();
      hasUserZoomed = true;
      targetFov = THREE.MathUtils.clamp(targetFov + Math.sign(ev.deltaY) * 3.2, 26, 66);
    },
    { passive: false }
  );

  let didInitAspectCam = false;
  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
    syncDefaultCameraByAspect(w / h);
    if (!didInitAspectCam && !isZoomedIn && !camAnim) {
      didInitAspectCam = true;
      camera.position.copy(defaultCamPos);
      controls.target.copy(defaultTarget);
      controls.update();
    }
    applyViewportCamera(w, h);
  }
  new ResizeObserver(resize).observe(container);
  resize();

  let visible = true;
  let paused = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(container);

  function startCamTween(toPos, toTarget, duration, onComplete) {
    camAnim = {
      fromPos: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toPos: toPos.clone(),
      toTarget: toTarget.clone(),
      start: performance.now(),
      duration,
      onComplete,
    };
  }

  function zoomToMonitor(onArrive) {
    paused = false;
    isZoomedIn = true;
    controls.enabled = false;
    applyViewportCamera(container.clientWidth, container.clientHeight, false);
    startCamTween(screenCamPos, screenTarget, 540, onArrive);
  }

  function zoomOut(onDone) {
    paused = false;
    isZoomedIn = false;
    controls.enabled = false;
    applyViewportCamera(container.clientWidth, container.clientHeight, true);
    startCamTween(defaultCamPos, defaultTarget, 540, () => {
      controls.enabled = true;
      onDone?.();
    });
  }

  const clock = new THREE.Clock();
  const targetScaleVec = new THREE.Vector3();
  let screenAcc = 0;

  function frame() {
    requestAnimationFrame(frame);
    if (!visible || paused || document.hidden) {
      clock.getDelta();
      return;
    }
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    if (camAnim) {
      const p = Math.min(1, (performance.now() - camAnim.start) / camAnim.duration);
      const ease = 1 - (1 - p) ** 3;
      camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, ease);
      controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, ease);
      camera.lookAt(controls.target);
      if (p >= 1) {
        const done = camAnim.onComplete;
        camAnim = null;
        done?.();
      }
    } else {
      controls.update();
      // 平滑光学 FOV 变焦插值
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 10);
        camera.updateProjectionMatrix();
      }
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -4.35, 4.35);
      camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.15, 4.35);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -4.25, 4.35);
    }

    screenAcc += dt;
    if (screenAcc > 0.14) {
      screen.draw(t, hovered === monitor, currentMood);
      screenAcc = 0;
    }

    floatBody.position.y = 0.76 + Math.sin(t * 2.2) * 0.045;
    head.rotation.y += (pointer.x * 0.4 - head.rotation.y) * 0.08;
    head.rotation.x += (-pointer.y * 0.2 - head.rotation.x) * 0.08;
    haloRing.rotation.z += dt * (hovered === companion ? 3.2 : 0.85);
    const blink = Math.sin(t * 1.4) > 0.985 || Math.sin(t * 0.75 + 1.2) > 0.994 ? 0.12 : 1;
    eyes.forEach((e) => { e.scale.y += (blink - e.scale.y) * 0.5; });
    const targetWave = hovered === companion ? -2.2 + Math.sin(t * 11) * 0.35 : -0.22;
    handRPivot.rotation.z += (targetWave - handRPivot.rotation.z) * 0.2;

    // ① 人体工学椅物理阻尼自转
    if (chairSpinVel > 0.02) {
      chairGroup.rotation.y += chairSpinVel * dt;
      chairSpinVel *= Math.exp(-dt * 2.5);
    }

    // ② 落地灯黄铜拉线弹性回弹
    if (pullBounce > 0.01) {
      pullBounce *= Math.exp(-dt * 8.0);
      pullCordGroup.position.y = -Math.sin(pullBounce * Math.PI) * 0.12;
    } else {
      pullCordGroup.position.y = 0;
    }

    // ③ MacBook Pro 丝滑滑出 / 缩回增高架下方
    const targetMbZ = isMacbookOpen ? 0.52 : 0.06;
    macbook.position.z += (targetMbZ - macbook.position.z) * Math.min(1, dt * 8);
    mbLedMat.color.setHex(isMacbookOpen ? 0x38bdf8 : 0x34d399);

    // ④ HomePod 播放律动与微光音符飘散（同时带动身后黑胶唱片旋转！）
    if (isMusicPlaying) vinylDisc.rotation.y += dt * 1.8;
    podRingMat.color.setHSL((t * (isMusicPlaying ? 0.38 : 0.08)) % 1, 0.88, isMusicPlaying ? 0.74 : 0.65);
    const beatScale = isMusicPlaying ? 1 + Math.sin(t * 7.5) * 0.045 : 1;
    podSphere.scale.set(beatScale, 0.86 * beatScale, beatScale);
    noteSprites.forEach((sp) => {
      if (!isMusicPlaying) {
        sp.material.opacity = 0;
        return;
      }
      const p = (t * 0.45 + sp.userData.phase) % 1;
      sp.position.set(Math.sin(p * 5 + sp.userData.phase * 10) * 0.14, 0.48 + p * 0.65, Math.cos(p * 4) * 0.08);
      sp.material.opacity = Math.sin(p * Math.PI) * 0.88;
    });

    steam.forEach((s) => {
      const p = (t * 0.34 + s.userData.phase) % 1;
      s.position.set(Math.sin(p * 6 + s.userData.phase * 8) * 0.055, 0.55 + p * 0.68, 0);
      s.scale.setScalar(0.18 + p * 0.28);
      s.material.opacity = (1 - p) * 0.4;
    });

    leaves.forEach((item) => { item.pivot.rotation.z = Math.sin(t * 1.3 + item.phase) * 0.032; });
    outLeaves.forEach((item) => { item.mesh.position.z = item.baseZ + Math.sin(t * 1.1 + item.phase) * 0.035; });
    skyDome.uniforms.uTime.value = t;
    beaconLights.forEach((b) => {
      const blinkOn = Math.sin(t * 2.2 + b.phase) > 0.35;
      b.mesh.visible = currentMood !== 'morning' && currentMood !== 'noon' && blinkOn;
    });
    dustPoints.rotation.y += dt * 0.02;
    dustPoints.position.y = Math.sin(t * 0.55) * 0.07;

    // ⑤ 衣柜双开门平滑开合 + 开门感应暖白灯带渐亮
    const targetWardrobeAngle = isWardrobeOpen ? 1.32 : 0;
    wDoorLeftPivot.rotation.y += (-targetWardrobeAngle - wDoorLeftPivot.rotation.y) * Math.min(1, dt * 7);
    wDoorRightPivot.rotation.y += (targetWardrobeAngle - wDoorRightPivot.rotation.y) * Math.min(1, dt * 7);
    const targetClosetGlow = isWardrobeOpen ? 0.95 : 0;
    wardrobeLedMat.opacity += (targetClosetGlow - wardrobeLedMat.opacity) * Math.min(1, dt * 6);
    const targetClosetLight = isWardrobeOpen ? 2.2 : 0;
    wardrobeLight.intensity += (targetClosetLight - wardrobeLight.intensity) * Math.min(1, dt * 6);

    // ⑥ 原木卧室门平滑向内推开 & 门把手下压回弹 & 走廊暖景透入
    if (doorHandlePress > 0.01) {
      doorHandlePress *= Math.exp(-dt * 5.2);
      doorHandlePivot.rotation.z = -Math.sin(doorHandlePress * Math.PI) * 0.42;
    } else {
      doorHandlePivot.rotation.z = 0;
    }
    const targetRoomDoorAngle = isRoomDoorOpen ? 0.78 : 0;
    roomDoorPivot.rotation.y += (targetRoomDoorAngle - roomDoorPivot.rotation.y) * Math.min(1, dt * 6);
    const targetHallwayOpacity = isRoomDoorOpen ? 0.98 : 0.0;
    hallwayMat.opacity += (targetHallwayOpacity - hallwayMat.opacity) * Math.min(1, dt * 6);
    const targetHallwayLight = isRoomDoorOpen ? 2.8 : 0.0;
    hallwayLight.intensity += (targetHallwayLight - hallwayLight.intensity) * Math.min(1, dt * 6);

    // ⑦ 穿衣镜隐藏发光座右铭淡入淡出
    const targetMirrorOpacity = isMirrorLit ? 0.96 : 0;
    mirrorMottoMat.opacity += (targetMirrorOpacity - mirrorMottoMat.opacity) * Math.min(1, dt * 6);

    // ⑧ 软包床拍松枕头/羽绒被柔软弹性动画（仅物理回弹，不改动时间）
    if (bedBounce > 0.01) {
      bedBounce *= Math.exp(-dt * 6.5);
      const wave = Math.sin(bedBounce * Math.PI * 2.5) * bedBounce;
      accentPillowGroup.position.y = 1.11 + Math.abs(wave) * 0.13;
      bolsterPillow.position.y = 1.02 + Math.abs(wave) * 0.09;
      bedPillows.forEach((p, idx) => {
        p.position.y = 1.01 + Math.abs(wave) * (0.07 + idx * 0.02);
      });
      duvet.position.y = wave * 0.025;
      duvetCuff.position.y = wave * 0.022;
    } else {
      accentPillowGroup.position.y = 1.11;
      bolsterPillow.position.y = 1.02;
      bedPillows.forEach((p) => { p.position.y = 1.01; });
      duvet.position.y = 0;
      duvetCuff.position.y = 0;
    }

    // ⑨ 亚麻布料窗帘实时拉动 + 惯性飘动物理模拟 + 金属滑环同步
    const targetCurtain = isCurtainClosed ? 1 : 0;
    const prevProgress = curtainProgress;
    curtainProgress += (targetCurtain - curtainProgress) * Math.min(1, dt * 4.2);
    curtainVel = dt > 0.0001 ? (curtainProgress - prevProgress) / dt : 0;
    // 弹簧阻尼方程：拉动速度驱动布料下摆滞后与回弹飘动
    curtainSwayVel += (curtainVel * 1.35 - curtainSway * 14.0 - curtainSwayVel * 3.4) * dt;
    curtainSway += curtainSwayVel * dt;
    curtainSway = THREE.MathUtils.clamp(curtainSway, -1.6, 1.6);

    const openRatio = 1 - curtainProgress;
    const panelSpan = 0.84 + curtainProgress * 1.28; // 拉开每侧 0.84m，合拢每侧 2.12m 在中央轻叠
    updateDynamicCurtainPanel(leftCurtainGeo, {
      side: -1,
      anchorZ: -2.1,
      span: panelSpan,
      openRatio,
      sway: curtainSway,
      windPhase: 0.0,
      time: t,
    });
    updateDynamicCurtainPanel(rightCurtainGeo, {
      side: 1,
      anchorZ: 2.1,
      span: panelSpan,
      openRatio,
      sway: curtainSway,
      windPhase: 1.7,
      time: t,
    });
    for (let r = 0; r < curtainRingsLeft.length; r += 1) {
      const u = r / (curtainRingsLeft.length - 1);
      curtainRingsLeft[r].position.z = -2.1 + u * panelSpan;
      curtainRingsRight[r].position.z = 2.1 - u * panelSpan;
    }
    if (Math.abs(curtainVel) > 0.001) {
      applyCurtainLightFactor();
      roomSfx.setAmbient(curtainProgress, currentMood);
      leftCurtainGeo.computeBoundingSphere();
      rightCurtainGeo.computeBoundingSphere();
    }

    pickables.forEach((g) => {
      if (
        g === windowGroup ||
        g === curtainGroup ||
        g === nightstandGroup ||
        g === chairGroup ||
        g === floorLamp ||
        g === macbook ||
        g === wardrobeGroup ||
        g === roomDoorGroup ||
        g === mirrorGroup ||
        g === bedGroup ||
        g === wallSwitchGroup ||
        g === vinylCabinet
      ) return;
      const sc = g.userData.baseScale * (g === hovered ? 1.05 : 1.0);
      targetScaleVec.set(sc, sc, sc);
      g.scale.lerp(targetScaleVec, 0.16);
    });

    composer.render();
  }
  // 初始化应用当前真实本地时间推断的时段与主灯开关状态
  setMood(currentMood, { notify: false });
  onLightChange?.({ on: mainLightOn, manual: false });
  frame();

  return {
    renderer,
    setPaused(v) { paused = v; },
    setMood,
    resetToNow,
    setMainLight,
    getMainLight: () => mainLightOn,
    setMacbookOpen,
    zoomToMonitor,
    zoomOut,
    playSfx: roomSfx.play,
    setMuted: roomSfx.setMuted,
    isMuted: roomSfx.isMuted,
    music: {
      toggle: () => {
        isMusicPlaying = lofiAudio.toggle();
        return lofiAudio.getState();
      },
      selectTrack: (idx) => {
        const st = lofiAudio.selectTrack(idx, true);
        isMusicPlaying = st.playing;
        return st;
      },
      next: () => {
        const st = lofiAudio.next();
        isMusicPlaying = st.playing;
        return st;
      },
      prev: () => {
        const st = lofiAudio.prev();
        isMusicPlaying = st.playing;
        return st;
      },
      setVolume: (v) => lofiAudio.setVolume(v),
      addLocalFiles: (files) => {
        const st = lofiAudio.addLocalFiles(files);
        isMusicPlaying = st.playing;
        return st;
      },
      getProgress: () => lofiAudio.getProgress(),
      seek: (ratio) => lofiAudio.seek(ratio),
      getState: () => lofiAudio.getState(),
    },
  };
}
