import * as THREE from "three";

function configureTex(canvas, repeatX = 1, repeatY = 1, isColor = true, maxAniso = 4) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodTextures(baseHex = "#c29c72", darkHex = "#a67e54", maxAniso = 4) {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#888888";
  bCtx.fillRect(0, 0, size, size);

  const plankCount = 8;
  const plankH = size / plankCount;
  const baseCol = new THREE.Color(baseHex);
  const darkCol = new THREE.Color(darkHex);

  for (let row = 0; row < plankCount; row++) {
    const y = row * plankH;
    const offset = (row % 2) * (size * 0.5);
    for (let seg = -1; seg <= 1; seg++) {
      const x = offset + seg * (size * 0.5);
      const t = 0.25 + ((row * 37 + seg * 19 + 100) % 50) / 100;
      const plankCol = baseCol.clone().lerp(darkCol, t * 0.65);
      ctx.fillStyle = `#${plankCol.getHexString()}`;
      ctx.fillRect(x, y, size * 0.5, plankH - 1.5);

      // Subtle wood grain fibers
      ctx.strokeStyle = "rgba(48, 32, 18, 0.08)";
      ctx.lineWidth = 1;
      for (let g = 0; g < 18; g++) {
        const gy = y + 3 + ((g * 7 + row * 11) % (plankH - 6));
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.bezierCurveTo(
          x + size * 0.16,
          gy + ((g % 3) - 1) * 3,
          x + size * 0.34,
          gy - ((g % 3) - 1) * 2.5,
          x + size * 0.5,
          gy,
        );
        ctx.stroke();

        bCtx.strokeStyle = g % 2 === 0 ? "rgba(180,180,180,0.3)" : "rgba(90,90,90,0.28)";
        bCtx.beginPath();
        bCtx.moveTo(x, gy);
        bCtx.lineTo(x + size * 0.5, gy);
        bCtx.stroke();
      }

      // Plank seams
      ctx.fillStyle = "rgba(38, 25, 14, 0.35)";
      ctx.fillRect(x, y + plankH - 2, size * 0.5, 2);
      ctx.fillRect(x, y, 2, plankH);

      bCtx.fillStyle = "#222222";
      bCtx.fillRect(x, y + plankH - 2, size * 0.5, 2);
      bCtx.fillRect(x, y, 2, plankH);
    }
  }

  return {
    map: configureTex(colorCanvas, 4, 3, true, maxAniso),
    bumpMap: configureTex(bumpCanvas, 4, 3, false, maxAniso),
  };
}

export function createPlasterTextures(baseHex = "#e8dfd0", maxAniso = 4) {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = size;
  b.height = size;
  const bCtx = b.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  const baseCol = new THREE.Color(baseHex);
  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % size;
    const y = (i * 139) % size;
    const r = 10 + (i % 24);
    const bright = (i % 2 === 0 ? 1 : -1) * 0.03;
    const col = baseCol.clone().offsetHSL(0, 0, bright);
    ctx.fillStyle = `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},0.18)`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.65, (i % 10) * 0.3, 0, Math.PI * 2);
    ctx.fill();

    const g = 115 + (i % 30);
    bCtx.fillStyle = `rgba(${g},${g},${g},0.16)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: configureTex(c, 2, 1, true, maxAniso),
    bumpMap: configureTex(b, 2, 1, false, maxAniso),
  };
}

export function createMarbleTexture(baseHex = "#dfd8cc", veinHex = "#9f978b", maxAniso = 4) {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = veinHex;
  ctx.lineCap = "round";
  for (let i = 0; i < 16; i++) {
    ctx.globalAlpha = 0.14 + (i % 4) * 0.06;
    ctx.lineWidth = 0.8 + (i % 3) * 1.4;
    ctx.beginPath();
    let x = (i * 29) % size;
    let y = 0;
    ctx.moveTo(x, y);
    for (let s = 1; s <= 8; s++) {
      x += Math.sin(i + s * 1.1) * 22 + 12;
      y = (s / 8) * size;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return configureTex(c, 1, 1, true, maxAniso);
}

export function createTileTexture(baseHex = "#d8d1c4", maxAniso = 4) {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const cells = 4;
  const step = size / cells;
  const base = new THREE.Color(baseHex);
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const shade = ((x * 7 + y * 13) % 5 - 2) * 0.015;
      const col = base.clone().offsetHSL(0, 0, shade);
      ctx.fillStyle = `#${col.getHexString()}`;
      ctx.fillRect(x * step + 1.5, y * step + 1.5, step - 3, step - 3);
    }
  }
  ctx.strokeStyle = "rgba(65, 58, 48, 0.25)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= cells; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(size, i * step);
    ctx.stroke();
  }
  return configureTex(c, 4, 2, true, maxAniso);
}

export function createArtworkTexture(accentHex = "#c83728", maxAniso = 4) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f4efe5";
  ctx.fillRect(0, 0, 256, 320);
  // Minimal architectural dry-brush arch artwork echoing MAKAO branding
  ctx.strokeStyle = "#273d36";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 175, 68, Math.PI, 0);
  ctx.lineTo(196, 265);
  ctx.moveTo(60, 175);
  ctx.lineTo(60, 265);
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(128, 145, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#535d3d";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, 265);
  ctx.lineTo(210, 265);
  ctx.stroke();

  return configureTex(c, 1, 1, true, maxAniso);
}

export function createRugTexture(baseHex = "#dfd6c5", maxAniso = 4) {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(80, 70, 56, 0.12)";
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(50, 42, 34, 0.22)";
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, size - 36, size - 36);
  return configureTex(c, 1, 1, true, maxAniso);
}

export function createContactShadowTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(20, 26, 22, 0.42)");
  grad.addColorStop(0.55, "rgba(20, 26, 22, 0.14)");
  grad.addColorStop(1, "rgba(20, 26, 22, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
