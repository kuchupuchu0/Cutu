import { useEffect, useRef } from 'react';
import { getPetalAtlas } from '../../utils/petalAtlas';

export type ArrowStage = 'aim' | 'flying' | 'impact' | 'sequence' | 'treeReady';

interface Particle {
  // Home position inside plush petal heart (relative to heartCenter)
  hx: number;
  hy: number;
  // Random scatter direction during explosion
  vx: number;
  vy: number;
  // Position in full-viewport rectangular petal frame (normalized 0..1)
  fx: number;
  fy: number;
  // Position in curved dusty-rose band wreath (normalized 0..1)
  bx: number;
  by: number;
  // Final position inside lush heart tree canopy (relative to treeCenter)
  tx: number;
  ty: number;
  // Visual attributes
  size: number;
  rot: number;
  vrot: number;
  tilt: number;
  vtilt: number;
  spriteIdx: number;
  lightSpriteIdx: number;
  alpha: number;
  phase: number;
  // Runtime animated coords
  x: number;
  y: number;
  // Live cursor repulsion spring offsets & soft zoom-bloom active across ALL phases!
  ox: number;
  oy: number;
  svx: number;
  svy: number;
  hoverAmt: number;
}

interface BackPetal {
  tx: number;
  ty: number;
  size: number;
  rot: number;
  tilt: number;
  spriteIdx: number;
  alpha: number;
  phase: number;
  ox: number;
  oy: number;
  svx: number;
  svy: number;
  hoverAmt: number;
}

interface Branch {
  x0: number;
  y0: number;
  cx1: number;
  cy1: number;
  x1: number;
  y1: number;
  w0: number;
  w1: number;
  level: number;
}

// Deterministic seeded PRNG so the heart canopy & petal frame stay exquisitely balanced every run
function makeRng(seedStart: number) {
  let s = seedStart;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function easeOutCubic(t: number): number {
  const k = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - k, 3);
}

function easeInOutCubic(t: number): number {
  const k = Math.max(0, Math.min(1, t));
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// Parametric plump heart shape (x in [-16..16], y in [-17..13])
function heartPoint(angle: number, fill: number): [number, number] {
  const x = 16 * Math.pow(Math.sin(angle), 3) * fill;
  const y = -(13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)) * fill;
  return [x, y];
}

