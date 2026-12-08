import * as THREE from 'three';
import type { JournalistDossier } from '../data/dossiers';

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 8,
): number {
  const words = text.split(' ');
  let line = '';
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      linesDrawn += 1;
      if (linesDrawn >= maxLines) return y;
      line = words[i];
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line && linesDrawn < maxLines) {
    ctx.fillText(line, x, y);
  }
  return y;
}

export function createLinenBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, y, 256, 1);
    }
    for (let x = 0; x < 256; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.11)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, 0, 1, 256);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  return tex;
}

export function createPaperEdgeTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#EAE3D3';
    ctx.fillRect(0, 0, 128, 256);
    for (let x = 0; x < 128; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(54, 46, 36, 0.14)' : 'rgba(255, 252, 244, 0.25)';
      ctx.fillRect(x, 0, 1, 256);
    }
    // Subtle aged edge shading
    const grad = ctx.createLinearGradient(0, 0, 128, 0);
    grad.addColorStop(0, 'rgba(30,24,18,0.12)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(30,24,18,0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 120);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
    grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export function createCoverTexture(
  item: JournalistDossier,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 920;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich cloth base gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 640, 920);
    bgGrad.addColorStop(0, item.theme.clothAccent);
    bgGrad.addColorStop(0.45, item.theme.coverBg);
    bgGrad.addColorStop(1, '#12100E');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 640, 920);

    // Subtle hinge crease shadow along spine left edge
    const spineCrease = ctx.createLinearGradient(0, 0, 52, 0);
    spineCrease.addColorStop(0, 'rgba(0,0,0,0.45)');
    spineCrease.addColorStop(0.55, 'rgba(0,0,0,0.12)');
    spineCrease.addColorStop(0.75, 'rgba(255,255,255,0.08)');
    spineCrease.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spineCrease;
    ctx.fillRect(0, 0, 52, 920);

    // Subtle cloth weave
    ctx.strokeStyle = 'rgba(255,255,255,0.025)';
    ctx.lineWidth = 1;
    for (let y = 0; y < 920; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(640, y);
      ctx.stroke();
    }

    // Double editorial gold foil border
    ctx.strokeStyle = item.theme.foil;
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 44, 548, 832);
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1;
    ctx.strokeRect(58, 54, 528, 812);
    ctx.globalAlpha = 1;

    // Top archival code & PH
    ctx.fillStyle = item.theme.foil;
    ctx.font = '500 20px "IBM Plex Mono", monospace';
    ctx.fillText(`${item.code}  ·  ${item.ph.toUpperCase()}`, 84, 114);

    ctx.fillStyle = item.theme.coverFg;
    ctx.globalAlpha = 0.72;
    ctx.font = '400 18px "IBM Plex Mono", monospace';
    ctx.fillText(item.desk.toUpperCase(), 84, 148);
    ctx.globalAlpha = 1;

    // Decorative gold ornament divider
    ctx.fillStyle = item.theme.foil;
    ctx.fillRect(84, 182, 86, 2);

    // Journalist name in Playfair Display
    ctx.fillStyle = item.theme.coverFg;
    ctx.font = 'italic 500 76px "Playfair Display", Georgia, serif';
    const nameWords = item.name.split(' ');
    let yPos = 352;
    nameWords.forEach((word) => {
      ctx.fillText(word, 84, yPos);
      yPos += 84;
    });

    // Role subtitle
    ctx.fillStyle = item.theme.foil;
    ctx.fillRect(84, yPos + 14, 130, 2);

    ctx.fillStyle = item.theme.coverFg;
    ctx.globalAlpha = 0.88;
    ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
    wrapCanvasText(ctx, item.role, 84, yPos + 58, 460, 34, 2);
    ctx.globalAlpha = 1;

    // Bottom dossier metadata footer
    ctx.strokeStyle = item.theme.foil;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(84, 774);
    ctx.lineTo(560, 774);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = item.theme.foil;
    ctx.font = '500 17px "IBM Plex Mono", monospace';
    ctx.fillText(item.city.toUpperCase(), 84, 814);

    ctx.fillStyle = item.theme.coverFg;
    ctx.globalAlpha = 0.78;
    ctx.textAlign = 'right';
    ctx.fillText(`${item.coverage.length} LIPUTAN · ${item.experience.toUpperCase()}`, 560, 814);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createSpineTexture(
  item: JournalistDossier,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 920;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = item.theme.coverBg;
    ctx.fillRect(0, 0, 160, 920);

    // Subtle cylindrical lighting gradient across spine width
    const grad = ctx.createLinearGradient(0, 0, 160, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.34)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 160, 920);

    // Raised gold foil bands
    ctx.fillStyle = item.theme.foil;
    ctx.fillRect(18, 64, 124, 5);
    ctx.fillRect(18, 82, 124, 2);
    ctx.fillRect(18, 836, 124, 2);
    ctx.fillRect(18, 851, 124, 5);

    // Code at top
    ctx.fillStyle = item.theme.foil;
    ctx.font = '500 20px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(item.code, 80, 134);

    // Vertical name along spine
    ctx.save();
    ctx.translate(80, 470);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = item.theme.coverFg;
    ctx.font = 'italic 500 40px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.name, 0, -10);

    ctx.fillStyle = item.theme.foil;
    ctx.font = '400 18px "IBM Plex Mono", monospace';
    ctx.fillText(item.ph.toUpperCase(), 0, 28);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createInnerPageTexture(
  item: JournalistDossier,
  side: 'left' | 'right',
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F5F1E7';
    ctx.fillRect(0, 0, 640, 900);

    // Gutter shadow
    const gutter =
      side === 'left'
        ? ctx.createLinearGradient(580, 0, 640, 0)
        : ctx.createLinearGradient(0, 0, 60, 0);
    if (side === 'left') {
      gutter.addColorStop(0, 'rgba(0,0,0,0)');
      gutter.addColorStop(1, 'rgba(30,24,18,0.16)');
      ctx.fillStyle = gutter;
      ctx.fillRect(580, 0, 60, 900);
    } else {
      gutter.addColorStop(0, 'rgba(30,24,18,0.16)');
      gutter.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gutter;
      ctx.fillRect(0, 0, 60, 900);
    }

    // Running header
    ctx.fillStyle = '#6A6357';
    ctx.font = '500 16px "IBM Plex Mono", monospace';
    ctx.fillText(
      side === 'left'
        ? `${item.code} · ${item.ph.toUpperCase()}`
        : `RIWAYAT LIPUTAN · ${item.desk.toUpperCase()}`,
      56,
      72,
    );

    ctx.strokeStyle = 'rgba(29,26,22,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(56, 92);
    ctx.lineTo(584, 92);
    ctx.stroke();

    if (side === 'left') {
      ctx.fillStyle = '#1D1A16';
      ctx.font = 'italic 500 50px "Playfair Display", Georgia, serif';
      ctx.fillText(item.name, 56, 170);

      ctx.fillStyle = '#7A6146';
      ctx.font = '500 18px "IBM Plex Mono", monospace';
      ctx.fillText(`${item.role}`, 56, 212);

      ctx.fillStyle = '#2B2722';
      ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
      wrapCanvasText(ctx, item.summary, 56, 276, 520, 36, 7);

      ctx.strokeStyle = 'rgba(29,26,22,0.18)';
      ctx.beginPath();
      ctx.moveTo(56, 620);
      ctx.lineTo(584, 620);
      ctx.stroke();

      ctx.fillStyle = '#6A6357';
      ctx.font = '500 16px "IBM Plex Mono", monospace';
      ctx.fillText(`BASIS KOTA   : ${item.city}`, 56, 668);
      ctx.fillText(`PENGALAMAN   : ${item.experience}`, 56, 704);
      ctx.fillText(`ARSIP LIPUTAN: ${item.coverage.length} DOKUMEN`, 56, 740);

      ctx.fillText('01', 56, 848);
    } else {
      let y = 148;
      item.coverage.slice(0, 3).forEach((entry, idx) => {
        ctx.fillStyle = '#7A6146';
        ctx.font = '500 15px "IBM Plex Mono", monospace';
        ctx.fillText(`0${idx + 1} · ${entry.date.toUpperCase()} · ${entry.format.toUpperCase()}`, 56, y);

        ctx.fillStyle = '#1D1A16';
        ctx.font = '500 25px "Playfair Display", Georgia, serif';
        y = wrapCanvasText(ctx, entry.title, 56, y + 34, 520, 32, 3);

        ctx.fillStyle = '#524B42';
        ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
        y = wrapCanvasText(ctx, entry.note, 56, y + 32, 520, 26, 2) + 52;

        if (idx < Math.min(2, item.coverage.length - 1)) {
          ctx.strokeStyle = 'rgba(29,26,22,0.14)';
          ctx.beginPath();
          ctx.moveTo(56, y - 24);
          ctx.lineTo(584, y - 24);
          ctx.stroke();
        }
      });

      ctx.fillStyle = '#6A6357';
      ctx.font = '500 16px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText('02', 584, 848);
      ctx.textAlign = 'left';
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}
