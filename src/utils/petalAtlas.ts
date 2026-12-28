// Pre-rendered offscreen frosted-glass / pearlescent blush rose-petal sprite atlas.
// Matches the delicate translucent shell petals with crisp white glass-edge highlights,
// occasional jewel-crimson accent petals, and soft cast shadows seen in the reference video.

export interface PetalSpriteSet {
  sprites: HTMLCanvasElement[];
  lightSprites: HTMLCanvasElement[]; // crisp unshadowed sprites for dark-stage name reveal
}

interface PetalPalette {
  deep: string;
  mid: string;
  light: string;
  edge: string;
  vein: string;
  alpha: number;
}

const ROMANTIC_PALETTES: PetalPalette[] = [
  // Frosted pearl white-blush (crystalline glassy petal)
  { deep: '#e8b6c3', mid: '#fbe8ed', light: '#fffafc', edge: '#ffffff', vein: 'rgba(208,128,148,0.12)', alpha: 0.8 },
  // Sheer baby pink quartz
  { deep: '#e28ea4', mid: '#f8cad6', light: '#fff0f5', edge: '#ffffff', vein: 'rgba(186,84,110,0.13)', alpha: 0.78 },
  // Translucent blossom rose
  { deep: '#d86e8a', mid: '#f2a9bc', light: '#ffe2ea', edge: '#ffffff', vein: 'rgba(160,54,82,0.14)', alpha: 0.76 },
  // Soft coral pearl glass
  { deep: '#dc7f82', mid: '#f5b8ba', light: '#ffeceb', edge: '#fffdfd', vein: 'rgba(174,70,74,0.12)', alpha: 0.76 },
  // Jewel raspberry crystal accent
  { deep: '#b4204c', mid: '#dc547a', light: '#f8a8be', edge: '#fff0f5', vein: 'rgba(104,16,42,0.15)', alpha: 0.82 },
  // Deep ruby rose glass accent
  { deep: '#8f1538', mid: '#c83c62', light: '#ef8aa6', edge: '#ffe0e9', vein: 'rgba(84,10,30,0.16)', alpha: 0.84 },
];

type PetalShape = 'broad' | 'cupped' | 'side' | 'ruffled' | 'curled' | 'sliver';

function tracePetalShape(ctx: CanvasRenderingContext2D, shape: PetalShape, r: number) {
  ctx.beginPath();
  switch (shape) {
    case 'broad':
      // Rounded delicate teardrop/shell rose petal matching reference video zoom
      ctx.moveTo(0, r * 0.88);
      ctx.bezierCurveTo(-r * 0.72, r * 0.62, -r * 0.94, -r * 0.16, -r * 0.56, -r * 0.74);
      ctx.bezierCurveTo(-r * 0.28, -r * 0.98, r * 0.28, -r * 0.98, r * 0.56, -r * 0.74);
      ctx.bezierCurveTo(r * 0.94, -r * 0.16, r * 0.72, r * 0.62, 0, r * 0.88);
      break;
    case 'cupped':
      ctx.moveTo(-r * 0.06, r * 0.86);
      ctx.bezierCurveTo(-r * 0.82, r * 0.54, -r * 0.84, -r * 0.34, -r * 0.3, -r * 0.84);
      ctx.bezierCurveTo(r * 0.08, -r * 1.0, r * 0.6, -r * 0.74, r * 0.74, -r * 0.14);
      ctx.bezierCurveTo(r * 0.82, r * 0.42, r * 0.38, r * 0.88, -r * 0.06, r * 0.86);
      break;
    case 'side':
      ctx.moveTo(-r * 0.12, r * 0.92);
      ctx.bezierCurveTo(-r * 0.62, r * 0.32, -r * 0.58, -r * 0.64, r * 0.06, -r * 0.92);
      ctx.bezierCurveTo(r * 0.36, -r * 0.7, r * 0.5, -r * 0.08, r * 0.3, r * 0.46);
      ctx.bezierCurveTo(r * 0.18, r * 0.76, 0, r * 0.94, -r * 0.12, r * 0.92);
      break;
    case 'ruffled':
      // Soft heart-notched frosted petal
      ctx.moveTo(0, r * 0.86);
      ctx.bezierCurveTo(-r * 0.76, r * 0.6, -r * 0.98, -r * 0.12, -r * 0.64, -r * 0.68);
      ctx.bezierCurveTo(-r * 0.38, -r * 1.0, -r * 0.08, -r * 0.88, 0, -r * 0.62);
      ctx.bezierCurveTo(r * 0.08, -r * 0.88, r * 0.38, -r * 1.0, r * 0.64, -r * 0.68);
      ctx.bezierCurveTo(r * 0.98, -r * 0.12, r * 0.76, r * 0.6, 0, r * 0.86);
      break;
    case 'curled':
      ctx.moveTo(-r * 0.14, r * 0.86);
      ctx.bezierCurveTo(-r * 0.74, r * 0.44, -r * 0.8, -r * 0.28, -r * 0.42, -r * 0.8);
      ctx.bezierCurveTo(-r * 0.1, -r * 0.98, r * 0.44, -r * 0.74, r * 0.68, -r * 0.3);
      ctx.bezierCurveTo(r * 0.46, -r * 0.14, r * 0.3, r * 0.18, r * 0.34, r * 0.56);
      ctx.bezierCurveTo(r * 0.18, r * 0.82, 0, r * 0.9, -r * 0.14, r * 0.86);
      break;
    case 'sliver':
      ctx.moveTo(-r * 0.05, r * 0.92);
      ctx.bezierCurveTo(-r * 0.34, r * 0.34, -r * 0.36, -r * 0.48, r * 0.04, -r * 0.92);
      ctx.bezierCurveTo(r * 0.34, -r * 0.5, r * 0.3, r * 0.38, -r * 0.05, r * 0.92);
      break;
  }
  ctx.closePath();
}

