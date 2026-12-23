/**
 * TutorHub asset generator (pure Node, no native dependencies).
 * Draws the app icon, splash emblem, Android adaptive icons, and favicon
 * from simple vector shapes, then writes them as PNG files in /assets.
 *
 * Run: node scripts/generate-assets.js
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT_DIR = path.join(__dirname, '..', 'assets');
const DESIGN = 1024;

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------
const NAVY = '#1D3F72';
const NAVY_GLOW = '#254C86';
const GOLD = '#D9A21B';
const GOLD_LIGHT = '#F0C24B';
const GOLD_DARK = '#B8860F';
const GOLD_PALE = '#F8DC8A';
const WHITE = '#FFFFFF';
const PAGE_RIGHT = '#E7EDF6';
const PAGE_LINE = '#B7C7DE';
const COVER_DARK = '#12294D';

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// ---------------------------------------------------------------------------
// Tiny supersampled rasterizer (design space 1024x1024 -> any output size)
// ---------------------------------------------------------------------------
class Raster {
  constructor(size, supersample = 2) {
    this.size = size;
    this.ss = supersample;
    this.w = size * supersample;
    this.h = size * supersample;
    this.px = new Float32Array(this.w * this.h * 4); // straight RGBA, 0..1
  }

  _blend(x, y, r, g, b, a) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const i = (y * this.w + x) * 4;
    const da = this.px[i + 3];
    const outA = a + da * (1 - a);
    if (outA <= 0) return;
    this.px[i] = (r * a + this.px[i] * da * (1 - a)) / outA;
    this.px[i + 1] = (g * a + this.px[i + 1] * da * (1 - a)) / outA;
    this.px[i + 2] = (b * a + this.px[i + 2] * da * (1 - a)) / outA;
    this.px[i + 3] = outA;
  }

  _toDevice(v) {
    return (v / DESIGN) * this.w;
  }

  fillAll(hex, alpha = 1) {
    const [r, g, b] = hexToRgb(hex);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = (y * this.w + x) * 4;
        this.px[i] = r;
        this.px[i + 1] = g;
        this.px[i + 2] = b;
        this.px[i + 3] = alpha;
      }
    }
  }

  fillPolygon(points, hex, alpha = 1) {
    const [r, g, b] = hexToRgb(hex);
    const pts = points.map(([x, y]) => [this._toDevice(x), this._toDevice(y)]);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of pts) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    const x0 = Math.max(0, Math.floor(minX)), x1 = Math.min(this.w - 1, Math.ceil(maxX));
    const y0 = Math.max(0, Math.floor(minY)), y1 = Math.min(this.h - 1, Math.ceil(maxY));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const cx = x + 0.5, cy = y + 0.5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i];
          const [xj, yj] = pts[j];
          if (yi > cy !== yj > cy && cx < ((xj - xi) * (cy - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this._blend(x, y, r, g, b, alpha);
      }
    }
  }

  fillCircle(cxDesign, cyDesign, radiusDesign, hex, alpha = 1) {
    const [r, g, b] = hexToRgb(hex);
    const cx = this._toDevice(cxDesign), cy = this._toDevice(cyDesign), rad = this._toDevice(radiusDesign);
    const x0 = Math.max(0, Math.floor(cx - rad - 1)), x1 = Math.min(this.w - 1, Math.ceil(cx + rad + 1));
    const y0 = Math.max(0, Math.floor(cy - rad - 1)), y1 = Math.min(this.h - 1, Math.ceil(cy + rad + 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= rad * rad) this._blend(x, y, r, g, b, alpha);
      }
    }
  }

  /** Thick line drawn as a chain of small circles (anti-aliased by supersampling). */
  drawLine(x1d, y1d, x2d, y2d, widthDesign, hex, alpha = 1) {
    const steps = Math.max(2, Math.ceil(Math.hypot(this._toDevice(x2d - x1d), this._toDevice(y2d - y1d)) / 1.5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.fillCircle(x1d + (x2d - x1d) * t, y1d + (y2d - y1d) * t, widthDesign / 2, hex, alpha);
    }
  }

  /** Downsample by supersample factor and return straight RGBA bytes. */
  toRGBA() {
    const ss = this.ss;
    const out = Buffer.alloc(this.size * this.size * 4);
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        let r = 0, g = 0, b = 0, a = 0;
        for (let sy = 0; sy < ss; sy++) {
          for (let sx = 0; sx < ss; sx++) {
            const i = ((y * ss + sy) * this.w + (x * ss + sx)) * 4;
            const pa = this.px[i + 3];
            r += this.px[i] * pa;
            g += this.px[i + 1] * pa;
            b += this.px[i + 2] * pa;
            a += pa;
          }
        }
        const n = ss * ss;
        const outA = a / n;
        const o = (y * this.size + x) * 4;
        if (outA > 0) {
          out[o] = Math.round(Math.min(1, r / a) * 255);
          out[o + 1] = Math.round(Math.min(1, g / a) * 255);
          out[o + 2] = Math.round(Math.min(1, b / a) * 255);
          out[o + 3] = Math.round(outA * 255);
        }
      }
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// PNG encoder
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Emblem shapes (design space 1024x1024)
// ---------------------------------------------------------------------------
function drawEmblem(raster, monochrome) {
  const c = (color) => (monochrome ? WHITE : color);

  // Sparkles in the background
  if (!monochrome) {
    raster.fillCircle(242, 268, 11, WHITE, 0.85);
    raster.fillCircle(886, 430, 8, WHITE, 0.7);
  }

  // Graduation cap base (behind the board)
  raster.fillPolygon([[384, 410], [640, 410], [640, 470], [512, 522], [384, 470]], c(GOLD_DARK));

  // Tassel
  raster.drawLine(738, 372, 760, 468, 10, c(GOLD_LIGHT));
  raster.fillCircle(760, 482, 17, c(GOLD_LIGHT));

  // Mortarboard diamond with a lighter center
  raster.fillPolygon([[512, 256], [774, 356], [512, 458], [250, 356]], c(GOLD));
  if (!monochrome) {
    raster.fillPolygon([[512, 290], [706, 356], [512, 422], [318, 356]], GOLD_LIGHT);
  }

  // Book cover (gold) and pages
  raster.fillPolygon([[204, 648], [512, 706], [820, 648], [820, 692], [512, 766], [204, 692]], c(GOLD_DARK));
  raster.fillPolygon([[220, 646], [512, 702], [804, 646], [804, 672], [512, 728], [220, 672]], c(COVER_DARK));

  raster.fillPolygon([[512, 550], [234, 498], [234, 658], [512, 714]], c(WHITE));
  raster.fillPolygon([[512, 550], [790, 498], [790, 658], [512, 714]], c(PAGE_RIGHT));

  if (!monochrome) {
    // Text lines on the pages
    raster.fillPolygon([[282, 558], [464, 589], [464, 603], [282, 572]], PAGE_LINE);
    raster.fillPolygon([[282, 590], [464, 621], [464, 635], [282, 604]], PAGE_LINE);
    raster.fillPolygon([[282, 622], [424, 646], [424, 660], [282, 636]], PAGE_LINE);
    raster.fillPolygon([[544, 589], [726, 558], [726, 572], [544, 603]], PAGE_LINE);
    raster.fillPolygon([[544, 621], [726, 590], [726, 604], [544, 635]], PAGE_LINE);
    raster.fillPolygon([[584, 646], [726, 622], [726, 636], [584, 660]], PAGE_LINE);
  }

  // Spine gap between the two pages
  raster.fillPolygon([[504, 552], [520, 552], [520, 712], [504, 712]], c(NAVY));

  // Four-point sparkle beside the cap
  raster.fillPolygon(
    [[826, 196], [839, 236], [879, 250], [839, 264], [826, 304], [813, 264], [773, 250], [813, 236]],
    c(GOLD_PALE),
  );
}

// ---------------------------------------------------------------------------
// Build each asset
// ---------------------------------------------------------------------------
function render({ size, background, monochrome = false, glow = false, scale = 1 }) {
  const raster = new Raster(size, 2);
  if (background) {
    raster.fillAll(background);
    if (glow) raster.fillCircle(512, 512, 372, NAVY_GLOW, 0.9);
  }
  if (scale !== 1) {
    // Draw emblem in a temporary raster and composite scaled around the center.
    const temp = new Raster(size, 2);
    drawEmblem(temp, monochrome);
    const rgba = temp.toRGBA();
    const out = Buffer.alloc(size * size * 4);
    const center = (size - 1) / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const sx = Math.round((x - center) / scale + center);
        const sy = Math.round((y - center) / scale + center);
        if (sx < 0 || sy < 0 || sx >= size || sy >= size) continue;
        const si = (sy * size + sx) * 4;
        const di = (y * size + x) * 4;
        for (let k = 0; k < 4; k++) out[di + k] = rgba[si + k];
      }
    }
    return out;
  }
  drawEmblem(raster, monochrome);
  return raster.toRGBA();
}

function write(name, size, rgba) {
  const file = path.join(OUT_DIR, name);
  fs.writeFileSync(file, encodePNG(size, size, rgba));
  console.log(`wrote ${name} (${size}x${size})`);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. Main app icon: navy background with a subtle glow behind the emblem.
write('icon.png', 1024, render({ size: 1024, background: NAVY, glow: true }));
// 2. Splash emblem: transparent so it sits on the navy splash background.
write('splash-icon.png', 1024, render({ size: 1024 }));
// 3. Android adaptive icon: solid navy background + foreground inside safe zone.
write('android-icon-background.png', 512, render({ size: 512, background: NAVY, glow: true }));
write('android-icon-foreground.png', 512, render({ size: 512, scale: 0.92 }));
// 4. Android themed (monochrome) icon.
write('android-icon-monochrome.png', 512, render({ size: 512, monochrome: true, scale: 0.92 }));
// 5. Web favicon.
write('favicon.png', 48, render({ size: 48, background: NAVY, glow: false }));
