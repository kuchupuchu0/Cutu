// Generates and caches a true directional 3D-embossed cold-press watercolor cotton paper tile.
// Uses a smooth multi-octave heightmap shaded with top-left key light and bottom-right shadow
// so backgrounds look like real pressed art paper at 60fps with zero SVG filter cost.

let cachedUrl: string | null = null;

export function getPaperTextureUrl(): string {
  if (cachedUrl) return cachedUrl;
  if (typeof document === 'undefined') return '';

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Deterministic pseudo-random helper
  let seed = 48271;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Build seamless low-pass filtered heightmap mimicking cold-press watercolor paper bumps
  const raw = new Float32Array(size * size);
  for (let i = 0; i < raw.length; i++) {
    raw[i] = rnd();
  }

  // Two fast box-blur passes (wrapping seamlessly modulo size) create organic soft dimples
  const blurPass = (src: Float32Array): Float32Array => {
    const out = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      const ym = ((y - 1 + size) % size) * size;
      const y0 = y * size;
      const yp = ((y + 1) % size) * size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        out[y0 + x] =
          (src[ym + xm] + src[ym + x] * 2 + src[ym + xp] +
            src[y0 + xm] * 2 + src[y0 + x] * 4 + src[y0 + xp] * 2 +
            src[yp + xm] + src[yp + x] * 2 + src[yp + xp]) /
          16;
      }
    }
    return out;
  };

  const hSoft = blurPass(raw);
  const hMed = blurPass(hSoft);

  const img = ctx.createImageData(size, size);
  const d = img.data;

  // Directional top-left emboss normal shading matching real cotton watercolor paper
  for (let y = 0; y < size; y++) {
    const y0 = y * size;
    const yp = ((y + 1) % size) * size;
    for (let x = 0; x < size; x++) {
      const xp = (x + 1) % size;
      // Combine fine tooth + soft dimple relief
      const dx = (hSoft[y0 + x] - hSoft[y0 + xp]) * 38 + (hMed[y0 + x] - hMed[y0 + xp]) * 46;
      const dy = (hSoft[y0 + x] - hSoft[yp + x]) * 38 + (hMed[y0 + x] - hMed[yp + x]) * 46;
      const micro = (raw[y0 + x] - 0.5) * 4.5;
      const shade = dx * 0.65 + dy * 0.75 + micro;

      // Warm heirloom ivory paper tone (#f8f2e8) matching video reference
      const i = (y0 + x) * 4;
      d[i] = Math.max(0, Math.min(255, Math.round(248 + shade)));
      d[i + 1] = Math.max(0, Math.min(255, Math.round(242 + shade * 0.98)));
      d[i + 2] = Math.max(0, Math.min(255, Math.round(231 + shade * 0.94)));
      d[i + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  cachedUrl = canvas.toDataURL('image/png');
  return cachedUrl;
}

export function applyPaperTextureCssVar() {
  if (typeof document === 'undefined') return;
  const url = getPaperTextureUrl();
  if (url) {
    document.documentElement.style.setProperty('--paper-tile', `url("${url}")`);
  }
}