function renderSprite(
  palette: PetalPalette,
  shape: PetalShape,
  withShadow: boolean,
): HTMLCanvasElement {
  const size = 96;
  const cx = size / 2;
  const cy = size / 2;
  const r = 34;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Soft warm rosy drop shadow lifting the glassy petal off the cream cotton paper
  if (withShadow) {
    ctx.save();
    ctx.translate(cx + 3, cy + 5.5);
    ctx.shadowColor = 'rgba(136, 48, 76, 0.28)';
    ctx.shadowBlur = 9;
    ctx.fillStyle = 'rgba(156, 62, 92, 0.15)';
    tracePetalShape(ctx, shape, r);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(cx, cy);
  tracePetalShape(ctx, shape, r);

  // Luminous translucent glass-quartz body gradient
  const body = ctx.createRadialGradient(-r * 0.2, -r * 0.34, r * 0.05, r * 0.1, r * 0.16, r * 1.18);
  body.addColorStop(0, palette.edge);
  body.addColorStop(0.24, palette.light);
  body.addColorStop(0.64, palette.mid);
  body.addColorStop(1, palette.deep);
  ctx.globalAlpha = withShadow ? palette.alpha : 0.88;
  ctx.fillStyle = body;
  ctx.fill();

  ctx.clip();

  // Bottom pooled pigment rim giving genuine curved blown-glass / jelly-blossom depth
  const rim = ctx.createLinearGradient(0, -r * 0.18, 0, r * 0.96);
  rim.addColorStop(0, 'rgba(255,255,255,0)');
  rim.addColorStop(0.68, 'rgba(255,255,255,0.06)');
  rim.addColorStop(1, palette.deep);
  ctx.globalAlpha = 0.38;
  ctx.fillStyle = rim;
  ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);

  // Broad upper-left frosted glass bloom
  const sheen = ctx.createRadialGradient(-r * 0.26, -r * 0.42, 1, -r * 0.18, -r * 0.36, r * 0.72);
  sheen.addColorStop(0, 'rgba(255,255,255,1)');
  sheen.addColorStop(0.38, 'rgba(255,255,255,0.52)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.96;
  ctx.fillStyle = sheen;
  ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);

  // Crisp curved glossy glass crescent highlight along upper edge
  ctx.globalAlpha = 0.92;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-r * 0.04, -r * 0.05, r * 0.62, Math.PI * 1.12, Math.PI * 1.56);
  ctx.stroke();

  // Tiny cute specular dewdrop dot on the glossy dome
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.48, r * 0.12, r * 0.075, -0.55, 0, Math.PI * 2);
  ctx.fill();

  // Delicate translucent inner veining
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = palette.vein;
  ctx.lineWidth = 0.85;
  for (let v = -2; v <= 2; v++) {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.82);
    ctx.quadraticCurveTo(v * r * 0.13, r * 0.12, v * r * 0.32, -r * 0.68);
    ctx.stroke();
  }

  // Soft internal iridescent rim bounce at bottom right
  ctx.globalAlpha = 0.52;
  ctx.strokeStyle = 'rgba(255, 245, 248, 0.92)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, Math.PI * 0.15, Math.PI * 0.48);
  ctx.stroke();

  // Crisp frosted-glass white Fresnel outline around petal edge
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.globalAlpha = 0.95;
  ctx.lineWidth = 2.5;
  tracePetalShape(ctx, shape, r);
  ctx.stroke();

  ctx.restore();
  return canvas;
}

let cachedSet: PetalSpriteSet | null = null;

export function getPetalAtlas(): PetalSpriteSet {
  if (cachedSet) return cachedSet;
  const shapes: PetalShape[] = ['broad', 'cupped', 'side', 'ruffled', 'curled', 'sliver'];
  const sprites: HTMLCanvasElement[] = [];
  const lightSprites: HTMLCanvasElement[] = [];

  for (let i = 0; i < 18; i++) {
    const pal = ROMANTIC_PALETTES[i % ROMANTIC_PALETTES.length];
    const shp = shapes[(i * 5 + Math.floor(i / 6)) % shapes.length];
    sprites.push(renderSprite(pal, shp, true));
    const darkPal = ROMANTIC_PALETTES[(i % 4) + (i % 5 === 0 ? 4 : 0) > 5 ? 1 : (i % 5)];
    lightSprites.push(renderSprite(darkPal, shp, false));
  }

  cachedSet = { sprites, lightSprites };
  return cachedSet;
}