// Sculpted, realistic sakura-style botanical tree: asymmetric sweeping S-trunk, organic flared root base, staggered curling boughs & feathery twigs
function buildTreeBranches(cx: number, h: number, scale: number): Branch[] {
  const sy = (v: number) => h - (680 - v) * scale;
  const sx = (v: number) => cx + v * scale;
  return [
    // Level 0: Graceful asymmetric S-curved gnarled trunk + gentle hugging surface roots
    { x0: sx(-10), y0: h + 18, cx1: sx(28), cy1: sy(520), x1: sx(-8), y1: sy(346), w0: 44 * scale, w1: 15.5 * scale, level: 0 },
    { x0: sx(-48), y0: h + 16, cx1: sx(-24), cy1: sy(660), x1: sx(-14), y1: sy(596), w0: 15 * scale, w1: 12 * scale, level: 0 },
    { x0: sx(38), y0: h + 16, cx1: sx(16), cy1: sy(662), x1: sx(6), y1: sy(598), w0: 14 * scale, w1: 11 * scale, level: 0 },
    { x0: sx(-26), y0: h + 18, cx1: sx(-12), cy1: sy(668), x1: sx(-4), y1: sy(628), w0: 12 * scale, w1: 9 * scale, level: 0 },
    // Level 1: Staggered asymmetric sweeping boughs curving gracefully outward THEN upward (no straight broom sticks!)
    { x0: sx(2), y0: sy(438), cx1: sx(-48), cy1: sy(424), x1: sx(-108), y1: sy(322), w0: 11.5 * scale, w1: 4.2 * scale, level: 1 },
    { x0: sx(4), y0: sy(412), cx1: sx(54), cy1: sy(396), x1: sx(118), y1: sy(306), w0: 11.2 * scale, w1: 4.0 * scale, level: 1 },
    { x0: sx(-6), y0: sy(378), cx1: sx(-54), cy1: sy(338), x1: sx(-114), y1: sy(224), w0: 13.5 * scale, w1: 4.6 * scale, level: 1 },
    { x0: sx(-2), y0: sy(362), cx1: sx(34), cy1: sy(318), x1: sx(102), y1: sy(218), w0: 12.8 * scale, w1: 4.4 * scale, level: 1 },
    { x0: sx(-8), y0: sy(352), cx1: sx(-26), cy1: sy(278), x1: sx(4), y1: sy(198), w0: 10.6 * scale, w1: 3.8 * scale, level: 1 },
    // Level 2: Natural forked secondary limbs arcing sinuously inside both heart lobes
    { x0: sx(-46), y0: sy(388), cx1: sx(-98), cy1: sy(368), x1: sx(-152), y1: sy(264), w0: 5.8 * scale, w1: 1.9 * scale, level: 2 },
    { x0: sx(58), y0: sy(366), cx1: sx(114), cy1: sy(346), x1: sx(158), y1: sy(250), w0: 5.6 * scale, w1: 1.8 * scale, level: 2 },
    { x0: sx(-58), y0: sy(324), cx1: sx(-116), cy1: sy(268), x1: sx(-154), y1: sy(182), w0: 6.2 * scale, w1: 1.9 * scale, level: 2 },
    { x0: sx(48), y0: sy(314), cx1: sx(104), cy1: sy(262), x1: sx(146), y1: sy(178), w0: 6.0 * scale, w1: 1.9 * scale, level: 2 },
    { x0: sx(-38), y0: sy(298), cx1: sx(-82), cy1: sy(222), x1: sx(-72), y1: sy(132), w0: 5.5 * scale, w1: 1.8 * scale, level: 2 },
    { x0: sx(38), y0: sy(288), cx1: sx(78), cy1: sy(218), x1: sx(66), y1: sy(132), w0: 5.4 * scale, w1: 1.8 * scale, level: 2 },
    { x0: sx(-12), y0: sy(254), cx1: sx(-52), cy1: sy(184), x1: sx(-98), y1: sy(122), w0: 5.2 * scale, w1: 1.7 * scale, level: 2 },
    { x0: sx(-2), y0: sy(246), cx1: sx(36), cy1: sy(176), x1: sx(82), y1: sy(118), w0: 5.0 * scale, w1: 1.7 * scale, level: 2 },
    { x0: sx(-104), y0: sy(302), cx1: sx(-148), cy1: sy(274), x1: sx(-168), y1: sy(218), w0: 4.0 * scale, w1: 1.3 * scale, level: 2 },
    { x0: sx(102), y0: sy(292), cx1: sx(146), cy1: sy(264), x1: sx(166), y1: sy(208), w0: 4.0 * scale, w1: 1.3 * scale, level: 2 },
    // Level 3: Fine feathered sakura sprigs curling out toward canopy rim
    { x0: sx(-96), y0: sy(266), cx1: sx(-132), cy1: sy(204), x1: sx(-120), y1: sy(122), w0: 3.4 * scale, w1: 1.0 * scale, level: 3 },
    { x0: sx(92), y0: sy(256), cx1: sx(128), cy1: sy(196), x1: sx(114), y1: sy(118), w0: 3.4 * scale, w1: 1.0 * scale, level: 3 },
    { x0: sx(-132), y0: sy(226), cx1: sx(-168), cy1: sy(190), x1: sx(-152), y1: sy(144), w0: 2.7 * scale, w1: 0.9 * scale, level: 3 },
    { x0: sx(126), y0: sy(222), cx1: sx(164), cy1: sy(184), x1: sx(148), y1: sy(138), w0: 2.7 * scale, w1: 0.9 * scale, level: 3 },
    { x0: sx(-66), y0: sy(198), cx1: sx(-96), cy1: sy(154), x1: sx(-78), y1: sy(108), w0: 2.6 * scale, w1: 0.85 * scale, level: 3 },
    { x0: sx(62), y0: sy(196), cx1: sx(92), cy1: sy(150), x1: sx(74), y1: sy(106), w0: 2.6 * scale, w1: 0.85 * scale, level: 3 },
    { x0: sx(-24), y0: sy(266), cx1: sx(-48), cy1: sy(214), x1: sx(-32), y1: sy(152), w0: 2.8 * scale, w1: 0.9 * scale, level: 3 },
    { x0: sx(16), y0: sy(258), cx1: sx(44), cy1: sy(208), x1: sx(28), y1: sy(148), w0: 2.8 * scale, w1: 0.9 * scale, level: 3 },
    { x0: sx(-54), y0: sy(168), cx1: sx(-38), cy1: sy(136), x1: sx(-20), y1: sy(116), w0: 2.2 * scale, w1: 0.8 * scale, level: 3 },
    { x0: sx(46), y0: sy(164), cx1: sx(32), cy1: sy(134), x1: sx(16), y1: sy(114), w0: 2.2 * scale, w1: 0.8 * scale, level: 3 },
    { x0: sx(-118), y0: sy(338), cx1: sx(-156), cy1: sy(312), x1: sx(-174), y1: sy(266), w0: 2.6 * scale, w1: 0.85 * scale, level: 3 },
    { x0: sx(118), y0: sy(328), cx1: sx(156), cy1: sy(300), x1: sx(172), y1: sy(254), w0: 2.6 * scale, w1: 0.85 * scale, level: 3 },
    { x0: sx(-134), y0: sy(196), cx1: sx(-152), cy1: sy(164), x1: sx(-140), y1: sy(126), w0: 2.0 * scale, w1: 0.7 * scale, level: 3 },
    { x0: sx(130), y0: sy(192), cx1: sx(148), cy1: sy(160), x1: sx(136), y1: sy(122), w0: 2.0 * scale, w1: 0.7 * scale, level: 3 },
    { x0: sx(-88), y0: sy(154), cx1: sx(-108), cy1: sy(128), x1: sx(-96), y1: sy(102), w0: 2.0 * scale, w1: 0.7 * scale, level: 3 },
    { x0: sx(82), y0: sy(150), cx1: sx(102), cy1: sy(124), x1: sx(92), y1: sy(100), w0: 2.0 * scale, w1: 0.7 * scale, level: 3 },
  ];
}

