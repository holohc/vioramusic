import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

// Helper to write PNG file using pure Node.js (zlib + raw pixel buffers)
function createPng(width, height, getPixelRgba) {
  // RGBA buffer with filter byte 0 at start of each scanline
  const scanlineLength = width * 4 + 1;
  const rawData = Buffer.alloc(scanlineLength * height);

  for (let y = 0; y < height; y++) {
    const lineOffset = y * scanlineLength;
    rawData[lineOffset] = 0; // Filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = getPixelRgba(x, y, width, height);
      const pixelOffset = lineOffset + 1 + x * 4;
      rawData[pixelOffset] = Math.max(0, Math.min(255, Math.round(r)));
      rawData[pixelOffset + 1] = Math.max(0, Math.min(255, Math.round(g)));
      rawData[pixelOffset + 2] = Math.max(0, Math.min(255, Math.round(b)));
      rawData[pixelOffset + 3] = Math.max(0, Math.min(255, Math.round(a)));
    }
  }

  const deflated = zlib.deflateSync(rawData);

  // PNG Header
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type 6: RGBA
  ihdr[10] = 0; // compression method
  ihdr[11] = 0; // filter method
  ihdr[12] = 0; // interlace method

  const ihdrChunk = createChunk('IHDR', ihdr);
  const idatChunk = createChunk('IDAT', deflated);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function createChunk(type, data) {
  const length = data.length;
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(length, 0);

  const crcPayload = Buffer.concat([typeBuf, data]);
  const crc = crc32(crcPayload);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc, 0);

  return Buffer.concat([lenBuf, crcPayload, crcBuf]);
}

// CRC32 implementation
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

// Pixel artist function for Viora emblem:
// Dark Obsidian background (#050507), subtle glow ring, and sharp 'V' soundwave logo
function vioraIconRenderer(isMaskable) {
  return (x, y, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Scale content inward if maskable to fit within the 80% safe zone circle
    const scale = isMaskable ? 0.72 : 0.88;
    const normX = dx / (cx * scale);
    const normY = dy / (cy * scale);

    // Background base
    let r = 5, g = 5, b = 7, a = 255;

    // Glowing subtle violet gradient aura from center
    const glow = Math.exp(-Math.pow(dist / (w * 0.42), 2));
    r += glow * 32;
    g += glow * 20;
    b += glow * 65;

    // Outer subtle audio ring
    const ringDist = Math.abs(dist - w * 0.38 * scale);
    if (ringDist < w * 0.018) {
      const ringAlpha = (1 - ringDist / (w * 0.018)) * 0.4;
      r += ringAlpha * 160;
      g += ringAlpha * 140;
      b += ringAlpha * 255;
    }

    // Secondary inner ring
    const innerRingDist = Math.abs(dist - w * 0.28 * scale);
    if (innerRingDist < w * 0.012) {
      const ringAlpha = (1 - innerRingDist / (w * 0.012)) * 0.3;
      r += ringAlpha * 180;
      g += ringAlpha * 160;
      b += ringAlpha * 255;
    }

    // Stylized "V" with sound wave equalizer lines
    // Top of V around normY = -0.45, tip of V at normY = 0.45
    // Left stroke: from (-0.42, -0.42) to (0, 0.42)
    // Right stroke: from (0.42, -0.42) to (0, 0.42)
    if (normY >= -0.5 && normY <= 0.48) {
      // Left arm of V: line equation x = normY * (-0.42 / 0.42) -> x ≈ -normY + offset
      const targetLeftX = -0.40 * (1 - (normY + 0.45) / 0.9);
      const targetRightX = 0.40 * (1 - (normY + 0.45) / 0.9);

      const dLeft = Math.abs(normX - targetLeftX);
      const dRight = Math.abs(normX - targetRightX);

      const strokeHalfWidth = 0.075;
      if (dLeft < strokeHalfWidth || dRight < strokeHalfWidth) {
        const edgeDist = Math.min(dLeft, dRight);
        const intensity = Math.max(0, 1 - edgeDist / strokeHalfWidth);
        
        // Gradient color: brighter white/violet at top, deep purple at bottom
        const verticalT = (normY + 0.45) / 0.9; // 0 at top, 1 at bottom
        const vr = 255 - verticalT * 60;
        const vg = 255 - verticalT * 80;
        const vb = 255;

        r = r * (1 - intensity) + vr * intensity;
        g = g * (1 - intensity) + vg * intensity;
        b = b * (1 - intensity) + vb * intensity;
      }
    }

    // Central equalizer spark / dot in the center above the V vertex
    const dotDist = Math.sqrt(normX * normX + Math.pow(normY - 0.0, 2));
    if (dotDist < 0.045) {
      const dotIntensity = 1 - dotDist / 0.045;
      r = r * (1 - dotIntensity) + 255 * dotIntensity;
      g = g * (1 - dotIntensity) + 255 * dotIntensity;
      b = b * (1 - dotIntensity) + 255 * dotIntensity;
    }

    return [r, g, b, a];
  };
}

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

console.log('Generating PWA icons...');

// 1. 192x192 standard icon
const png192 = createPng(192, 192, vioraIconRenderer(false));
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), png192);
console.log('Created public/pwa-192x192.png');

// 2. 512x512 standard icon
const png512 = createPng(512, 512, vioraIconRenderer(false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), png512);
console.log('Created public/pwa-512x512.png');

// 3. 512x512 maskable icon with safe zone
const pngMaskable512 = createPng(512, 512, vioraIconRenderer(true));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), pngMaskable512);
console.log('Created public/pwa-maskable-512x512.png');

// 4. 180x180 apple-touch-icon
const pngApple180 = createPng(180, 180, vioraIconRenderer(false));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), pngApple180);
console.log('Created public/apple-touch-icon.png');

// 5. Favicon (64x64 PNG format works as favicon)
const pngFavicon = createPng(64, 64, vioraIconRenderer(false));
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), pngFavicon);
console.log('Created public/favicon.ico');

// 6. SVG Icon
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <radialGradient id="bgGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#4c1d95" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#050507" stop-opacity="1"/>
    </radialGradient>
    <linearGradient id="vGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="50%" stop-color="#c4b5fd"/>
      <stop offset="100%" stop-color="#8b5cf6"/>
    </linearGradient>
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="8" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>
  <rect width="512" height="512" fill="#050507"/>
  <rect width="512" height="512" fill="url(#bgGlow)"/>
  <circle cx="256" cy="256" r="180" fill="none" stroke="#8b5cf6" stroke-opacity="0.25" stroke-width="3" stroke-dasharray="8 8"/>
  <circle cx="256" cy="256" r="140" fill="none" stroke="#a78bfa" stroke-opacity="0.3" stroke-width="2"/>
  <path d="M 160 160 L 256 360 L 352 160" fill="none" stroke="url(#vGrad)" stroke-width="32" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)"/>
  <circle cx="256" cy="245" r="12" fill="#ffffff" filter="url(#glow)"/>
</svg>`;
fs.writeFileSync(path.join(publicDir, 'icon.svg'), svgContent);
console.log('Created public/icon.svg');
