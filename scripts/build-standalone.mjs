import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const tempOut = path.join(root, 'temp-standalone');
const tempImgs = path.join(root, 'temp-standalone-imgs');
const outputPath = path.join(root, 'public', 'standalone-template.html');

// All 16 images referenced by ASSETS in src/constants/giftOptions.ts
const ASSET_FILES = [
  { file: 'couple_sitting_1798209203160.jpg', maxW: 860, kind: 'jpg', q: 5 },
  { file: 'dried_roses_corner_1798209204824.jpg', maxW: 720, kind: 'jpg', q: 5 },
  { file: 'botanical_rose_sprig_1798209205024.jpg', maxW: 640, kind: 'jpg', q: 5 },
  { file: 'memory_sunset_1798209205169.jpg', maxW: 900, kind: 'jpg', q: 4 },
  { file: 'memory_picnic_1798209205800.jpg', maxW: 900, kind: 'jpg', q: 4 },
  { file: 'watercolor_bouquet_1798209202778.png', maxW: 680, kind: 'png' },
  { file: 'gift_box_watercolor_1798217829274.png', maxW: 640, kind: 'png' },
  { file: 'bloom_peony_blush_1798217828047.png', maxW: 480, kind: 'png' },
  { file: 'bloom_rose_coral_1798217829299.png', maxW: 480, kind: 'png' },
  { file: 'bloom_cosmos_ivory_1798217829590.png', maxW: 480, kind: 'png' },
  { file: 'heart_padlock_gold_1798217830638.png', maxW: 420, kind: 'png' },
  { file: 'rose_carpet_curtain_1798279800832.jpg', maxW: 1120, kind: 'jpg', q: 6 },
  { file: 'sewing_couple_embroidery_1798279802573.jpg', maxW: 760, kind: 'jpg', q: 5 },
  { file: 'sewing_bestie_embroidery_1798294124915.jpg', maxW: 760, kind: 'jpg', q: 5 },
  { file: 'sewing_ld_embroidery_1798294124814.jpg', maxW: 760, kind: 'jpg', q: 5 },
  { file: 'bouquet_lush_sticker_alpha.png', maxW: 720, kind: 'png' },
  { file: 'botanical_corner_rose_alpha.png', maxW: 420, kind: 'png' },
  { file: 'foyer_plaster_wall_1798279803344.jpg', maxW: 1080, kind: 'jpg', q: 6 },
  { file: 'flower_garden_wide_1798446170174.jpg', maxW: 1440, kind: 'jpg', q: 5 },
  { file: 'flower_garden_tall_1798446171990.jpg', maxW: 900, kind: 'jpg', q: 5 },
];