// Continuous sub-pixel Bezier branch drawing (ZERO Math.floor chunk stepping!) with organic bark lighting, fissures & shoot taper
function drawBranch(ctx: CanvasRenderingContext2D, b: Branch, progress: number) {
  if (progress <= 0.004) return;
  const p = Math.min(1, progress);
  const segs = b.level === 0 ? 38 : b.level === 1 ? 28 : 20;
  const leftPts: Array<[number, number]> = [];
  const rightPts: Array<[number, number]> = [];
  const midPts: Array<[number, number]> = [];

  for (let i = 0; i <= segs; i++) {
    const t = (i / segs) * p;
    const mt = 1 - t;
    // Graceful organic bark undulation so NO branch ever looks like a ruler-straight stick
    const gnarl =
      b.level === 0
        ? Math.sin(t * Math.PI * 2.1) * 4.2
        : b.level === 1
          ? Math.sin(t * Math.PI * 2.0) * 3.1
          : b.level === 2
            ? Math.sin(t * Math.PI * 1.9) * 1.8
            : Math.sin(t * Math.PI * 1.6) * 0.9;
    const px = mt * mt * b.x0 + 2 * mt * t * b.cx1 + t * t * b.x1;
    const py = mt * mt * b.y0 + 2 * mt * t * b.cy1 + t * t * b.y1;
    const tx = 2 * mt * (b.cx1 - b.x0) + 2 * t * (b.x1 - b.cx1);
    const ty = 2 * mt * (b.cy1 - b.y0) + 2 * t * (b.y1 - b.cy1);
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;
    // Natural flared root bell near bottom of main trunk + delicate living shoot tip taper while growing
    const baseFlare = b.level === 0 ? Math.pow(1 - t, 3.0) * 0.34 : 0;
    const tipPinch = p < 0.995 && i > segs - 3 ? 0.55 + 0.45 * ((segs - i) / 3) : 1;
    const hw = ((b.w0 + (b.w1 - b.w0) * t) * (1 + baseFlare) * tipPinch) * 0.5;
    leftPts.push([px + nx * (hw + gnarl), py + ny * (hw + gnarl)]);
    rightPts.push([px - nx * (hw - gnarl), py - ny * (hw - gnarl)]);
    midPts.push([px + nx * gnarl, py + ny * gnarl]);
  }

  // Rich shaded warm walnut-mahogany gradient across branch body
  const baseCol = b.level === 0 ? '#5c3325' : b.level === 1 ? '#6e4030' : b.level === 2 ? '#7f4e3d' : '#92604d';
  const darkCol = b.level === 0 ? '#3f2118' : b.level === 1 ? '#502c20' : '#63382a';
  const grad = ctx.createLinearGradient(leftPts[0][0], leftPts[0][1], rightPts[0][0], rightPts[0][1]);
  grad.addColorStop(0, b.level <= 1 ? '#8a5945' : baseCol);
  grad.addColorStop(0.45, baseCol);
  grad.addColorStop(1, darkCol);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(leftPts[0][0], leftPts[0][1]);
  for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i][0], leftPts[i][1]);
  // Soft rounded living shoot cap
  const tipL = leftPts[leftPts.length - 1];
  const tipR = rightPts[rightPts.length - 1];
  const tipM = midPts[midPts.length - 1];
  const dx = tipR[0] - tipL[0];
  const dy = tipR[1] - tipL[1];
  const capLen = Math.hypot(dx, dy) * 0.35;
  ctx.quadraticCurveTo(tipM[0] + (dy / (capLen * 2.8 || 1)) * capLen, tipM[1] - (dx / (capLen * 2.8 || 1)) * capLen, tipR[0], tipR[1]);
  for (let i = rightPts.length - 2; i >= 0; i--) ctx.lineTo(rightPts[i][0], rightPts[i][1]);
  ctx.closePath();
  ctx.fill();

  // Warm sunlit left rim highlight + dark shadow crease + realistic bark fissures on trunk & main limbs
  if (b.level <= 1 && leftPts.length > 6) {
    ctx.strokeStyle = b.level === 0 ? 'rgba(238, 200, 170, 0.44)' : 'rgba(228, 188, 162, 0.3)';
    ctx.lineWidth = Math.max(1.1, b.w0 * (b.level === 0 ? 0.1 : 0.11));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftPts[1][0], leftPts[1][1]);
    for (let i = 2; i < leftPts.length - 2; i++) ctx.lineTo(leftPts[i][0], leftPts[i][1]);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(48, 22, 15, 0.34)';
    ctx.lineWidth = Math.max(0.85, b.w0 * 0.07);
    ctx.beginPath();
    ctx.moveTo(rightPts[1][0], rightPts[1][1]);
    for (let i = 2; i < rightPts.length - 2; i++) ctx.lineTo(rightPts[i][0], rightPts[i][1]);
    ctx.stroke();

    // Layered delicate bark grooves on the main trunk
    if (b.level === 0 && midPts.length > 10) {
      ctx.strokeStyle = 'rgba(48, 24, 16, 0.28)';
      ctx.lineWidth = Math.max(0.75, b.w0 * 0.032);
      for (const offset of [-0.22, 0.05, 0.26]) {
        ctx.beginPath();
        for (let i = 2; i < midPts.length - 3; i++) {
          const wave = Math.sin(i * 0.55 + offset * 9) * 1.4;
          const x = midPts[i][0] + (rightPts[i][0] - leftPts[i][0]) * offset + wave;
          const y = midPts[i][1];
          if (i === 2) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // Subtle knot oval on mid-trunk for extra organic realism
      if (p > 0.65) {
        const knotPt = midPts[Math.floor(midPts.length * 0.42)];
        ctx.fillStyle = 'rgba(54, 24, 18, 0.32)';
        ctx.beginPath();
        ctx.ellipse(knotPt[0] + b.w0 * 0.1, knotPt[1], b.w0 * 0.07, b.w0 * 0.13, -0.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

// Grounded multi-layered soft shadow & subtle canopy ground pool under roots so tree feels naturally planted on cotton paper
function drawGroundShadow(ctx: CanvasRenderingContext2D, cx: number, h: number, scale: number, alpha: number) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // 1) Wide diffused soft ambient canopy shadow pool drifting gently lower-right
  const pool = ctx.createRadialGradient(cx + 22 * scale, h + 10, 14, cx + 22 * scale, h + 10, 210 * scale);
  pool.addColorStop(0, 'rgba(98, 48, 62, 0.22)');
  pool.addColorStop(0.5, 'rgba(154, 92, 112, 0.11)');
  pool.addColorStop(1, 'rgba(154, 92, 112, 0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(cx + 22 * scale, h + 6, 212 * scale, 38 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2) Tight warm-umber root contact shadow anchoring trunk flare
  const contact = ctx.createRadialGradient(cx - 2 * scale, h + 2, 4, cx - 2 * scale, h + 2, 96 * scale);
  contact.addColorStop(0, 'rgba(66, 30, 36, 0.34)');
  contact.addColorStop(0.45, 'rgba(104, 52, 62, 0.18)');
  contact.addColorStop(1, 'rgba(104, 52, 62, 0)');
  ctx.fillStyle = contact;
  ctx.beginPath();
  ctx.ellipse(cx - 2 * scale, h + 1, 98 * scale, 18 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Soft diffused radial shadow + blush glow behind canopy twigs so the blossom crown floats with lush 3D depth!
function drawHeartGlow(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number, alpha: number) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Offset soft drop-shadow behind heart canopy toward lower-right
  const ds = ctx.createRadialGradient(cx + 18 * scale, cy + 28 * scale, 24, cx + 18 * scale, cy + 28 * scale, 232 * scale);
  ds.addColorStop(0, 'rgba(98, 42, 62, 0.28)');
  ds.addColorStop(0.55, 'rgba(146, 76, 98, 0.14)');
  ds.addColorStop(1, 'rgba(146, 76, 98, 0)');
  ctx.fillStyle = ds;
  ctx.beginPath();
  ctx.ellipse(cx + 18 * scale, cy + 26 * scale, 232 * scale, 196 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const g1 = ctx.createRadialGradient(cx - 56 * scale, cy - 30 * scale, 10, cx - 56 * scale, cy - 30 * scale, 128 * scale);
  g1.addColorStop(0, 'rgba(244, 174, 194, 0.58)');
  g1.addColorStop(1, 'rgba(244, 174, 194, 0)');
  ctx.fillStyle = g1;
  ctx.beginPath();
  ctx.arc(cx - 56 * scale, cy - 30 * scale, 128 * scale, 0, Math.PI * 2);
  ctx.fill();

  const g2 = ctx.createRadialGradient(cx + 56 * scale, cy - 30 * scale, 10, cx + 56 * scale, cy - 30 * scale, 128 * scale);
  g2.addColorStop(0, 'rgba(244, 174, 194, 0.58)');
  g2.addColorStop(1, 'rgba(244, 174, 194, 0)');
  ctx.fillStyle = g2;
  ctx.beginPath();
  ctx.arc(cx + 56 * scale, cy - 30 * scale, 128 * scale, 0, Math.PI * 2);
  ctx.fill();

  const g3 = ctx.createRadialGradient(cx, cy + 36 * scale, 8, cx, cy + 36 * scale, 118 * scale);
  g3.addColorStop(0, 'rgba(238, 152, 176, 0.5)');
  g3.addColorStop(1, 'rgba(238, 152, 176, 0)');
  ctx.fillStyle = g3;
  ctx.beginPath();
  ctx.arc(cx, cy + 36 * scale, 118 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export interface ArrowTreeCanvasProps {
  /** Timestamp (performance.now()) when arrow impacted heart; null while aiming/flying */
  impactAt: number | null;
  /** Skip straight to settled tree on quick skip or reduced motion */
  jumpToTree?: boolean;
  /** Current user copy */
  firstLine: string;
  yourName: string;
  /** Tailored dusty-rose headline & subtitle for relation + occasion */
  titleLine1?: string;
  titleLine2?: string;
  bandSubtitle?: string;
  /** Callback when the sequence finishes gliding into final tree state */
  onTreeReady: () => void;
  /** Callback when dusty-rose band opens / firstLine appears */
  onMilestone?: (m: 'firstLine' | 'band' | 'morph' | 'tree') => void;
}

/**
 * Unified single-canvas choreography matching exact video 02:04–02:32 (`seq_arrow_to_tree.jpg`):
 * 1) Explode lush heart-notched rose petals into a full-viewport swirling frame around `firstLine`
 * 2) Expand a dusty-rose circular iris into a full-width band with sparkling blush petal wreath & golden brush stroke
 * 3) Fade dusty-rose band back to cream while petals stay framed, grow bare branching heart tree in center,
 *    then SWARM every single petal from the screen frame inward onto the twigs to form a lush, plump heart canopy!
 * 4) Glide the blossomed heart tree smoothly to the right, cache it offscreen, and gently drift falling petals.
 */
export function ArrowTreeCanvas({
  impactAt,
  jumpToTree = false,
  firstLine,
  yourName,
  titleLine1 = 'Always',
  titleLine2 = 'You',
  bandSubtitle = 'to the best thing that ever happened to me',
  onTreeReady,
  onMilestone,
}: ArrowTreeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const readyFiredRef = useRef(false);
  const milestonesRef = useRef<Set<string>>(new Set());

  // Store latest callback props inside refs so the rAF loop never restarts unnecessarily
  const onTreeReadyRef = useRef(onTreeReady);
  onTreeReadyRef.current = onTreeReady;
  const onMilestoneRef = useRef(onMilestone);
  onMilestoneRef.current = onMilestone;

  useEffect(() => {
    if (impactAt === null && !jumpToTree) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { sprites, lightSprites } = getPetalAtlas();
    const rand = makeRng(202612);

    const isCoarseOrCompact =
      window.innerWidth < 900 ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
    const COUNT = isCoarseOrCompact ? 420 : 640;
    const BACK_COUNT = isCoarseOrCompact ? 240 : 380;
    const particles: Particle[] = [];

    for (let i = 0; i < COUNT; i++) {
      // 1) Initial petal heart position (relative px around origin)
      const ha = (i * 2.3999632) % (Math.PI * 2);
      const hFill = Math.sqrt((i + 1) / COUNT);
      const [hpx, hpy] = heartPoint(ha, hFill * 0.98);

      // 2) Full-viewport lush petal border leaving clean horizontal center corridor for `firstLine`
      const side = i % 4;
      let fx = 0.5;
      let fy = 0.5;
      if (side === 0) {
        fx = 0.005 + rand() * 0.99;
        fy = 0.005 + Math.pow(rand(), 1.15) * 0.3;
      } else if (side === 1) {
        fx = 0.005 + rand() * 0.99;
        fy = 0.995 - Math.pow(rand(), 1.15) * 0.3;
      } else if (side === 2) {
        fx = 0.005 + Math.pow(rand(), 1.15) * 0.25;
        fy = 0.02 + rand() * 0.96;
      } else {
        fx = 0.995 - Math.pow(rand(), 1.15) * 0.25;
        fy = 0.02 + rand() * 0.96;
      }

      // 3) Overflowing curved left & right sparkling petal wreath framing dusty-rose "Happy Birthday / Always You" band
      const isLeftArc = i % 2 === 0;
      const arcAngle = (rand() - 0.5) * Math.PI * 0.92;
      const arcRadiusX = 0.21 + rand() * 0.11;
      const arcRadiusY = 0.35 + rand() * 0.1;
      const bx = isLeftArc
        ? 0.5 - Math.cos(arcAngle) * arcRadiusX - rand() * 0.06
        : 0.5 + Math.cos(arcAngle) * arcRadiusX + rand() * 0.06;
      const by = 0.5 + Math.sin(arcAngle) * arcRadiusY;

      // 4) Final ULTRA-FULL lush heart-shaped blossom canopy (larger airy petals, crisp V-cleft!)
      const ta = (i * 2.3999632 + rand() * 0.14) % (Math.PI * 2);
      const tFill = 0.06 + Math.pow(rand(), 0.5) * 0.99;
      const [tpx, tpy] = heartPoint(ta, tFill);
      let tx = tpx * 13.5 + (rand() - 0.5) * 16;
      let ty = tpy * 12.6 + (rand() - 0.5) * 16;
      if (ty < -70 && Math.abs(tx) < 20) {
        tx += tx < 0 ? -22 : 22;
      }

      const burstAng = Math.atan2(hpy, hpx) + (rand() - 0.5) * 0.65;
      const burstSpd = 260 + rand() * 680;
      const shapeOffset = rand() < 0.65 ? 0 : 1;
      const roll = rand();
      const sIdx = roll < 0.12 ? 5 : roll < 0.32 ? 4 : roll < 0.58 ? 2 : roll < 0.82 ? 1 : 0;

      particles.push({
        hx: hpx * 6.6,
        hy: hpy * 6.2,
        vx: Math.cos(burstAng) * burstSpd,
        vy: Math.sin(burstAng) * burstSpd,
        fx,
        fy,
        bx,
        by,
        tx,
        ty,
        size: 37 + rand() * 27,
        rot: rand() * Math.PI * 2,
        vrot: (rand() - 0.5) * 2.2,
        tilt: rand() * 0.62,
        vtilt: 0.9 + rand() * 1.4,
        spriteIdx: (sIdx + shapeOffset * 6 + Math.floor(rand() * 2) * 6) % sprites.length,
        lightSpriteIdx: (i * 5) % lightSprites.length,
        alpha: 0.72 + rand() * 0.22,
        phase: rand() * Math.PI * 2,
        x: 0,
        y: 0,
        ox: 0,
        oy: 0,
        svx: 0,
        svy: 0,
        hoverAmt: 0,
      });
    }

    // Lush 380-petal translucent frosted-glass back cushion sitting BEHIND dark-brown mahogany twigs
    const backRng = makeRng(88421);
    const backPetals: BackPetal[] = Array.from({ length: BACK_COUNT }, (_, i) => {
      const a = (i * 2.3999632 + backRng() * 0.18) % (Math.PI * 2);
      const fill = 0.05 + Math.pow(backRng(), 0.48) * 0.99;
      const [cpx, cpy] = heartPoint(a, fill);
      let tx = cpx * 13.2 + (backRng() - 0.5) * 20;
      let ty = cpy * 12.3 + (backRng() - 0.5) * 20;
      if (ty < -70 && Math.abs(tx) < 20) {
        tx += tx < 0 ? -22 : 22;
      }
      return {
        tx,
        ty,
        size: 34 + backRng() * 24,
        rot: backRng() * Math.PI * 2,
        tilt: backRng() * 0.55,
        spriteIdx: (Math.floor(backRng() * 5) + Math.floor(backRng() * 2) * 6) % sprites.length,
        alpha: 0.62 + backRng() * 0.24,
        phase: backRng() * Math.PI * 2,
        ox: 0,
        oy: 0,
        svx: 0,
        svy: 0,
        hoverAmt: 0,
      };
    });

    // Global window pointer/touch listener so petals react EVERYWHERE while buttons stay clickable!
    let pointerX = -9999;
    let pointerY = -9999;
    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) {
        pointerX = touch.clientX;
        pointerY = touch.clientY;
      }
    };
    const onPointerClear = () => {
      pointerX = -9999;
      pointerY = -9999;
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerleave', onPointerClear);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onPointerClear);
    window.addEventListener('blur', onPointerClear);

    // Gentle continuous drifting falling petals once tree is blossomed (larger & slower, cursor-reactive!)
    const falling = Array.from({ length: isCoarseOrCompact ? 24 : 36 }, (_, i) => ({
      rx: (rand() - 0.5) * 410,
      y: rand(),
      vy: 0.024 + rand() * 0.042,
      rot: rand() * Math.PI * 2,
      vrot: (rand() - 0.5) * 1.25,
      size: 29 + rand() * 23,
      spriteIdx: (i * 3) % sprites.length,
      ox: 0,
      oy: 0,
      svx: 0,
      svy: 0,
      hoverAmt: 0,
    }));

    const startTime = jumpToTree ? performance.now() - 19600 : (impactAt ?? performance.now());
    let rafId = 0;
    let lastFrameNow = performance.now();

    // Cache rich botanical branch layer so always-live breathing petals stay silky 60fps!
    const branchCache = document.createElement('canvas');
    let cachedKey = '';
    let lastBranchesKey = '';
    let cachedBranches: Branch[] = [];

    const fireMilestone = (name: 'firstLine' | 'band' | 'morph' | 'tree') => {
      if (!milestonesRef.current.has(name)) {
        milestonesRef.current.add(name);
        onMilestoneRef.current?.(name);
      }
    };

    const render = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, isCoarseOrCompact ? 1.2 : 1.5);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Fast direct-matrix petal blit (zero save/restore overhead!)
      const drawP = (
        targetCtx: CanvasRenderingContext2D,
        img: HTMLCanvasElement,
        x: number,
        y: number,
        size: number,
        rot: number,
        tilt: number,
        alpha: number,
      ) => {
        if (alpha <= 0.015) return;
        const scaleY = Math.max(0.38, Math.abs(Math.cos(tilt)));
        const c = Math.cos(rot);
        const s = Math.sin(rot);
        targetCtx.setTransform(
          c * dpr,
          s * dpr,
          -s * scaleY * dpr,
          c * scaleY * dpr,
          x * dpr,
          y * dpr,
        );
        targetCtx.globalAlpha = alpha > 1 ? 1 : alpha;
        targetCtx.drawImage(img, -size * 0.5, -size * 0.5, size, size);
      };

      const t = Math.max(0, (now - startTime) / 1000);

      if (t >= 1.15) fireMilestone('firstLine');
      if (t >= 6.0) fireMilestone('band');
      if (t >= 11.95) fireMilestone('morph');
      if (t >= 18.8) fireMilestone('tree');

      const heartCx = w * 0.5;
      const heartCy = h * 0.28;
      const isDesktop = w >= 768;
      const treeScale = Math.min(1.06, Math.max(0.62, Math.min(w / 1060, h / 720)));
      const glideT = easeInOutCubic((t - 17.6) / 1.8);
      const treeCx = lerp(w * 0.5, isDesktop ? w * 0.64 : w * 0.5, glideT);
      const canopyCy = h - 446 * treeScale;

      const dt = Math.min(0.05, Math.max(0.008, (now - lastFrameNow) / 1000));
      lastFrameNow = now;
      const pull = 1 - Math.exp(-5.4 * dt);
      const damp = Math.exp(-5.8 * dt);
      const hoverLerp = 1 - Math.exp(-8.5 * dt);
      const radius = 178;

      const stepSpring = (
        obj: { ox: number; oy: number; svx: number; svy: number; hoverAmt: number },
        baseX: number,
        baseY: number,
        strength: number,
      ) => {
        const mdx = baseX + obj.ox - pointerX;
        const mdy = baseY + obj.oy - pointerY;
        let targetHover = 0;
        if (Math.abs(mdx) < radius && Math.abs(mdy) < radius) {
          const mdist = Math.hypot(mdx, mdy);
          if (mdist < radius && mdist > 0.1) {
            const norm = 1 - mdist / radius;
            // Smooth quadratic falloff with stronger, livelier push & bloom near cursor!
            const smoothPush = norm * norm * strength * dt;
            obj.svx += (mdx / mdist) * smoothPush;
            obj.svy += (mdy / mdist) * smoothPush;
            targetHover = norm * norm;
          }
        }
        obj.hoverAmt += (targetHover - obj.hoverAmt) * hoverLerp;
        obj.svx *= damp;
        obj.svy *= damp;
        obj.ox += -obj.ox * pull + obj.svx * dt * 8.2;
        obj.oy += -obj.oy * pull + obj.svy * dt * 8.2;
        // Soft radial clamp so petals sweep wide gracefully without teleporting
        const disp = Math.hypot(obj.ox, obj.oy);
        if (disp > 108) {
          const s = 108 / disp;
          obj.ox *= s;
          obj.oy *= s;
        }
      };

      // ─── INTERACTIVE SETTLED TREE (`t >= 19.5`): ALWAYS gently swaying in spring breeze + silky zoom-bloom cursor scatter! ───
      if (t >= 19.5) {
        const key = `${cw}x${ch}:${treeCx.toFixed(1)}`;
        if (cachedKey !== key) {
          cachedKey = key;
          branchCache.width = cw;
          branchCache.height = ch;
          const bctx = branchCache.getContext('2d');
          if (bctx) {
            bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            bctx.clearRect(0, 0, w, h);
            drawHeartGlow(bctx, treeCx, canopyCy, treeScale, 0.34);
            drawGroundShadow(bctx, treeCx, h, treeScale, 0.96);
            const settledBranches = buildTreeBranches(treeCx, h, treeScale);
            bctx.globalAlpha = 0.98;
            for (const b of settledBranches) drawBranch(bctx, b, 1);
            bctx.globalAlpha = 1;
          }
        }

        // 1) Back cushion: 380 larger frosted-glass petals softly breathing behind twigs
        for (let i = 0; i < backPetals.length; i++) {
          const bp = backPetals[i];
          const windX = Math.sin(t * 0.85 + bp.phase) * 3.8 + Math.sin(t * 0.42 + bp.ty * 0.025) * 2.1;
          const windY = Math.cos(t * 0.72 + bp.phase * 1.15) * 2.8;
          const baseX = treeCx + bp.tx * treeScale + windX;
          const baseY = canopyCy + bp.ty * treeScale + windY;
          stepSpring(bp, baseX, baseY, 760);
          const zoomBoost = 1 + bp.hoverAmt * 0.4;
          drawP(
            ctx,
            sprites[bp.spriteIdx],
            baseX + bp.ox,
            baseY + bp.oy,
            bp.size * treeScale * 1.26 * zoomBoost,
            bp.rot + Math.sin(t * 0.88 + bp.phase) * 0.09 + (bp.ox + bp.oy) * 0.008,
            bp.tilt,
            bp.alpha,
          );
        }

        // 2) Crisp layered botanical mahogany trunk, roots & twigs
        ctx.globalAlpha = 1;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(branchCache, 0, 0);

        // 3) Foreground: 640 crisp large frosted-glass petals gently rustling + richer zoom-bloom under cursor!
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const windX = Math.sin(t * 0.96 + p.phase) * 4.5 + Math.sin(t * 0.48 + p.ty * 0.022) * 2.6;
          const windY = Math.cos(t * 0.8 + p.phase * 1.25) * 3.4;
          const baseX = treeCx + p.tx * treeScale + windX;
          const baseY = canopyCy + p.ty * treeScale + windY;
          stepSpring(p, baseX, baseY, 960);
          const zoomBoost = 1 + p.hoverAmt * 0.48;
          drawP(
            ctx,
            sprites[p.spriteIdx],
            baseX + p.ox,
            baseY + p.oy,
            p.size * treeScale * 1.32 * zoomBoost,
            p.rot + 0.85 + Math.sin(t * 0.98 + p.phase) * 0.11 + (p.ox - p.oy) * 0.01,
            p.tilt * 0.65,
            p.alpha * 0.9,
          );
        }

        // 4) Gentle falling blossom petals (bigger & livelier cursor scatter!)
        for (const f of falling) {
          const fy = (f.y + (t - 16.9) * f.vy) % 1.05;
          const baseX = treeCx + f.rx * treeScale + Math.sin(t * 1.45 + f.rot) * 22;
          const baseY = canopyCy + 110 * treeScale + fy * (h - canopyCy);
          stepSpring(f, baseX, baseY, 720);
          const py = baseY + f.oy;
          if (py < h + 28) {
            const zoomBoost = 1 + f.hoverAmt * 0.42;
            drawP(
              ctx,
              sprites[f.spriteIdx],
              baseX + f.ox,
              py,
              f.size * treeScale * 1.28 * zoomBoost,
              f.rot + t * f.vrot + (f.ox - f.oy) * 0.015,
              0.36,
              0.88,
            );
          }
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = 1;

        if (!readyFiredRef.current) {
          readyFiredRef.current = true;
          onTreeReadyRef.current();
        }
        rafId = requestAnimationFrame(render);
        return;
      }

      // ─── LAYER 1: Dusty-rose iris -> full-width band (#b46b7e) holding calmly like the video ───
      if (t >= 6.0 && t <= 13.45) {
        const irisOpen = easeOutCubic((t - 6.0) / 1.15);
        const bandFadeOut = t > 12.0 ? 1 - easeInOutCubic((t - 12.0) / 1.35) : 1;
        const bandH = Math.min(h * 0.72, 620);
        const bandTop = (h - bandH) * 0.5;

        ctx.save();
        ctx.globalAlpha = bandFadeOut;
        if (t < 7.15) {
          const maxR = Math.hypot(w * 0.55, bandH * 0.65);
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.5, Math.max(1, irisOpen * maxR), 0, Math.PI * 2);
          ctx.clip();
        }
        const bandGrad = ctx.createLinearGradient(0, bandTop, 0, bandTop + bandH);
        bandGrad.addColorStop(0, '#ba707e');
        bandGrad.addColorStop(0.5, '#b26574');
        bandGrad.addColorStop(1, '#a95c6b');
        ctx.fillStyle = bandGrad;
        ctx.fillRect(0, bandTop, w, bandH);
        ctx.restore();
      }

      // ─── LAYER 2: Soft heart glow + liquid-smooth realistic 4-second botanical tree growth ───
      if (t >= 12.6) {
        const glowAlpha = easeOutCubic((t - 15.6) / 1.4) * 0.34;
        if (glowAlpha > 0.01) {
          drawHeartGlow(ctx, treeCx, canopyCy, treeScale, glowAlpha);
        }
        drawGroundShadow(ctx, treeCx, h, treeScale, easeOutCubic((t - 12.6) / 1.4) * 0.85);

        const treeGrow = easeInOutCubic((t - 12.6) / 4.0);
        const bKey = `${w}x${h}:${treeCx.toFixed(1)}`;
        if (lastBranchesKey !== bKey) {
          lastBranchesKey = bKey;
          cachedBranches = buildTreeBranches(treeCx, h, treeScale);
        }
        for (const b of cachedBranches) {
          const startAt = b.level === 0 ? 0 : b.level === 1 ? 0.22 : b.level === 2 ? 0.44 : 0.62;
          const span = b.level === 0 ? 0.36 : 0.34;
          const bp = Math.min(1, Math.max(0, (treeGrow - startAt) / span));
          drawBranch(ctx, b, easeOutCubic(bp));
        }
      }

      // ─── LAYER 3: Unified lush LARGER glassy watercolor petals morphing smoothly & swiftly onto the tree! ───
      const explodeP = easeOutCubic(Math.min(1, t / 1.75));
      const toBandP = easeInOutCubic(Math.max(0, Math.min(1, (t - 6.1) / 1.25)));
      const backToFrameP = easeInOutCubic(Math.max(0, Math.min(1, (t - 11.9) / 1.15)));
      const swarmToTreeP = easeInOutCubic(Math.max(0, Math.min(1, (t - 15.75) / 1.65)));
      const useLightSprites = t > 6.4 && t < 12.45;

      // Soft warm flash burst right at arrow impact
      if (t < 0.78) {
        const fa = (1 - t / 0.78) * 0.56;
        ctx.globalAlpha = fa;
        ctx.fillStyle = '#ffe9d2';
        ctx.beginPath();
        ctx.arc(heartCx, heartCy, 66 + t * 300, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const driftX = Math.sin(t * 1.15 + p.phase) * 7;
        const driftY = Math.cos(t * 0.95 + p.phase * 1.3) * 6;

        const startX = heartCx + p.hx;
        const startY = heartCy + p.hy;
        const frameX = p.fx * w + driftX;
        const frameY = p.fy * h + driftY;

        const arcOut = t < 1.85 ? Math.sin(explodeP * Math.PI) * 0.14 : 0;
        let px = lerp(startX, frameX, explodeP) + p.vx * arcOut;
        let py = lerp(startY, frameY, explodeP) + p.vy * arcOut;

        if (toBandP > 0) {
          const bandX = p.bx * w + driftX * 0.5;
          const bandY = p.by * h + driftY * 0.5;
          px = lerp(px, bandX, toBandP);
          py = lerp(py, bandY, toBandP);
        }

        if (backToFrameP > 0) {
          px = lerp(px, frameX, backToFrameP);
          py = lerp(py, frameY, backToFrameP);
        }

        if (swarmToTreeP > 0) {
          const stagger = (i % 14) * 0.024;
          const localSwarm = easeInOutCubic(Math.max(0, Math.min(1, (t - 15.75 - stagger) / 1.32)));
          const canopyBreeze = Math.sin(t * 0.96 + p.phase) * 4.2 + Math.sin(t * 0.48 + p.ty * 0.022) * 2.2;
          const finalX = treeCx + p.tx * treeScale + canopyBreeze;
          const finalY = canopyCy + p.ty * treeScale + Math.cos(t * 0.8 + p.phase * 1.25) * 3.0;
          const swirl = Math.sin(localSwarm * Math.PI) * (i % 2 === 0 ? 52 : -52);
          px = lerp(px, finalX, localSwarm) + swirl;
          py = lerp(py, finalY, localSwarm) - Math.sin(localSwarm * Math.PI) * 28;
        }

        // Apply stronger silky quadratic cursor repulsion + zoom-bloom EVERYWHERE petals appear!
        stepSpring(p, px, py, 860);

        const zoomBoost = 1 + p.hoverAmt * 0.46;
        // Larger, lush, cute glassy petals right after arrow burst & framing!
        const scaleSize =
          (useLightSprites
            ? p.size * 1.28
            : swarmToTreeP > 0.5
              ? p.size * treeScale * 1.32
              : p.size * 1.48) * zoomBoost;
        const rot = p.rot + t * p.vrot * (swarmToTreeP > 0.8 ? 0.06 : 0.28) + (p.ox - p.oy) * 0.012;
        const tilt = p.tilt + Math.sin(t * p.vtilt + p.phase) * 0.18;
        const img = useLightSprites ? lightSprites[p.lightSpriteIdx] : sprites[p.spriteIdx];
        drawP(ctx, img, px + p.ox, py + p.oy, scaleSize, rot, tilt, p.alpha);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;

      // ─── LAYER 4: Gentle falling blossom petals drifting beside the trunk (cursor-reactive!) ───
      if (t > 16.9) {
        const fallAlpha = Math.min(0.88, (t - 16.9) * 0.9);
        for (const f of falling) {
          const fy = (f.y + (t - 16.9) * f.vy) % 1.05;
          const baseX = treeCx + f.rx * treeScale + Math.sin(t * 1.45 + f.rot) * 22;
          const baseY = canopyCy + 110 * treeScale + fy * (h - canopyCy);
          stepSpring(f, baseX, baseY, 720);
          const py = baseY + f.oy;
          if (py < h + 28) {
            const zoomBoost = 1 + f.hoverAmt * 0.42;
            drawP(ctx, sprites[f.spriteIdx], baseX + f.ox, py, f.size * treeScale * 1.28 * zoomBoost, f.rot + t * f.vrot + (f.ox - f.oy) * 0.015, 0.36, fallAlpha);
          }
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = 1;
      }

      // Typography & calligraphic underline now render as silky 60fps GPU-composited HTML/SVG overlays in ArrowRoom!
      if (t >= 19.1 && !readyFiredRef.current) {
        readyFiredRef.current = true;
        onTreeReadyRef.current();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerClear);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onPointerClear);
      window.removeEventListener('blur', onPointerClear);
    };
  }, [impactAt, jumpToTree]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-20"
      aria-label="Swirling rose petals explode from the heart, frame your message, and gather into a blossoming heart tree"
    />
  );
}