function hasFfmpeg() {
  try {
    execSync('ffmpeg -version', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function optimizeImageToDataUri(srcFile, spec, useFfmpeg) {
  const outExt = spec.kind === 'png' ? 'webp' : 'jpg';
  const mime = spec.kind === 'png' ? 'image/webp' : 'image/jpeg';

  if (useFfmpeg) {
    const outFile = path.join(tempImgs, `${path.parse(spec.file).name}.${outExt}`);
    try {
      const vf = `scale='min(${spec.maxW},iw)':-2`;
      if (spec.kind === 'png') {
        execSync(
          `ffmpeg -y -i "${srcFile}" -vf "${vf}" -c:v libwebp -quality 82 -compression_level 6 "${outFile}"`,
          { stdio: 'ignore' },
        );
      } else {
        execSync(
          `ffmpeg -y -i "${srcFile}" -vf "${vf}" -q:v ${spec.q ?? 5} "${outFile}"`,
          { stdio: 'ignore' },
        );
      }
      if (fs.existsSync(outFile) && fs.statSync(outFile).size > 0) {
        const b64 = fs.readFileSync(outFile).toString('base64');
        return `data:${mime};base64,${b64}`;
      }
    } catch {
      // Fallback to raw original file below
    }
  }

  const fallbackExt = path.extname(srcFile).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
  const b64 = fs.readFileSync(srcFile).toString('base64');
  return `data:${fallbackExt};base64,${b64}`;
}

function cleanup() {
  fs.rmSync(tempOut, { recursive: true, force: true });
  fs.rmSync(tempImgs, { recursive: true, force: true });
}

try {
  cleanup();
  fs.mkdirSync(tempImgs, { recursive: true });
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  console.log('[standalone] Building production single-file bundle with Vite...');
  execSync('npx vite build --mode production', {
    stdio: 'inherit',
    env: { ...process.env, STANDALONE: '1', NODE_ENV: 'production' },
  });

  const builtHtmlPath = path.join(tempOut, 'index.html');
  if (!fs.existsSync(builtHtmlPath)) {
    throw new Error('Standalone Vite build did not produce temp-standalone/index.html');
  }

  let html = fs.readFileSync(builtHtmlPath, 'utf8');

  // Ensure pure classic <script> (no type="module" or crossorigin) moved cleanly before </body>
  // so every browser/WebView runs the offline HTML file directly without CORS or head-blocking issues!
  const scriptRegex = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  let appScriptContent = '';
  html = html.replace(scriptRegex, (full, body) => {
    if (body && body.length > 1000) {
      appScriptContent += body;
      return '';
    }
    return full;
  });

  if (appScriptContent) {
    // Guard against any accidental literal </script sequence inside minified JS
    const safeJs = appScriptContent.replace(/<\/script/gi, '<\\/script');
    html = html.replace('</body>', () => `<script>\n${safeJs}\n</script>\n</body>`);
  }

  // Strip stray crossorigin attributes on local tags
  html = html.replace(/\s+crossorigin(?:="[^"]*")?(?=\s|>)/gi, (m, offset) => {
    const snippet = html.slice(Math.max(0, offset - 80), offset);
    if (snippet.includes('fonts.gstatic.com')) return m;
    return '';
  });

  // Normalize clean uppercase <!DOCTYPE html> at byte 0
  html = html.replace(/^\s*<!doctype html>/i, '<!DOCTYPE html>');

  const useFfmpeg = hasFfmpeg();
  console.log(`[standalone] Inlining ${ASSET_FILES.length} assets (ffmpeg=${useFfmpeg})...`);

  let totalRawBytes = 0;
  let totalInlinedBytes = 0;

  for (const spec of ASSET_FILES) {
    const srcFile = path.join(root, 'src', 'assets', 'images', spec.file);
    if (!fs.existsSync(srcFile)) {
      console.warn(`[standalone] Warning: missing asset ${spec.file}`);
      continue;
    }
    totalRawBytes += fs.statSync(srcFile).size;
    const dataUri = optimizeImageToDataUri(srcFile, spec, useFfmpeg);
    totalInlinedBytes += Buffer.byteLength(dataUri, 'utf8');
    const needle = `src/assets/images/${spec.file}`;
    const count = html.split(needle).length - 1;
    if (count > 0) {
      html = html.split(needle).join(dataUri);
      console.log(`  - ${spec.file}: replaced ${count} ref(s) (${Math.round(Buffer.byteLength(dataUri, 'utf8') / 1024)} KB)`);
    } else {
      console.warn(`  - ${spec.file}: 0 refs found in bundle`);
    }
  }

  // Verify no leftover un-inlined /src/assets/images/ references exist
  const leftover = html.match(/\/src\/assets\/images\/[a-zA-Z0-9_.-]+/g);
  if (leftover && leftover.length > 0) {
    throw new Error(`Un-inlined asset references remain: ${[...new Set(leftover)].join(', ')}`);
  }

  // Ensure marker survived
  if (!html.includes('<!--__GIFT_DATA__-->')) {
    html = html.replace('</head>', () => '<!--__GIFT_DATA__-->\n  </head>');
  }

  fs.writeFileSync(outputPath, html, 'utf8');
  const sizeMb = (fs.statSync(outputPath).size / (1024 * 1024)).toFixed(2);
  console.log(
    `[standalone] Wrote public/standalone-template.html (${sizeMb} MB, raw imgs ${(totalRawBytes / (1024 * 1024)).toFixed(2)} MB -> data URIs ${(totalInlinedBytes / (1024 * 1024)).toFixed(2)} MB)`,
  );
} finally {
  cleanup();
}
