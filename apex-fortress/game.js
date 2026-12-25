/* ===========================================================
   قلعة أپيكس — إعدادات اللعبة والرياضيات الأيزومترية
   =========================================================== */
const ISO = { W: 128, H: 64 };          // مقاس البلاطة الأيزومترية (2:1)
const HW = ISO.W / 2, HH = ISO.H / 2;   // نصف العرض ونصف الارتفاع

const MAP = {
  cols: 12,          // مساحة البناء
  rows: 12,
  ring: 3            // حلقة الغابة والصخور حوالين مساحة البناء
};

/* بلاطة (col,row) -> إحداثيات عالم اللعبة */
function tileToWorld(c, r) {
  return { x: (c - r) * HW, y: (c + r) * HH };
}
/* إحداثيات عالم اللعبة -> بلاطة (كسرية) */
function worldToTile(x, y) {
  const a = x / HW, b = y / HH;
  return { c: (a + b) / 2, r: (b - a) / 2 };
}

/* تعريفات المباني: المقاس والاسم والملف الفني */
const BUILDINGS = {
  townhall: { key: 'townhall', cols: 3, rows: 3, name: 'البيت الرئيسي', height: 250 },
  mine:     { key: 'mine',     cols: 2, rows: 2, name: 'منجم الذهب',   height: 180 },
  wall:     { key: 'wall',     cols: 1, rows: 1, name: 'سور حجري',     height: 110 },
  cannon:   { key: 'cannon',   cols: 2, rows: 2, name: 'برج الدفاع',   height: 210 }
};

const PALETTE = {
  grassA: '#6fae52',
  grassB: '#4f8b38',
  grassC: '#8ec96a',
  grassDark: '#35672a',
  dirt: '#8a6b45',
  stone: '#9d968a',
  stoneDark: '#5f5a52',
  stoneLight: '#c8c2b4',
  wood: '#8a5a32',
  woodDark: '#5b3a1f',
  woodLight: '#b07c47',
  roof: '#c0392b',
  roofDark: '#8e2318',
  roofLight: '#e0574a',
  water: '#3f9fd6',
  waterDeep: '#1f6b9c',
  gold: '#f5c542'
};


/* ===========================================================
   المرحلة ٢: الاقتصاد والترقية
   =========================================================== */
const ECONOMY = {
  startCoins: 900,
  maxLevel: 3,
  // إنتاج المنجم
  mine: {
    interval: l => 7200 - (l - 1) * 1400,   // كل كام مللي ثانية
    value:    l => 25 + (l - 1) * 20,       // قيمة الباكيت
    cap:      l => 3 + l                    // أقصى باكيتات متجمعة
  }
};

const UPGRADE = {
  townhall: { cost: l => 350 + 300 * l, dur: l => 9000 + 4000 * l, power: l => 120 + 80 * l },
  mine:     { cost: l => 150 + 150 * l, dur: l => 6000 + 3000 * l, power: l => 40 + 30 * l },
  cannon:   { cost: l => 250 + 250 * l, dur: l => 8000 + 3500 * l, power: l => 90 + 60 * l },
  wall:     { cost: l => 60 + 60 * l,   dur: l => 4000 + 2000 * l, power: l => 20 + 15 * l }
};
/* ===========================================================
   art.js — كل الرسم بيتم بالكود (مفيش صور جاهزة)
   دهب، حجر، خشب، عشب، مياه… كله مرسوم بإضاءة وظلال
   =========================================================== */
const Art = (function () {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rint = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* ---------- أدوات لون ---------- */
  function toRgb(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function clamp(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }
  function rgbStr(c) { return 'rgb(' + clamp(c[0]) + ',' + clamp(c[1]) + ',' + clamp(c[2]) + ')'; }
  function shade(hex, p) {                       // p<0 تغميق، p>0 تفتيح
    const c = toRgb(hex), t = p < 0 ? 0 : 255, k = Math.abs(p);
    return rgbStr([c[0] + (t - c[0]) * k, c[1] + (t - c[1]) * k, c[2] + (t - c[2]) * k]);
  }
  function mix(a, b, k) {
    const x = toRgb(a), y = toRgb(b);
    return rgbStr([x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k]);
  }
  function alpha(hex, a) { const c = toRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  function cv(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  function diamond(ctx, cx, cy, hw, hh) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - hh); ctx.lineTo(cx + hw, cy);
    ctx.lineTo(cx, cy + hh); ctx.lineTo(cx - hw, cy);
    ctx.closePath();
  }
  function poly(ctx, pts) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }

  /* ---------- تفاصيل العشب ---------- */
  function blade(ctx, x, y, len, color, lean) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * 0.4, y - len * 0.6, x + lean, y - len);
    ctx.stroke();
  }

  function paintGrassTile(ctx, cx, cy, hw, hh, tone) {
    const base = mix(PALETTE.grassA, PALETTE.grassB, tone * 0.22);
    diamond(ctx, cx, cy, hw + 1.5, hh + 1.5);
    ctx.fillStyle = base; ctx.fill();

    // تدرّج إضاءة من فوق شمال
    const g = ctx.createLinearGradient(cx - hw, cy - hh, cx + hw, cy + hh);
    g.addColorStop(0, 'rgba(255,255,220,0.10)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.0)');
    g.addColorStop(1, 'rgba(0,40,0,0.13)');
    ctx.fillStyle = g; ctx.fill();

    ctx.save(); diamond(ctx, cx, cy, hw + 1.5, hh + 1.5); ctx.clip();

    // رشّة عشب
    const n = 34;
    for (let i = 0; i < n; i++) {
      const px = cx + rnd(-hw, hw), py = cy + rnd(-hh, hh);
      if (Math.abs(px - cx) / hw + Math.abs(py - cy) / hh > 0.95) continue;
      const c = Math.random() < 0.42 ? PALETTE.grassC : (Math.random() < 0.5 ? PALETTE.grassB : PALETTE.grassDark);
      blade(ctx, px, py, rnd(3, 8), alpha(c, rnd(0.35, 0.8)), rnd(-2.5, 2.5));
    }
    // زهرات صغيرة
    if (Math.random() < 0.3) {
      const px = cx + rnd(-hw * 0.7, hw * 0.7), py = cy + rnd(-hh * 0.7, hh * 0.7);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = pick(['#fff7d6', '#ffe07a', '#f3f0ff']);
        ctx.beginPath(); ctx.arc(px + rnd(-5, 5), py + rnd(-3, 3), rnd(1.1, 1.9), 0, 6.3); ctx.fill();
      }
    }
    // حصوة
    if (Math.random() < 0.16) {
      const px = cx + rnd(-hw * 0.6, hw * 0.6), py = cy + rnd(-hh * 0.6, hh * 0.6);
      ctx.fillStyle = alpha('#b9b3a5', 0.9);
      ctx.beginPath(); ctx.ellipse(px, py, rnd(2, 4), rnd(1.2, 2.2), 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(px + 1, py + 1.5, rnd(2, 3.4), rnd(1, 1.6), 0, 0, 6.3); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- الصخر (وش الجرف) ---------- */
  function rockFace(ctx, p1, p2, h) {
    const pts = [p1, p2, [p2[0], p2[1] + h], [p1[0], p1[1] + h]];
    const topMin = Math.min(p1[1], p2[1]), botMax = Math.max(p1[1], p2[1]) + h;
    poly(ctx, pts);
    const g = ctx.createLinearGradient(0, topMin, 0, botMax);
    g.addColorStop(0, '#c2b49a'); g.addColorStop(0.18, '#a4967c');
    g.addColorStop(0.6, '#7d715f'); g.addColorStop(1, '#4e463c');
    ctx.fillStyle = g; ctx.fill();

    ctx.save(); poly(ctx, pts); ctx.clip();
    // طبقات موازية لحرف الأرضية
    const n = 8;
    for (let i = 1; i <= n; i++) {
      const t = (h / n) * i + rnd(-2, 2);
      ctx.strokeStyle = alpha(i % 2 ? '#3a322a' : '#e2d3b6', rnd(0.14, 0.34));
      ctx.lineWidth = rnd(1.2, 2.6);
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1] + t);
      ctx.lineTo(p2[0], p2[1] + t);
      ctx.stroke();
    }
    // شقوق رأسية
    for (let i = 0; i < 16; i++) {
      const u = Math.random();
      const bx = p1[0] + (p2[0] - p1[0]) * u;
      const by = p1[1] + (p2[1] - p1[1]) * u;
      const d = rnd(h * 0.25, h * 0.95);
      ctx.strokeStyle = alpha('#241f1a', rnd(0.2, 0.5)); ctx.lineWidth = rnd(1, 2.2);
      ctx.beginPath(); ctx.moveTo(bx, by + rnd(2, 12));
      ctx.quadraticCurveTo(bx + rnd(-6, 6), by + d * 0.6, bx + rnd(-10, 10), by + d);
      ctx.stroke();
    }
    // حصى ولمعة
    for (let i = 0; i < 40; i++) {
      const u = Math.random();
      const bx = p1[0] + (p2[0] - p1[0]) * u, by = p1[1] + (p2[1] - p1[1]) * u + rnd(4, h - 6);
      ctx.fillStyle = alpha(Math.random() < 0.5 ? '#d8cbb0' : '#2f2822', rnd(0.08, 0.28));
      ctx.beginPath(); ctx.ellipse(bx, by, rnd(2, 7), rnd(1.5, 4), 0, 0, 6.3); ctx.fill();
    }
    // عشب متدلي على الحرف
    for (let i = 0; i < 26; i++) {
      const u = Math.random();
      const bx = p1[0] + (p2[0] - p1[0]) * u, by = p1[1] + (p2[1] - p1[1]) * u;
      blade(ctx, bx, by + 1, rnd(5, 14), alpha(PALETTE.grassDark, rnd(0.45, 0.9)), rnd(-3, 3));
    }
    ctx.restore();

    // ظل أسفل حرف الأرضية مباشرة
    ctx.strokeStyle = 'rgba(12,24,12,0.45)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(p1[0], p1[1] + 2); ctx.lineTo(p2[0], p2[1] + 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,235,0.18)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p1[0], p1[1] + 6); ctx.lineTo(p2[0], p2[1] + 6); ctx.stroke();
  }

  /* ===========================================================
     الأرضية الكاملة: هضبة عشب + جرف صخري + بركة وشلال
     =========================================================== */
  function paintGround(cols, rows, ring) {
    const halfW = (cols + 2 * ring) * HW;
    const topY = -(2 * ring + 1) * HH;
    const botY = (2 * (cols - 1 + ring) + 1) * HH;
    const midY = (topY + botY) / 2;
    const skirt = 124;
    const W = Math.ceil(halfW * 2) + 8;
    const H = Math.ceil(botY - topY) + skirt + 8;
    const c = cv(W, H), ctx = c.getContext('2d');
    const X = x => x + halfW + 4;
    const Y = y => y - topY + 4;

    for (let col = -ring; col < cols + ring; col++) {
      for (let row = -ring; row < rows + ring; row++) {
        const w = tileToWorld(col, row);
        paintGrassTile(ctx, X(w.x), Y(w.y), HW, HH, Math.random());
      }
    }

    ctx.save();
    diamond(ctx, X(0), Y(midY), halfW, (botY - topY) / 2);
    ctx.clip();
    for (let i = 0; i < 52; i++) {
      const px = X(rnd(-halfW, halfW)), py = Y(rnd(topY, botY)), r = rnd(60, 250);
      const g2 = ctx.createRadialGradient(px, py, 0, px, py, r);
      const dark = Math.random() < 0.5;
      g2.addColorStop(0, dark ? 'rgba(24,66,28,0.15)' : 'rgba(205,240,160,0.11)');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.3); ctx.fill();
    }
    const vg = ctx.createRadialGradient(X(0), Y(midY), halfW * 0.42, X(0), Y(midY), halfW * 0.98);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,30,14,0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    const L = [X(-halfW), Y(midY)], B = [X(0), Y(botY)], R = [X(halfW), Y(midY)];
    rockFace(ctx, [L[0], L[1]], [B[0], B[1]], skirt);
    rockFace(ctx, [B[0], B[1]], [R[0], R[1]], skirt);

    const pond = { x: -halfW * 0.52, y: midY + halfW * 0.157 };
    const prx = 176, pry = 70;
    ctx.save();
    ctx.fillStyle = '#a48c5c';
    ctx.beginPath(); ctx.ellipse(X(pond.x), Y(pond.y), prx + 15, pry + 10, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(206,186,140,0.9)';
    ctx.beginPath(); ctx.ellipse(X(pond.x), Y(pond.y), prx + 7, pry + 5, 0, 0, 6.3); ctx.fill();
    const wg = ctx.createLinearGradient(X(pond.x) - prx, Y(pond.y) - pry, X(pond.x) + prx, Y(pond.y) + pry);
    wg.addColorStop(0, '#7fd0ee'); wg.addColorStop(0.45, '#2f8fc4'); wg.addColorStop(1, '#17567f');
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.ellipse(X(pond.x), Y(pond.y), prx, pry, 0, 0, 6.3); ctx.fill();
    ctx.restore();

    const edgePt = { x: -halfW * 0.30, y: midY + halfW * 0.35 };
    ctx.save();
    diamond(ctx, X(0), Y(midY), halfW, (botY - topY) / 2);
    ctx.clip();
    ctx.lineCap = 'round';
    const streamPath = () => {
      ctx.beginPath();
      ctx.moveTo(X(pond.x + 30), Y(pond.y + 26));
      ctx.quadraticCurveTo(X((pond.x + edgePt.x) / 2 + 26), Y(pond.y + 74),
        X(pond.x + (edgePt.x - pond.x) * 0.9), Y(pond.y + (edgePt.y - pond.y) * 0.9));
    };
    streamPath(); ctx.strokeStyle = '#1d5c85'; ctx.lineWidth = 52; ctx.stroke();
    streamPath(); ctx.strokeStyle = '#3f9fd6'; ctx.lineWidth = 44; ctx.stroke();
    streamPath(); ctx.strokeStyle = '#79c9ea'; ctx.lineWidth = 26; ctx.stroke();
    streamPath(); ctx.strokeStyle = 'rgba(225,250,255,0.55)'; ctx.lineWidth = 9; ctx.stroke();
    ctx.restore();
    // فوهة الشلال
    ctx.fillStyle = 'rgba(232,251,255,0.9)';
    ctx.beginPath(); ctx.ellipse(X(edgePt.x), Y(edgePt.y) - 4, 46, 16, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(150,215,240,0.75)';
    ctx.beginPath(); ctx.ellipse(X(edgePt.x), Y(edgePt.y) + 4, 40, 12, 0, 0, 6.3); ctx.fill();

    for (let i = 0; i < 22; i++) {
      const a = rnd(0, 6.3), rr = Math.random();
      const px = X(pond.x) + Math.cos(a) * prx * rr * 0.88;
      const py = Y(pond.y) + Math.sin(a) * pry * rr * 0.88;
      ctx.strokeStyle = 'rgba(225,250,255,' + rnd(0.15, 0.5) + ')';
      ctx.lineWidth = rnd(1, 2);
      ctx.beginPath(); ctx.moveTo(px - rnd(4, 11), py); ctx.lineTo(px + rnd(4, 11), py); ctx.stroke();
    }

    const fallX = X(edgePt.x), fallY = Y(edgePt.y);
    ctx.save();
    ctx.fillStyle = 'rgba(30,58,46,0.85)';
    ctx.beginPath();
    ctx.moveTo(fallX - 40, fallY - 6); ctx.lineTo(fallX + 38, fallY + 14);
    ctx.lineTo(fallX + 34, fallY + skirt + 10); ctx.lineTo(fallX - 38, fallY + skirt - 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(205,245,255,0.9)';
    ctx.beginPath(); ctx.ellipse(fallX, fallY + 3, 27, 10, 0, 0, 6.3); ctx.fill();
    ctx.restore();

    return { canvas: c, width: W, height: H, x0: -(halfW + 4), y0: topY - 4,
             pond, edgePt, skirt, midY, halfW };
  }

  /* ===========================================================
     أشجار وصخور وشجيرات
     =========================================================== */
  function makePine() {
    const W = 150, H = 235, c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, base = H - 8;
    // جذع
    ctx.fillStyle = '#5b3a20';
    ctx.beginPath(); ctx.moveTo(cx - 7, base); ctx.lineTo(cx + 7, base);
    ctx.lineTo(cx + 5, base - 54); ctx.lineTo(cx - 5, base - 54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.moveTo(cx + 1, base); ctx.lineTo(cx + 7, base);
    ctx.lineTo(cx + 5, base - 54); ctx.lineTo(cx + 1, base - 54); ctx.closePath(); ctx.fill();
    // طبقات الصنوبر
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const cy = base - 50 - i * 40;
      const w = 64 - i * 12, h = 62 - i * 7;
      const g = ctx.createLinearGradient(cx - w, cy - h, cx + w, cy);
      g.addColorStop(0, shade('#4e8f3a', 0.25)); g.addColorStop(0.5, '#3d7a2c'); g.addColorStop(1, '#1f4a1a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx, cy - h);
      ctx.quadraticCurveTo(cx + w * 0.55, cy - h * 0.3, cx + w, cy);
      ctx.quadraticCurveTo(cx + w * 0.3, cy + h * 0.18, cx, cy + h * 0.22);
      ctx.quadraticCurveTo(cx - w * 0.3, cy + h * 0.18, cx - w, cy);
      ctx.quadraticCurveTo(cx - w * 0.55, cy - h * 0.3, cx, cy - h);
      ctx.fill();
      // إضاءة على الحرف الشمال
      ctx.strokeStyle = 'rgba(190,240,150,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 3, cy - h + 6);
      ctx.quadraticCurveTo(cx - w * 0.6, cy - h * 0.25, cx - w * 0.85, cy - 3); ctx.stroke();
    }
    return c;
  }

  function makeTree() {
    const W = 205, H = 225, c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, base = H - 6;
    // جذع
    const tg = ctx.createLinearGradient(cx - 10, 0, cx + 12, 0);
    tg.addColorStop(0, '#9a6a3a'); tg.addColorStop(0.5, '#7a4f28'); tg.addColorStop(1, '#4e3018');
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.moveTo(cx - 12, base); ctx.lineTo(cx + 12, base);
    ctx.quadraticCurveTo(cx + 7, base - 50, cx + 5, base - 78);
    ctx.lineTo(cx - 5, base - 78);
    ctx.quadraticCurveTo(cx - 7, base - 50, cx - 12, base);
    ctx.fill();
    // فروع
    ctx.strokeStyle = '#5c3a1c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, base - 62); ctx.lineTo(cx - 34, base - 92); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, base - 66); ctx.lineTo(cx + 32, base - 96); ctx.stroke();
    // تاج: كتل متداخلة
    const blobs = [];
    for (let i = 0; i < 16; i++) {
      blobs.push({ x: cx + rnd(-62, 62), y: base - 120 + rnd(-44, 34), r: rnd(24, 40) });
    }
    blobs.sort((a, b) => a.y - b.y);
    blobs.forEach(b => {
      const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.45, b.r * 0.2, b.x, b.y, b.r);
      g.addColorStop(0, '#93cf63'); g.addColorStop(0.45, '#4f9636'); g.addColorStop(1, '#255c1e');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.3); ctx.fill();
    });
    // أوراق مفصّلة
    for (let i = 0; i < 220; i++) {
      const a = rnd(0, 6.3), r = rnd(20, 76);
      const px = cx + Math.cos(a) * r * 1.15, py = base - 118 + Math.sin(a) * r * 0.85;
      ctx.fillStyle = alpha(Math.random() < 0.4 ? '#b6e884' : (Math.random() < 0.5 ? '#63ab41' : '#2c6b23'), rnd(0.35, 0.9));
      ctx.beginPath(); ctx.ellipse(px, py, rnd(2, 4.4), rnd(1.4, 3), rnd(0, 3), 0, 6.3); ctx.fill();
    }
    return c;
  }

  function makeBush() {
    const W = 110, H = 88, c = cv(W, H), ctx = c.getContext('2d');
    for (let i = 0; i < 9; i++) {
      const bx = W / 2 + rnd(-28, 28), by = H - 18 + rnd(-16, 8), r = rnd(13, 22);
      const g = ctx.createRadialGradient(bx - r * 0.4, by - r * 0.5, r * 0.2, bx, by, r);
      g.addColorStop(0, '#a5d873'); g.addColorStop(0.5, '#549a37'); g.addColorStop(1, '#255c1e');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r, 0, 6.3); ctx.fill();
    }
    return c;
  }

  function makeRock(variant) {
    const W = 160, H = 130, c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, base = H - 10;
    const pts = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (Math.PI * i) / (n - 1);
      const rx = (variant ? 60 : 68) * (0.85 + Math.random() * 0.3);
      const ry = (variant ? 44 : 54) * (0.8 + Math.random() * 0.4);
      pts.push([cx + Math.cos(a) * rx, base + Math.sin(a) * ry]);
    }
    poly(ctx, pts);
    const g = ctx.createLinearGradient(cx - 60, base - 60, cx + 60, base);
    g.addColorStop(0, '#b9b2a3'); g.addColorStop(0.45, '#8b8578'); g.addColorStop(1, '#4f4a41');
    ctx.fillStyle = g; ctx.fill();
    // أوجه
    ctx.save(); poly(ctx, pts); ctx.clip();
    ctx.strokeStyle = 'rgba(40,36,30,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 30, base - 48); ctx.lineTo(cx - 6, base - 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 14, base - 50); ctx.lineTo(cx + 26, base - 10); ctx.stroke();
    // طحلب
    for (let i = 0; i < 26; i++) {
      const px = cx + rnd(-50, 50), py = base - rnd(20, 52);
      ctx.fillStyle = alpha('#5c9b3f', rnd(0.15, 0.5));
      ctx.beginPath(); ctx.ellipse(px, py, rnd(3, 9), rnd(2, 5), rnd(0, 3), 0, 6.3); ctx.fill();
    }
    ctx.restore();
    // لمعة
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx - 34, base - 40); ctx.quadraticCurveTo(cx - 14, base - 56, cx + 8, base - 50); ctx.stroke();
    return c;
  }

  /* ---------- ظل ناعم ---------- */
  function makeShadow() {
    const W = 200, H = 110, c = cv(W, H), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(W / 2, H / 2, 6, W / 2, H / 2, W / 2);
    g.addColorStop(0, 'rgba(10,26,10,0.55)');
    g.addColorStop(0.55, 'rgba(10,26,10,0.32)');
    g.addColorStop(1, 'rgba(10,26,10,0)');
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(1, 0.55); ctx.translate(-W / 2, -H / 2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    return c;
  }

  /* ---------- مياه متحركة (شلال) ---------- */
  function makeWaterfall() {
    const W = 110, H = 190, c = cv(W, H), ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(235,252,255,0.98)');
    g.addColorStop(0.25, 'rgba(150,220,245,0.92)');
    g.addColorStop(0.75, 'rgba(215,245,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0.96)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 120; i++) {
      const x = rnd(3, W - 3), y = rnd(0, H), len = rnd(14, 52);
      ctx.strokeStyle = 'rgba(255,255,255,' + rnd(0.2, 0.9) + ')';
      ctx.lineWidth = rnd(1, 4);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rnd(-4, 4), y + len); ctx.stroke();
    }
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = 'rgba(255,255,255,' + rnd(0.25, 0.85) + ')';
      ctx.beginPath();
      ctx.ellipse(rnd(2, W - 2), rnd(0, H), rnd(2, 9), rnd(2, 7), 0, 0, 6.3);
      ctx.fill();
    }
    const fade = ctx.createLinearGradient(0, 0, W, 0);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(0.14, 'rgba(0,0,0,1)');
    fade.addColorStop(0.86, 'rgba(0,0,0,1)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    return c;
  }


  /* ---------- عملة ذهبية ---------- */
  function makeCoin() {
    const S = 64, c = cv(S, S), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(S * 0.36, S * 0.32, 3, S / 2, S / 2, S / 2);
    g.addColorStop(0, '#fff3b8'); g.addColorStop(0.45, '#f5c542'); g.addColorStop(1, '#b47a12');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.44, 0, 6.3); ctx.fill();
    ctx.strokeStyle = '#8a5a0c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.44, 0, 6.3); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,220,0.85)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.33, 0, 6.3); ctx.stroke();
    // رمز
    ctx.fillStyle = '#a9750f';
    ctx.beginPath();
    ctx.moveTo(S / 2, S * 0.32); ctx.lineTo(S * 0.62, S / 2);
    ctx.lineTo(S / 2, S * 0.68); ctx.lineTo(S * 0.38, S / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,230,0.75)';
    ctx.beginPath(); ctx.ellipse(S * 0.38, S * 0.36, S * 0.1, S * 0.05, -0.6, 0, 6.3); ctx.fill();
    return c;
  }

  /* ---------- عامل صغير ---------- */
  function makeWorker() {
    const W = 46, H = 56, c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, base = H - 4;
    // رجلين
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(cx - 9, base - 14, 7, 14);
    ctx.fillRect(cx + 2, base - 14, 7, 14);
    // جسم
    const bg = ctx.createLinearGradient(cx - 12, base - 36, cx + 12, base - 14);
    bg.addColorStop(0, '#4f86c6'); bg.addColorStop(1, '#2b4f7d');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(cx - 11, base - 16); ctx.lineTo(cx + 11, base - 16);
    ctx.lineTo(cx + 9, base - 34); ctx.lineTo(cx - 9, base - 34); ctx.closePath(); ctx.fill();
    // ذراعين
    ctx.strokeStyle = '#e0b088'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 10, base - 30); ctx.lineTo(cx - 17, base - 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 10, base - 30); ctx.lineTo(cx + 16, base - 24); ctx.stroke();
    // راس
    ctx.fillStyle = '#e8bb8f';
    ctx.beginPath(); ctx.arc(cx, base - 42, 8.5, 0, 6.3); ctx.fill();
    // خوذة
    ctx.fillStyle = '#f2c53d';
    ctx.beginPath(); ctx.arc(cx, base - 44, 9.5, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 11, base - 44, 22, 3);
    // شاكوش
    ctx.save();
    ctx.translate(cx + 17, base - 26); ctx.rotate(-0.5);
    ctx.fillStyle = '#7a4f28'; ctx.fillRect(-2, -2, 4, 20);
    ctx.fillStyle = '#9aa3ac'; ctx.fillRect(-8, -8, 16, 8);
    ctx.fillStyle = '#cfd6dd'; ctx.fillRect(-8, -8, 16, 3);
    ctx.restore();
    return c;
  }

  /* ---------- شرارة ---------- */
  function makeSpark() {
    const S = 24, c = cv(S, S), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,255,235,1)');
    g.addColorStop(0.35, 'rgba(255,214,110,0.9)');
    g.addColorStop(1, 'rgba(255,150,30,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    return c;
  }

  /* ---------- هالة اختيار ---------- */
  function makeGlow() {
    const W = 320, H = 200, c = cv(W, H), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2);
    g.addColorStop(0, 'rgba(255,226,140,0.55)');
    g.addColorStop(0.45, 'rgba(255,196,80,0.28)');
    g.addColorStop(1, 'rgba(255,180,40,0)');
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(1, 0.62); ctx.translate(-W / 2, -H / 2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    return c;
  }

  return { paintGround, makeCoin, makeWorker, makeSpark, makeGlow, makePine, makeTree, makeBush, makeRock, makeShadow, makeWaterfall,
           diamond, poly, shade, mix, alpha, cv, rnd, rint, pick, toRgb };
})();
/* ===========================================================
   buildings.js — رسم المباني الأيزومترية بالكود
   كل مبنى بيتـرسم على كانفس منفصل ويستخدم كتيكستشر في Phaser
   =========================================================== */
const BuildingArt = (function () {
  const rnd = Art.rnd, rint = Art.rint, pick = Art.pick;
  const shade = Art.shade, mix = Art.mix, alpha = Art.alpha, cv = Art.cv;
  const P = PALETTE;

  /* ---------- أوجه الصندوق الأيزومتري ---------- */
  function boxPoints(cx, baseY, hw, hh, h) {
    return {
      L: [cx - hw, baseY], B: [cx, baseY + hh], R: [cx + hw, baseY], T: [cx, baseY - hh],
      Lt: [cx - hw, baseY - h], Bt: [cx, baseY + hh - h], Rt: [cx + hw, baseY - h], Tt: [cx, baseY - hh - h],
      left: [[cx - hw, baseY - h], [cx, baseY + hh - h], [cx, baseY + hh], [cx - hw, baseY]],
      right: [[cx, baseY + hh - h], [cx + hw, baseY - h], [cx + hw, baseY], [cx, baseY + hh]]
    };
  }

  function faceBasis(pts) {
    return { o: pts[0], u: [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]], v: [pts[3][0] - pts[0][0], pts[3][1] - pts[0][1]] };
  }
  function inFace(ctx, pts, fn) {
    const q = faceBasis(pts);
    ctx.save();
    ctx.transform(q.u[0], q.u[1], q.v[0], q.v[1], q.o[0], q.o[1]);
    fn(ctx, Math.hypot(q.u[0], q.u[1]), Math.hypot(q.v[0], q.v[1]));
    ctx.restore();
  }

  /* ---------- خامات على الأوجه ---------- */
  function stoneFace(ctx, pts, base, opt) {
    opt = opt || {};
    const rows = opt.rows || 5, lit = opt.lit !== false;
    Art.poly(ctx, pts); ctx.save(); ctx.clip();
    ctx.fillStyle = base; ctx.fill();
    // تدرّج إضاءة
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const g = ctx.createLinearGradient(minX, minY, maxX, maxY);
    g.addColorStop(0, lit ? 'rgba(255,250,235,0.22)' : 'rgba(255,250,235,0.10)');
    g.addColorStop(0.5, 'rgba(0,0,0,0)');
    g.addColorStop(1, lit ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.5)');
    ctx.fillStyle = g; ctx.fillRect(minX - 4, minY - 4, maxX - minX + 8, maxY - minY + 8);

    // مداميك الحجر
    const rh = (maxY - minY) / rows;
    for (let r = 0; r < rows; r++) {
      const y = minY + r * rh;
      const off = (r % 2) * (maxX - minX) / 6;
      let x = minX - off;
      while (x < maxX) {
        const bw = (maxX - minX) / 4 * rnd(0.7, 1.25);
        const tone = rnd(-0.12, 0.14);
        ctx.fillStyle = alpha(tone > 0 ? '#ffffff' : '#000000', Math.abs(tone));
        ctx.fillRect(x + 1, y + 1, bw - 2, rh - 2);
        ctx.strokeStyle = 'rgba(40,34,26,0.35)'; ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 1, y + 1, bw - 2, rh - 2);
        x += bw;
      }
      ctx.strokeStyle = 'rgba(35,30,22,0.42)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(minX - 6, y); ctx.lineTo(maxX + 6, y); ctx.stroke();
    }
    // اتساخ وطحلب
    for (let i = 0; i < 26; i++) {
      const px = rnd(minX, maxX), py = rnd(minY, maxY);
      ctx.fillStyle = alpha(Math.random() < 0.5 ? '#4b6b39' : '#2a251d', rnd(0.05, 0.22));
      ctx.beginPath(); ctx.ellipse(px, py, rnd(3, 14), rnd(2, 7), rnd(0, 3), 0, 6.3); ctx.fill();
    }
    ctx.restore();
  }

  function plasterFace(ctx, pts, base, opt) {
    opt = opt || {};
    Art.poly(ctx, pts); ctx.save(); ctx.clip();
    ctx.fillStyle = base; ctx.fill();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const g = ctx.createLinearGradient(minX, minY, maxX, maxY);
    g.addColorStop(0, 'rgba(255,255,245,0.28)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.02)');
    g.addColorStop(1, 'rgba(60,40,20,0.28)');
    ctx.fillStyle = g; ctx.fillRect(minX - 4, minY - 4, maxX - minX + 8, maxY - minY + 8);
    // حبيبات
    for (let i = 0; i < 160; i++) {
      const px = rnd(minX, maxX), py = rnd(minY, maxY);
      ctx.fillStyle = alpha(Math.random() < 0.5 ? '#ffffff' : '#6b5540', rnd(0.02, 0.1));
      ctx.fillRect(px, py, rnd(1, 3), rnd(1, 2));
    }
    ctx.restore();
  }

  function woodFace(ctx, pts, base) {
    Art.poly(ctx, pts); ctx.save(); ctx.clip();
    ctx.fillStyle = base; ctx.fill();
    inFace(ctx, pts, (c) => {
      for (let i = 0; i <= 6; i++) {
        c.strokeStyle = 'rgba(30,18,8,0.45)'; c.lineWidth = 0.012;
        c.beginPath(); c.moveTo(i / 6, 0); c.lineTo(i / 6, 1); c.stroke();
        c.strokeStyle = 'rgba(255,220,170,0.14)'; c.lineWidth = 0.008;
        c.beginPath(); c.moveTo(i / 6 + 0.008, 0); c.lineTo(i / 6 + 0.008, 1); c.stroke();
      }
      for (let i = 0; i < 26; i++) {
        c.strokeStyle = 'rgba(40,22,10,' + rnd(0.08, 0.25) + ')'; c.lineWidth = 0.006;
        const x = rnd(0, 1), y = rnd(0, 1);
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 0.01, y + 0.15, x + rnd(-0.01, 0.01), y + 0.3); c.stroke();
      }
    });
    ctx.restore();
  }

  /* نافذة مضيئة على وجه */
  function windowOn(ctx, pts, fx, fy, fw, fh, opt) {
    opt = opt || {};
    inFace(ctx, pts, (c) => {
      // إطار حجري
      c.fillStyle = '#cfc6b2';
      c.fillRect(fx - 0.03, fy - 0.03, fw + 0.06, fh + 0.07);
      c.fillStyle = '#6a6154';
      c.fillRect(fx - 0.012, fy - 0.012, fw + 0.024, fh + 0.024);
      // زجاج مضيء
      const gg = c.createLinearGradient(fx, fy, fx + fw, fy + fh);
      gg.addColorStop(0, '#ffe9a8'); gg.addColorStop(0.55, '#ffc95c'); gg.addColorStop(1, '#c97a20');
      c.fillStyle = gg; c.fillRect(fx, fy, fw, fh);
      // قضبان
      c.strokeStyle = 'rgba(70,40,15,0.8)'; c.lineWidth = 0.012;
      c.beginPath(); c.moveTo(fx + fw / 2, fy); c.lineTo(fx + fw / 2, fy + fh); c.stroke();
      c.beginPath(); c.moveTo(fx, fy + fh / 2); c.lineTo(fx + fw, fy + fh / 2); c.stroke();
      // عتب
      c.fillStyle = '#b7ab92';
      c.fillRect(fx - 0.045, fy + fh + 0.012, fw + 0.09, 0.028);
    });
  }

  /* ====================== البيت الرئيسي ====================== */
  function townhall() {
    const hw = 192, hh = 96, H = 520, W = 2 * hw + 150;
    const c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, baseY = H - hh - 16;

    // قاعدة حجرية
    const pl = boxPoints(cx, baseY, hw * 0.97, hh * 0.97, 40);
    stoneFace(ctx, pl.left, '#9c9284', { rows: 3 });
    stoneFace(ctx, pl.right, '#7d7468', { rows: 3, lit: false });
    Art.poly(ctx, [pl.Tt, pl.Rt, pl.Bt, pl.Lt]); ctx.fillStyle = '#b3a998'; ctx.fill();
    // إضاءة على السطح العلوي للقاعدة
    inFace(ctx, [pl.Lt, pl.Bt, pl.Rt, pl.Tt], (c2) => {
      const g = c2.createLinearGradient(0, 0, 1, 1);
      g.addColorStop(0, 'rgba(255,255,240,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
      c2.fillStyle = g; c2.fillRect(0, 0, 1, 1);
    });

    // سلّم قدامي
    for (let i = 0; i < 3; i++) {
      const s = boxPoints(cx + 18 + i * 4, baseY + 8 - i * 9, hw * 0.26, hh * 0.26, 9);
      stoneFace(ctx, s.left, '#a89e8d', { rows: 1 });
      stoneFace(ctx, s.right, '#8a8172', { rows: 1, lit: false });
    }

    // جسم المبنى
    const wallY = baseY - 40, wh = 132;
    const w = boxPoints(cx, wallY, hw * 0.78, hh * 0.78, wh);
    plasterFace(ctx, w.left, '#e6d6b4');
    plasterFace(ctx, w.right, '#c9b591');
    Art.poly(ctx, [w.Tt, w.Rt, w.Bt, w.Lt]); ctx.fillStyle = '#efe1c2'; ctx.fill();

    // أعمدة حجرية عند الأركان
    [[w.Lt, w.L], [w.Bt, w.B]].forEach(([top, bot]) => {
      ctx.fillStyle = '#bdb19a';
      ctx.beginPath(); ctx.moveTo(top[0] - 7, top[1]); ctx.lineTo(top[0] + 7, top[1]);
      ctx.lineTo(bot[0] + 7, bot[1]); ctx.lineTo(bot[0] - 7, bot[1]); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.moveTo(top[0] + 1, top[1]); ctx.lineTo(top[0] + 7, top[1]);
      ctx.lineTo(bot[0] + 7, bot[1]); ctx.lineTo(bot[0] + 1, bot[1]); ctx.closePath(); ctx.fill();
    });

    // شبابيك
    windowOn(ctx, w.left, 0.18, 0.22, 0.2, 0.34);
    windowOn(ctx, w.left, 0.62, 0.22, 0.2, 0.34);
    windowOn(ctx, w.right, 0.08, 0.24, 0.18, 0.3);

    // باب خشبي مقوّس
    inFace(ctx, w.right, (c2) => {
      const dx = 0.44, dy = 0.42, dw = 0.34, dh = 0.58;
      c2.fillStyle = '#c8bda6'; c2.fillRect(dx - 0.05, dy - 0.06, dw + 0.1, dh + 0.07);
      c2.fillStyle = '#4b2e16';
      c2.beginPath();
      c2.moveTo(dx, dy + dh); c2.lineTo(dx, dy + dw * 0.55);
      c2.quadraticCurveTo(dx + dw / 2, dy - 0.02, dx + dw, dy + dw * 0.55);
      c2.lineTo(dx + dw, dy + dh); c2.closePath(); c2.fill();
      c2.fillStyle = '#6b4322'; c2.fillRect(dx + 0.02, dy + dw * 0.5, dw - 0.04, dh - dw * 0.5);
      // ألواح ومسامير
      for (let i = 1; i < 4; i++) {
        c2.strokeStyle = 'rgba(25,12,4,0.7)'; c2.lineWidth = 0.008;
        c2.beginPath(); c2.moveTo(dx + (dw / 4) * i, dy + dw * 0.45); c2.lineTo(dx + (dw / 4) * i, dy + dh); c2.stroke();
      }
      c2.strokeStyle = '#2b2b2b'; c2.lineWidth = 0.014;
      c2.beginPath(); c2.moveTo(dx + 0.02, dy + dh * 0.72); c2.lineTo(dx + dw - 0.02, dy + dh * 0.72); c2.stroke();
      c2.fillStyle = '#e9c766';
      c2.beginPath(); c2.arc(dx + dw * 0.82, dy + dh * 0.78, 0.018, 0, 6.3); c2.fill();
    });

    // حزام خشبي أعلى الحوائط
    const band = boxPoints(cx, wallY - wh + 8, hw * 0.8, hh * 0.8, 12);
    woodFace(ctx, band.left, '#7b4f28');
    woodFace(ctx, band.right, '#5d3a1c');

    // السقف (هرم قرميدي)
    const eaveY = wallY - wh - 4;
    const eaveHw = hw * 0.95, eaveHh = hh * 0.95;
    const apex = [cx, eaveY - 118];
    const eL = [cx - eaveHw, eaveY], eB = [cx, eaveY + eaveHh], eR = [cx + eaveHw, eaveY];
    const eT = [cx, eaveY - eaveHh];
    // الوجهين الظاهرين
    [[eL, eB, '#b8402f'], [eB, eR, '#9b2f22']].forEach(([a, b, col]) => {
      ctx.save();
      Art.poly(ctx, [a, b, apex]); ctx.clip();
      const g = ctx.createLinearGradient(a[0], a[1], apex[0], apex[1]);
      g.addColorStop(0, shade(col, 0.16)); g.addColorStop(1, shade(col, -0.3));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // صفوف قرميد
      const n = 9;
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const p1 = [a[0] + (apex[0] - a[0]) * t, a[1] + (apex[1] - a[1]) * t];
        const p2 = [b[0] + (apex[0] - b[0]) * t, b[1] + (apex[1] - b[1]) * t];
        ctx.strokeStyle = 'rgba(60,15,10,0.45)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,200,170,0.16)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1] - 2); ctx.lineTo(p2[0], p2[1] - 2); ctx.stroke();
        // أعمدة قرميد
        const segs = 9;
        for (let s = 1; s < segs; s++) {
          const tt = s / segs;
          const q1 = [p1[0] + (p2[0] - p1[0]) * tt, p1[1] + (p2[1] - p1[1]) * tt];
          const q0 = [p1[0] + (p2[0] - p1[0]) * ((s - 1) / segs), p1[1] + (p2[1] - p1[1]) * ((s - 1) / segs)];
          ctx.strokeStyle = 'rgba(70,20,12,0.28)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q0[0], q0[1]); ctx.stroke();
        }
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(50,12,8,0.6)'; ctx.lineWidth = 3;
      Art.poly(ctx, [a, b, apex]); ctx.stroke();
    });
    // طنف السقف
    ctx.strokeStyle = '#5e1f16'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(eL[0], eL[1] + 2); ctx.lineTo(eB[0], eB[1] + 2); ctx.lineTo(eR[0], eR[1] + 2); ctx.stroke();
    // ظل السقف على الحوائط
    ctx.fillStyle = 'rgba(40,20,10,0.18)';
    Art.poly(ctx, [[eL[0], eaveY], [eB[0], eaveY + eaveHh], [eB[0], eaveY + eaveHh + 16], [eL[0], eaveY + 16]]); ctx.fill();
    Art.poly(ctx, [[eB[0], eaveY + eaveHh], [eR[0], eaveY], [eR[0], eaveY + 16], [eB[0], eaveY + eaveHh + 16]]); ctx.fill();

    // مدخنة
    const chx = cx - 62, chy = eaveY - 62;
    ctx.fillStyle = '#8d8478';
    ctx.beginPath(); ctx.moveTo(chx - 13, chy); ctx.lineTo(chx + 13, chy);
    ctx.lineTo(chx + 13, chy - 42); ctx.lineTo(chx - 13, chy - 42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6d655b'; ctx.fillRect(chx + 5, chy - 42, 8, 42);
    ctx.fillStyle = '#4b453d'; ctx.fillRect(chx - 16, chy - 50, 32, 10);

    // علم على القمة
    ctx.strokeStyle = '#5b3a1c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(apex[0], apex[1] + 2); ctx.lineTo(apex[0], apex[1] - 66); ctx.stroke();
    ctx.fillStyle = '#d13b2e';
    ctx.beginPath(); ctx.moveTo(apex[0] + 2, apex[1] - 64);
    ctx.quadraticCurveTo(apex[0] + 30, apex[1] - 58, apex[0] + 44, apex[1] - 48);
    ctx.quadraticCurveTo(apex[0] + 28, apex[1] - 42, apex[0] + 2, apex[1] - 40);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f3c14a';
    ctx.beginPath(); ctx.arc(apex[0], apex[1] - 65, 4, 0, 6.3); ctx.fill();

    return { canvas: c, baseY, w: W, h: H };
  }

  /* ====================== منجم الذهب ====================== */
  function mine() {
    const hw = 128, hh = 64, H = 330, W = 2 * hw + 130;
    const c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, baseY = H - hh - 14;

    // كومة صخرية
    const mound = [
      [cx - hw * 0.95, baseY + 6], [cx - hw * 0.55, baseY - 62],
      [cx - hw * 0.1, baseY - 96], [cx + hw * 0.45, baseY - 78],
      [cx + hw * 0.95, baseY - 24], [cx + hw * 0.98, baseY + 8], [cx, baseY + hh]
    ];
    Art.poly(ctx, mound);
    const mg = ctx.createLinearGradient(cx - hw, baseY - 96, cx + hw, baseY + hh);
    mg.addColorStop(0, '#a9a094'); mg.addColorStop(0.45, '#7e766a'); mg.addColorStop(1, '#453f36');
    ctx.fillStyle = mg; ctx.fill();
    ctx.save(); Art.poly(ctx, mound); ctx.clip();
    // أوجه الصخر
    const facets = [
      [[cx - hw * 0.95, baseY + 6], [cx - hw * 0.5, baseY - 58], [cx - hw * 0.12, baseY - 20], [cx - hw * 0.4, baseY + 30], '#8e8579'],
      [[cx - hw * 0.5, baseY - 58], [cx - hw * 0.08, baseY - 96], [cx + hw * 0.2, baseY - 44], [cx - hw * 0.12, baseY - 20], '#9a9184'],
      [[cx + hw * 0.2, baseY - 44], [cx + hw * 0.5, baseY - 76], [cx + hw * 0.92, baseY - 20], [cx + hw * 0.5, baseY + 10], '#6e675c'],
      [[cx + hw * 0.5, baseY + 10], [cx + hw * 0.92, baseY - 20], [cx + hw * 0.96, baseY + 10], [cx + hw * 0.2, baseY + 40], '#5b554b']
    ];
    facets.forEach(([a, b, d, e, col]) => {
      Art.poly(ctx, [a, b, d, e]); ctx.fillStyle = col; ctx.fill();
      ctx.strokeStyle = 'rgba(30,26,20,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    });
    // طحلب على القمة
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = alpha('#5d9b40', rnd(0.1, 0.4));
      ctx.beginPath(); ctx.ellipse(cx + rnd(-90, 90), baseY - rnd(40, 96), rnd(5, 16), rnd(3, 8), rnd(0, 3), 0, 6.3); ctx.fill();
    }
    ctx.restore();

    // مدخل المنجم
    const doorX = cx + 4, doorY = baseY - 4;
    ctx.fillStyle = '#2a2118';
    ctx.beginPath();
    ctx.moveTo(doorX - 34, doorY); ctx.lineTo(doorX - 34, doorY - 44);
    ctx.quadraticCurveTo(doorX, doorY - 78, doorX + 34, doorY - 44);
    ctx.lineTo(doorX + 34, doorY); ctx.closePath(); ctx.fill();
    // عمق
    const dg = ctx.createLinearGradient(0, doorY - 70, 0, doorY);
    dg.addColorStop(0, 'rgba(0,0,0,0.9)'); dg.addColorStop(1, 'rgba(60,40,20,0.9)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.moveTo(doorX - 26, doorY); ctx.lineTo(doorX - 26, doorY - 40);
    ctx.quadraticCurveTo(doorX, doorY - 66, doorX + 26, doorY - 40);
    ctx.lineTo(doorX + 26, doorY); ctx.closePath(); ctx.fill();
    // كشاف دافئ جوه
    const lg = ctx.createRadialGradient(doorX, doorY - 20, 2, doorX, doorY - 20, 34);
    lg.addColorStop(0, 'rgba(255,190,90,0.5)'); lg.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(doorX, doorY - 20, 34, 0, 6.3); ctx.fill();

    // دعامات خشبية
    function beam(x1, y1, x2, y2, wdt) {
      const ang = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
      ctx.save(); ctx.translate(x1, y1); ctx.rotate(ang);
      const g2 = ctx.createLinearGradient(0, -wdt / 2, 0, wdt / 2);
      g2.addColorStop(0, '#a9743d'); g2.addColorStop(0.5, '#7a4f28'); g2.addColorStop(1, '#4b2f16');
      ctx.fillStyle = g2; ctx.fillRect(0, -wdt / 2, len, wdt);
      ctx.strokeStyle = 'rgba(30,16,6,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(0, -wdt / 2, len, wdt);
      ctx.restore();
    }
    beam(doorX - 44, doorY + 4, doorX - 40, doorY - 52, 12);
    beam(doorX + 40, doorY + 4, doorX + 38, doorY - 52, 12);
    beam(doorX - 52, doorY - 54, doorX + 50, doorY - 50, 13);
    beam(doorX - 44, doorY - 56, doorX - 16, doorY - 72, 8);

    // قضبان وعربة
    ctx.strokeStyle = '#6b6156'; ctx.lineWidth = 3;
    [[-18, -6], [18, 6]].forEach(([ox, oy]) => {
      ctx.beginPath(); ctx.moveTo(doorX + ox - 6, doorY - 4);
      ctx.lineTo(doorX + ox + 46, doorY + 34); ctx.stroke();
    });
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      ctx.strokeStyle = '#4b3a24'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(doorX - 22 + 52 * t, doorY - 2 + 36 * t);
      ctx.lineTo(doorX + 22 + 52 * t, doorY + 10 + 36 * t);
      ctx.stroke();
    }
    // عربة
    const cartX = doorX + 62, cartY = doorY + 40;
    ctx.fillStyle = '#6f4a26';
    ctx.beginPath(); ctx.moveTo(cartX - 26, cartY - 22); ctx.lineTo(cartX + 26, cartY - 14);
    ctx.lineTo(cartX + 20, cartY + 8); ctx.lineTo(cartX - 22, cartY + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4d3117';
    ctx.fillRect(cartX - 24, cartY - 22, 50, 5);
    [[-16, 4], [14, 8]].forEach(([ox, oy]) => {
      ctx.fillStyle = '#3a2a18';
      ctx.beginPath(); ctx.arc(cartX + ox, cartY + oy, 8, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#6b5334';
      ctx.beginPath(); ctx.arc(cartX + ox, cartY + oy, 3.4, 0, 6.3); ctx.fill();
    });
    // ذهب في العربة
    for (let i = 0; i < 16; i++) {
      const gx = cartX + rnd(-20, 20), gy = cartY - 22 + rnd(-9, 3), r = rnd(2.4, 5.2);
      ctx.fillStyle = '#f7cd4b';
      ctx.beginPath(); ctx.arc(gx, gy, r, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,230,0.9)';
      ctx.beginPath(); ctx.arc(gx - r * 0.3, gy - r * 0.35, r * 0.34, 0, 6.3); ctx.fill();
    }
    // أكوام ذهب على الأرض
    [[-64, 8, 22], [58, 18, 16]].forEach(([ox, oy, n]) => {
      for (let i = 0; i < n; i++) {
        const gx = cx + ox + rnd(-16, 16), gy = baseY + oy + rnd(-8, 6), r = rnd(2.6, 5.6);
        ctx.fillStyle = '#f3c53f';
        ctx.beginPath(); ctx.arc(gx, gy, r, 0, 6.3); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,235,0.85)';
        ctx.beginPath(); ctx.arc(gx - r * 0.35, gy - r * 0.4, r * 0.35, 0, 6.3); ctx.fill();
      }
    });
    // بريق
    for (let i = 0; i < 5; i++) {
      const sx = cx + rnd(-80, 80), sy = baseY - rnd(-6, 60);
      ctx.strokeStyle = 'rgba(255,255,220,0.85)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(sx - 5, sy); ctx.lineTo(sx + 5, sy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx, sy - 5); ctx.lineTo(sx, sy + 5); ctx.stroke();
    }
    return { canvas: c, baseY, w: W, h: H };
  }

  /* ====================== برج الدفاع (مدفع) ====================== */
  function cannon() {
    const hw = 128, hh = 64, H = 330, W = 2 * hw + 120;
    const c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, baseY = H - hh - 14;
    const rx = 96, ry = 48, bodyH = 118;

    // قاعدة
    ctx.fillStyle = '#6f665a';
    ctx.beginPath(); ctx.ellipse(cx, baseY, rx + 12, ry + 8, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#8d8478';
    ctx.beginPath(); ctx.ellipse(cx, baseY - 8, rx + 6, ry + 4, 0, 0, 6.3); ctx.fill();

    // جسم البرج
    const topY = baseY - bodyH;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - rx, baseY - 8);
    ctx.lineTo(cx - rx, topY);
    ctx.ellipse(cx, topY, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(cx + rx, baseY - 8);
    ctx.ellipse(cx, baseY - 8, rx, ry, 0, 0, Math.PI, false);
    ctx.closePath();
    ctx.clip();
    const bg = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
    bg.addColorStop(0, '#b3a998'); bg.addColorStop(0.35, '#9a9082');
    bg.addColorStop(0.72, '#6f6759'); bg.addColorStop(1, '#4a443a');
    ctx.fillStyle = bg; ctx.fillRect(cx - rx - 4, topY - ry - 4, rx * 2 + 8, bodyH + ry * 2 + 12);
    // مداميك منحنية
    for (let i = 1; i < 7; i++) {
      const yy = topY + (bodyH / 7) * i;
      ctx.strokeStyle = 'rgba(35,30,24,0.4)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(cx, yy, rx * 1.02, ry * 0.98, 0, 0, Math.PI); ctx.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const px = cx + rnd(-rx, rx), py = topY + rnd(0, bodyH);
      ctx.fillStyle = alpha('#2b2a22', rnd(0.06, 0.2));
      ctx.beginPath(); ctx.ellipse(px, py, rnd(3, 10), rnd(2, 6), 0, 0, 6.3); ctx.fill();
    }
    ctx.restore();

    // شرفة علوية
    ctx.fillStyle = '#8d8474';
    ctx.beginPath(); ctx.ellipse(cx, topY, rx + 10, ry + 6, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#a99f8c';
    ctx.beginPath(); ctx.ellipse(cx, topY - 5, rx + 10, ry + 6, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath(); ctx.ellipse(cx, topY - 5, rx - 6, ry - 2, 0, 0, 6.3); ctx.fill();

    // شرفات (merlons) حوالي الحرف
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + 0.26;
      const px = cx + Math.cos(a) * (rx + 2), py = topY - 5 + Math.sin(a) * (ry + 1);
      if (Math.sin(a) < -0.25) continue; // الخلفي مش باين
      ctx.fillStyle = i % 2 ? '#b6ac99' : '#9b9182';
      ctx.fillRect(px - 11, py - 27, 22, 27);
      ctx.fillStyle = 'rgba(255,255,240,0.2)'; ctx.fillRect(px - 11, py - 27, 22, 5);
    }

    // باب خشبي
    ctx.fillStyle = '#3d2a16';
    ctx.beginPath();
    ctx.moveTo(cx - 22, baseY - 4); ctx.lineTo(cx - 22, baseY - 44);
    ctx.quadraticCurveTo(cx, baseY - 60, cx + 22, baseY - 44);
    ctx.lineTo(cx + 22, baseY - 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a4f28'; ctx.lineWidth = 3;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(cx - 22 + (44 / 3) * i, baseY - 8); ctx.lineTo(cx - 22 + (44 / 3) * i, baseY - 46); ctx.stroke();
    }

    // المدفع
    ctx.save();
    ctx.translate(cx, topY - 26);
    ctx.rotate(-0.52);
    const barrel = 132, bw = 30;
    const gg = ctx.createLinearGradient(0, -bw / 2, 0, bw / 2);
    gg.addColorStop(0, '#8d97a1'); gg.addColorStop(0.3, '#5c6670');
    gg.addColorStop(0.62, '#333a42'); gg.addColorStop(1, '#1b2026');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.moveTo(-26, -bw / 2 + 4); ctx.lineTo(barrel, -bw / 2); ctx.lineTo(barrel, bw / 2);
    ctx.lineTo(-26, bw / 2 - 4); ctx.closePath(); ctx.fill();
    // حلقات
    [0.18, 0.5, 0.86].forEach(t => {
      const x = -20 + (barrel + 20) * t;
      ctx.fillStyle = '#404a54';
      ctx.fillRect(x - 5, -bw / 2 - 3, 10, bw + 6);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x - 5, -bw / 2 - 3, 10, 3);
    });
    // فوهة
    ctx.fillStyle = '#10151a';
    ctx.beginPath(); ctx.ellipse(barrel, 0, 7, bw / 2 - 1, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#3a434c';
    ctx.beginPath(); ctx.ellipse(barrel - 2, -2, 5, bw / 2 - 5, 0, 0, 6.3); ctx.fill();
    // لمعة
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-16, -bw / 2 + 5); ctx.lineTo(barrel - 6, -bw / 2 + 2); ctx.stroke();
    ctx.restore();
    // كرات حجرية
    [[cx + 52, baseY - 6], [cx + 66, baseY - 2], [cx + 58, baseY - 16]].forEach(([bx, by]) => {
      ctx.fillStyle = '#57504a';
      ctx.beginPath(); ctx.arc(bx, by, 9, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(bx - 3, by - 3, 3.2, 0, 6.3); ctx.fill();
    });
    return { canvas: c, baseY, w: W, h: H };
  }

  /* ====================== السور الحجري ====================== */
  function wall() {
    const hw = 64, hh = 32, H = 170, W = 2 * hw + 90;
    const c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, baseY = H - hh - 10;
    const h = 74;
    const w = boxPoints(cx, baseY, hw * 0.92, hh * 0.92, h);
    stoneFace(ctx, w.left, '#a29886', { rows: 4 });
    stoneFace(ctx, w.right, '#847b6d', { rows: 4, lit: false });
    Art.poly(ctx, [w.Tt, w.Rt, w.Bt, w.Lt]); ctx.fillStyle = '#b9ae9b'; ctx.fill();
    inFace(ctx, [w.Lt, w.Bt, w.Rt, w.Tt], (c2) => {
      const g = c2.createLinearGradient(0, 0, 1, 1);
      g.addColorStop(0, 'rgba(255,255,240,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0.14)');
      c2.fillStyle = g; c2.fillRect(0, 0, 1, 1);
    });
    // شرفات على الحواف الأمامية للسطح
    function merlon(p1, p2, h) {
      ctx.fillStyle = '#b3a894';
      Art.poly(ctx, [p1, p2, [p2[0], p2[1] - h], [p1[0], p1[1] - h]]); ctx.fill();
      ctx.strokeStyle = 'rgba(45,38,28,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      Art.poly(ctx, [p2, [p2[0], p2[1] - h], [p2[0] + 6, p2[1] - h - 3], [p2[0] + 6, p2[1] - 3]]); ctx.fill();
      ctx.fillStyle = '#d6cbb6';
      Art.poly(ctx, [[p1[0], p1[1] - h], [p2[0], p2[1] - h], [p2[0] + 7, p2[1] - h - 3.5], [p1[0] + 7, p1[1] - h - 3.5]]); ctx.fill();
    }
    const topY0 = baseY - h;
    const edges = [
      [[cx - hw * 0.92, topY0], [cx, topY0 + hh * 0.92]],
      [[cx, topY0 + hh * 0.92], [cx + hw * 0.92, topY0]]
    ];
    edges.forEach(([a, b]) => {
      for (let i = 0; i < 2; i++) {
        const t0 = 0.1 + i * 0.46, t1 = t0 + 0.34;
        const p1 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0];
        const p2 = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
        merlon(p1, p2, 26);
      }
    });
    // طحلب وتهالك
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = alpha('#4f7d36', rnd(0.1, 0.35));
      ctx.beginPath();
      ctx.ellipse(cx + rnd(-hw, hw), baseY + rnd(-h, hh), rnd(3, 9), rnd(2, 5), 0, 0, 6.3);
      ctx.fill();
    }
    return { canvas: c, baseY, w: W, h: H };
  }

  const painters = { townhall, mine, cannon, wall };

  /* ---------- زينة المستويات الأعلى ---------- */
  function levelAccents(res, level, cols, rows) {
    const c = cv(res.w, res.h), ctx = c.getContext('2d');
    ctx.drawImage(res.canvas, 0, 0);
    const cx = res.w / 2, baseY = res.baseY;
    const hw = cols * HW, hh = rows * HH;

    // هالة ذهبية عند القاعدة
    const gl = ctx.createRadialGradient(cx, baseY, 8, cx, baseY, hw * 1.25);
    gl.addColorStop(0, 'rgba(255,214,120,0.35)');
    gl.addColorStop(0.55, 'rgba(255,190,70,0.16)');
    gl.addColorStop(1, 'rgba(255,180,40,0)');
    ctx.save();
    ctx.translate(cx, baseY); ctx.scale(1, 0.55); ctx.translate(-cx, -baseY);
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(cx, baseY, hw * 1.25, 0, 6.3); ctx.fill();
    ctx.restore();

    // شريط ذهبي على حرف القاعدة
    const gold = ctx.createLinearGradient(cx - hw, baseY - hh, cx + hw, baseY + hh);
    gold.addColorStop(0, '#fff0b8'); gold.addColorStop(0.5, '#f3c04a'); gold.addColorStop(1, '#a9750f');
    ctx.strokeStyle = gold;
    ctx.lineWidth = level >= 3 ? 8 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.9, baseY - 2);
    ctx.lineTo(cx, baseY + hh * 0.9);
    ctx.lineTo(cx + hw * 0.9, baseY - 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,230,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.9, baseY - 5);
    ctx.lineTo(cx, baseY + hh * 0.9 - 4);
    ctx.lineTo(cx + hw * 0.9, baseY - 5);
    ctx.stroke();

    // رايات على الطرفين
    const banner = (bx, by, flip) => {
      ctx.strokeStyle = '#6b4a25'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 58); ctx.stroke();
      const g2 = ctx.createLinearGradient(bx, by - 58, bx + flip * 34, by - 40);
      g2.addColorStop(0, '#e04a3a'); g2.addColorStop(1, '#8e2318');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.moveTo(bx + flip * 2, by - 58);
      ctx.quadraticCurveTo(bx + flip * 24, by - 52, bx + flip * 34, by - 44);
      ctx.quadraticCurveTo(bx + flip * 20, by - 36, bx + flip * 2, by - 34);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f3c14a';
      ctx.beginPath(); ctx.arc(bx, by - 58, 3.4, 0, 6.3); ctx.fill();
    };
    banner(cx - hw * 0.82, baseY - 4, -1);
    banner(cx + hw * 0.82, baseY - 4, 1);

    if (level >= 3) {
      // شعار ذهبي في المقدمة
      const by2 = baseY + hh * 0.62;
      ctx.fillStyle = '#f3c14a';
      ctx.beginPath();
      ctx.moveTo(cx, by2 - 22); ctx.lineTo(cx + 16, by2);
      ctx.lineTo(cx, by2 + 22); ctx.lineTo(cx - 16, by2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a9750f'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,235,0.85)';
      ctx.beginPath(); ctx.arc(cx - 4, by2 - 6, 3.2, 0, 6.3); ctx.fill();
      // بريق
      for (let i = 0; i < 8; i++) {
        const sx = cx + rnd(-hw * 0.7, hw * 0.7), sy = baseY - rnd(10, 80);
        ctx.strokeStyle = 'rgba(255,246,190,0.9)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(sx - 5, sy); ctx.lineTo(sx + 5, sy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx, sy - 5); ctx.lineTo(sx, sy + 5); ctx.stroke();
      }
    }
    return { canvas: c, baseY: res.baseY, w: res.w, h: res.h };
  }

  /* تسجيل التيكستشرات (٣ مستويات لكل مبنى) + صور مصغّرة للأزرار */
  function register(scene, onIcon) {
    Object.keys(painters).forEach(key => {
      const base = painters[key]();
      const def = BUILDINGS[key];
      for (let level = 1; level <= ECONOMY.maxLevel; level++) {
        const res = level === 1 ? base : levelAccents(base, level, def.cols, def.rows);
        const texKey = key + '_' + level;
        if (!scene.textures.exists(texKey)) scene.textures.addCanvas(texKey, res.canvas);
        if (level === 1) {
          def.originY = base.baseY / base.h;
          def.baseH = base.h;
          def.baseW = base.w;
        }
      }
      if (!scene.textures.exists(key)) scene.textures.addCanvas(key, base.canvas);

      // صورة مصغّرة من المستوى الأول
      const src = base.canvas, sctx = src.getContext('2d');
      const img = sctx.getImageData(0, 0, src.width, src.height).data;
      let minX = src.width, minY = src.height, maxX = 0, maxY = 0;
      for (let y = 0; y < src.height; y += 2) {
        for (let x = 0; x < src.width; x += 2) {
          if (img[(y * src.width + x) * 4 + 3] > 12) {
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
          }
        }
      }
      const bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
      const thumb = cv(128, 128), tctx = thumb.getContext('2d');
      const scale = Math.min(112 / bw, 112 / bh);
      tctx.drawImage(src, minX, minY, bw, bh,
        64 - (bw * scale) / 2, 64 - (bh * scale) / 2, bw * scale, bh * scale);
      def.topOffset = base.baseY - minY;
      if (onIcon) onIcon(key, thumb.toDataURL('image/png'));
    });
  }

  return { register };
})();
/* ===========================================================
   world.js — مسرح اللعبة: الأرض، الغابة، الشلال، الكاميرا
   =========================================================== */
class WorldScene extends Phaser.Scene {
  constructor() { super('world'); }

  create() {
    const self = this;
    this.occupied = {};        // "c,r" -> true
    this.placed = [];
    this.placing = null;
    this.pinching = null;
    this.drag = null;

    /* ---------- الأرض ---------- */
    const g = Art.paintGround(MAP.cols, MAP.rows, MAP.ring);
    this.ground = g;
    if (!this.textures.exists('ground')) this.textures.addCanvas('ground', g.canvas);
    this.add.image(g.x0, g.y0, 'ground').setOrigin(0, 0).setDepth(-10000);

    /* ---------- تيكستشرات مساعدة ---------- */
    const shadowC = Art.makeShadow();
    if (!this.textures.exists('shadow')) this.textures.addCanvas('shadow', shadowC);
    const wfC = Art.makeWaterfall();
    if (!this.textures.exists('waterfall')) this.textures.addCanvas('waterfall', wfC);

    const dust = Art.cv(64, 64), dctx = dust.getContext('2d');
    const dg = dctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    dg.addColorStop(0, 'rgba(226,214,186,0.95)');
    dg.addColorStop(0.5, 'rgba(198,182,150,0.5)');
    dg.addColorStop(1, 'rgba(198,182,150,0)');
    dctx.fillStyle = dg; dctx.fillRect(0, 0, 64, 64);
    if (!this.textures.exists('dust')) this.textures.addCanvas('dust', dust);

    // تيكستشرات المرحلة ٢
    const p2tex = { coin: Art.makeCoin(), worker: Art.makeWorker(), spark: Art.makeSpark(), glow: Art.makeGlow() };
    Object.keys(p2tex).forEach(k => { if (!this.textures.exists(k)) this.textures.addCanvas(k, p2tex[k]); });

    /* ---------- الأشجار والصخور ---------- */
    const decorTex = {
      pine: Art.makePine(), tree: Art.makeTree(), bush: Art.makeBush(),
      rock0: Art.makeRock(0), rock1: Art.makeRock(1)
    };
    Object.keys(decorTex).forEach(k => {
      if (!this.textures.exists('d_' + k)) this.textures.addCanvas('d_' + k, decorTex[k]);
    });

    this.decorate();

    /* ---------- الشلال ---------- */
    this.makeWaterfall(g);

    /* ---------- شبكة البناء ---------- */
    this.grid = this.add.graphics().setDepth(-9000).setAlpha(0);
    this.grid.lineStyle(1.6, 0xffe9b0, 0.42);
    for (let c = 0; c <= MAP.cols; c++) {
      for (let r = 0; r <= MAP.rows; r++) {
        if (c === MAP.cols && r === MAP.rows) continue;
      }
    }
    for (let c = 0; c < MAP.cols; c++) {
      for (let r = 0; r < MAP.rows; r++) {
        const w = tileToWorld(c, r);
        Art.diamond(this.grid, w.x, w.y, HW, HH);
        this.grid.strokePath();
      }
    }
    // إطار المنطقة القابلة للبناء
    this.grid.lineStyle(3, 0xffd77a, 0.85);
    const corners = [
      tileToWorld(0, 0), tileToWorld(MAP.cols, 0),
      tileToWorld(MAP.cols, MAP.rows), tileToWorld(0, MAP.rows)
    ];
    this.grid.beginPath();
    this.grid.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < 4; i++) this.grid.lineTo(corners[i].x, corners[i].y);
    this.grid.closePath(); this.grid.strokePath();

    this.footprint = this.add.graphics().setDepth(9000);

    /* ---------- المباني ---------- */
    BuildingArt.register(this, (key, url) => {
      const el = document.querySelector('[data-icon="' + key + '"]');
      if (el) el.innerHTML = '<img alt="" src="' + url + '" />';
    });

    /* ---------- الكاميرا ---------- */
    const cam = this.cameras.main;
    const mapCenter = tileToWorld((MAP.cols - 1) / 2, (MAP.rows - 1) / 2);
    this.minZoom = 0.34;
    this.maxZoom = 1.7;
    const fit = Math.min(this.scale.width / 1500, this.scale.height / 1250);
    this.defaultZoom = Phaser.Math.Clamp(Math.max(fit, this.scale.width / 1000), 0.42, 1.15);
    cam.setZoom(this.defaultZoom);
    cam.centerOn(mapCenter.x, mapCenter.y);
    const pad = 900;
    cam.setBounds(g.x0 - pad, g.y0 - pad, g.width + pad * 2, g.height + pad * 2);

    this.input.addPointer(2);
    this.bindCamera();
    this.scale.on('resize', () => this.onResize());

    /* ---------- تشغيل نظام البناء والاقتصاد ---------- */
    BuildSystem.init(this);
    Economy.init(this);
    Phase2.init(this);

    const loader = document.getElementById('loader');
    if (loader) loader.classList.add('hide');
    const hint = document.getElementById('hint');
    if (hint) setTimeout(() => { hint.style.opacity = '0'; }, 7000);
  }

  /* ---------- توزيع الغابة والصخور ---------- */
  decorate() {
    const g = this.ground;
    const pond = g.pond, prx = 235, pry = 118;
    const nearPond = (x, y) => {
      const dx = (x - pond.x) / prx, dy = (y - pond.y) / pry;
      return dx * dx + dy * dy < 1;
    };
    const nearFall = (x, y) => Math.abs(x - g.edgePt.x) < 160 && Math.abs(y - g.edgePt.y) < 170;

    const ring = MAP.ring;
    for (let c = -ring; c < MAP.cols + ring; c++) {
      for (let r = -ring; r < MAP.rows + ring; r++) {
        const inside = c >= 0 && c < MAP.cols && r >= 0 && r < MAP.rows;
        if (inside) continue;
        const w = tileToWorld(c, r);
        const jx = w.x + Art.rnd(-26, 26), jy = w.y + Art.rnd(-14, 14);
        if (nearPond(jx, jy) || nearFall(jx, jy)) continue;
        // كثافة أعلى كل ما بعدنا عن منطقة البناء
        const dc = c < 0 ? -c : (c >= MAP.cols ? c - (MAP.cols - 1) : 0);
        const dr = r < 0 ? -r : (r >= MAP.rows ? r - (MAP.rows - 1) : 0);
        const depthOut = Math.max(dc, dr);
        const chance = 0.22 + Math.min(depthOut, 3) * 0.22;
        const roll = Math.random();
        if (roll > chance) continue;

        let key, scale = 1;
        const t = Math.random();
        if (t < 0.62) { key = Math.random() < 0.45 ? 'd_pine' : 'd_tree'; scale = Art.rnd(0.82, 1.12); }
        else if (t < 0.82) { key = 'd_bush'; scale = Art.rnd(0.8, 1.2); }
        else { key = Math.random() < 0.5 ? 'd_rock0' : 'd_rock1'; scale = Art.rnd(0.7, 1.05); }

        const sp = this.add.image(jx, jy, key).setOrigin(0.5, 1).setScale(scale).setDepth(jy);
        sp.setAlpha(1);
        // ظل صغير تحت الشجرة
        const sh = this.add.image(jx, jy - 4, 'shadow')
          .setOrigin(0.5, 0.5).setScale(scale * 0.5, scale * 0.42)
          .setAlpha(0.5).setDepth(jy - 0.6);
      }
    }
  }

  /* ---------- الشلال المتحرك ---------- */
  makeWaterfall(g) {
    const x = g.edgePt.x, y = g.edgePt.y + 4;
    this.fall = this.add.tileSprite(x, y, 112, 122, 'waterfall')
      .setOrigin(0.5, 0).setDepth(-6000).setAlpha(0.95);
    this.fallTop = this.add.ellipse(x, y + 2, 104, 22, 0xe8fbff, 0.9).setDepth(-6001);
    this.fallBase = this.add.ellipse(x, y + 118, 132, 30, 0xe6f9ff, 0.55).setDepth(-5998);

    // رذاذ عند القاعدة
    this.spray = this.add.particles(x, y + 124, 'dust', {
      x: { min: -26, max: 26 },
      y: { min: -6, max: 8 },
      lifespan: { min: 700, max: 1400 },
      speedY: { min: -34, max: -8 },
      speedX: { min: -18, max: 18 },
      scale: { start: 0.34, end: 0 },
      alpha: { start: 0.55, end: 0 },
      quantity: 1,
      frequency: 90,
      blendMode: 'ADD',
      tint: 0xcdefff
    }).setDepth(-5999);

    // لمعان البركة
    for (let i = 0; i < 7; i++) {
      const a = Art.rnd(0, 6.3), rr = Art.rnd(0.2, 0.9);
      const px = g.pond.x + Math.cos(a) * 170 * rr;
      const py = g.pond.y + Math.sin(a) * 85 * rr;
      const gl = this.add.ellipse(px, py, Art.rnd(16, 40), Art.rnd(3, 6), 0xe8fbff, 0.5)
        .setDepth(-9500);
      this.tweens.add({
        targets: gl, alpha: { from: 0.05, to: 0.6 }, scaleX: { from: 0.6, to: 1.3 },
        duration: Art.rnd(1400, 2600), yoyo: true, repeat: -1, delay: Art.rnd(0, 1800)
      });
    }
  }

  /* ---------- كاميرا: سحب + زوم ---------- */
  bindCamera() {
    const cam = this.cameras.main;

    this.input.on('pointerdown', (p) => {
      if (this.activePointers().length >= 2) {
        this.pinching = this.pinchState();
        this.drag = null;
        return;
      }
      if (BuildSystem.isPlacing()) { BuildSystem.onDown(p); return; }
      this.drag = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: 0 };
    });

    this.input.on('pointermove', (p) => {
      if (this.pinching && this.pinching.d > 0) {
        const st = this.pinchState();
        if (st.d > 0) {
          const z = Phaser.Math.Clamp(this.pinching.zoom * (st.d / this.pinching.d), this.minZoom, this.maxZoom);
          cam.setZoom(z);
          cam.scrollX += (this.pinching.mx - st.mx) / z;
          cam.scrollY += (this.pinching.my - st.my) / z;
          this.pinching.mx = st.mx; this.pinching.my = st.my;
        }
        return;
      }
      if (BuildSystem.isPlacing()) { BuildSystem.onMove(p); return; }
      if (this.drag) {
        const dx = p.x - this.drag.x, dy = p.y - this.drag.y;
        this.drag.moved = Math.max(this.drag.moved, Math.hypot(dx, dy));
        cam.scrollX = this.drag.sx - dx / cam.zoom;
        cam.scrollY = this.drag.sy - dy / cam.zoom;
      }
    });

    const endDrag = (p) => {
      if (this.pinching) {
        this.pinching = null;
        if (this.activePointers().length === 0) return;
      }
      if (BuildSystem.isPlacing()) { BuildSystem.onUp(p); return; }
      const moved = this.drag ? this.drag.moved : 0;
      this.drag = null;
      if (moved < 14) Phase2.handleTap(p);
    };
    this.input.on('pointerup', endDrag);
    this.input.on('pointerupoutside', () => { this.drag = null; this.pinching = null; });

    this.input.on('wheel', (p, objs, dx, dy) => {
      const cam2 = this.cameras.main;
      const factor = dy > 0 ? 0.9 : 1.1;
      const nz = Phaser.Math.Clamp(cam2.zoom * factor, this.minZoom, this.maxZoom);
      this.zoomAt(p.x, p.y, nz);
    });
  }

  activePointers() {
    const list = (this.input.manager && this.input.manager.pointers) || [];
    return list.filter(p => p.isDown);
  }

  pinchState() {
    const pts = this.activePointers();
    if (pts.length < 2) return { d: 0, mx: 0, my: 0 };
    const a = pts[0], b = pts[1];
    return {
      d: Math.hypot(a.x - b.x, a.y - b.y),
      mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2,
      zoom: this.cameras.main.zoom
    };
  }

  zoomAt(sx, sy, nz) {
    const cam = this.cameras.main;
    const wv = cam.worldView;
    const wx = wv.x + sx / cam.zoom, wy = wv.y + sy / cam.zoom;
    cam.setZoom(nz);
    const nx = cam.scrollX + (cam.width - cam.width / nz) / 2 + sx / nz;
    const ny = cam.scrollY + (cam.height - cam.height / nz) / 2 + sy / nz;
    cam.scrollX += wx - nx;
    cam.scrollY += wy - ny;
  }

  onResize() {
    const cam = this.cameras.main;
    this.defaultZoom = Phaser.Math.Clamp(Math.max(
      Math.min(this.scale.width / 1500, this.scale.height / 1250),
      this.scale.width / 1000), 0.42, 1.15);
  }

  /* ---------- إضافة مبنى للعالم ---------- */
  addBuilding(type, c0, r0) {
    const def = BUILDINGS[type];
    const centerTile = { c: c0 + (def.cols - 1) / 2, r: r0 + (def.rows - 1) / 2 };
    const w = tileToWorld(centerTile.c, centerTile.r);

    const shadow = this.add.image(w.x, w.y + 6, 'shadow')
      .setOrigin(0.5, 0.5)
      .setScale(def.cols * 0.62, def.cols * 0.5)
      .setAlpha(0.55)
      .setDepth(w.y - 0.5);

    const spr = this.add.image(w.x, w.y, type + '_1')
      .setOrigin(0.5, def.originY)
      .setDepth(w.y);

    // ارتداد خفيف عند الوضع
    spr.setScale(0.9, 1.14);
    this.tweens.add({
      targets: spr, scaleX: 1, scaleY: 1, duration: 380, ease: 'Back.easeOut'
    });

    // غبار
    const puff = this.add.particles(w.x, w.y + 4, 'dust', {
      lifespan: { min: 420, max: 780 },
      speed: { min: 40, max: 130 },
      angle: { min: 200, max: 340 },
      gravityY: -26,
      scale: { start: 0.55, end: 0 },
      alpha: { start: 0.75, end: 0 },
      quantity: 16,
      emitting: false
    }).setDepth(w.y + 1);
    puff.explode(16);
    this.time.delayedCall(900, () => puff.destroy());

    for (let c = c0; c < c0 + def.cols; c++) {
      for (let r = r0; r < r0 + def.rows; r++) this.occupied[c + ',' + r] = true;
    }
    const rec = {
      type, c0, r0, spr, shadow,
      level: 1,
      power: UPGRADE[type].power(1),
      packs: 0, prodTimer: 0, bubble: null,
      upgrading: null, bar: null, workers: [], sparkTimer: null
    };
    this.placed.push(rec);
    return rec;
  }

  update(time, delta) {
    if (this.fall) this.fall.tilePositionY -= delta * 0.16;
    if (typeof Phase2 !== 'undefined') Phase2.tick(delta);
  }
}
/* ===========================================================
   build.js — اختيار المباني، الشبكة، السحب والوضع
   =========================================================== */
const BuildSystem = {
  init(scene) {
    this.scene = scene;
    this.type = null;
    this.ghost = null;
    this.lastPlace = 0;

    document.querySelectorAll('.card').forEach(card => {
      card.addEventListener('click', () => this.select(card.dataset.type));
    });
    const cancelBtn = document.getElementById('cancel');
    if (cancelBtn) cancelBtn.addEventListener('click', () => this.cancel());

    scene.input.on('pointermove', p => { if (this.type) this.onMove(p); });
  },

  isPlacing() { return !!this.type; },

  select(type) {
    if (!BUILDINGS[type]) return;
    if (typeof Phase2 !== 'undefined') Phase2.deselect();
    this.type = type;
    if (this.ghost) this.ghost.destroy();
    const def = BUILDINGS[type];
    this.ghost = this.scene.add.image(0, 0, type)
      .setOrigin(0.5, def.originY).setAlpha(0.75).setDepth(20000);

    document.querySelectorAll('.card').forEach(c =>
      c.classList.toggle('active', c.dataset.type === type));
    const cb = document.getElementById('cancel');
    if (cb) cb.hidden = false;
    const chip = document.getElementById('chip-mode');
    if (chip) chip.textContent = 'وضع البناء';

    this.scene.tweens.add({ targets: this.scene.grid, alpha: 1, duration: 220 });
    const ptr = this.scene.input.activePointer;
    if (!ptr.worldX && !ptr.worldY) {
      const mid = this.scene.cameras.main.midPoint;
      this.ghostAt(mid.x, mid.y);
    } else {
      this.onMove(ptr);
    }
    toast('حرّك المبنى على الشبكة وحطّه');
  },

  cancel() {
    this.type = null;
    if (this.ghost) { this.ghost.destroy(); this.ghost = null; }
    this.scene.footprint.clear();
    document.querySelectorAll('.card').forEach(c => c.classList.remove('active'));
    const cb = document.getElementById('cancel');
    if (cb) cb.hidden = true;
    const chip = document.getElementById('chip-mode');
    if (chip) chip.textContent = 'استكشاف';
    this.scene.tweens.add({ targets: this.scene.grid, alpha: 0, duration: 220 });
  },

  tileFromPointer(p) {
    const t = worldToTile(p.worldX, p.worldY);
    const def = BUILDINGS[this.type];
    return {
      c0: Math.round(t.c - def.cols / 2),
      r0: Math.round(t.r - def.rows / 2)
    };
  },

  ghostAt(wx, wy) {
    const def = BUILDINGS[this.type];
    const t = worldToTile(wx, wy);
    const c0 = Math.round(t.c - def.cols / 2), r0 = Math.round(t.r - def.rows / 2);
    this.c0 = c0; this.r0 = r0;
    this.valid = this.canPlace(c0, r0, def);
    const center = tileToWorld(c0 + (def.cols - 1) / 2, r0 + (def.rows - 1) / 2);
    this.ghost.setPosition(center.x, center.y);
    this.ghost.setTint(this.valid ? 0x9dff9d : 0xff7d7d);
    this.ghost.setAlpha(this.valid ? 0.8 : 0.55);
    this.drawFootprint(c0, r0, def);
  },

  drawFootprint(c0, r0, def) {
    const gfx = this.scene.footprint;
    gfx.clear();
    for (let c = c0; c < c0 + def.cols; c++) {
      for (let r = r0; r < r0 + def.rows; r++) {
        const tw = tileToWorld(c, r);
        const ok = c >= 0 && c < MAP.cols && r >= 0 && r < MAP.rows && !this.scene.occupied[c + ',' + r];
        gfx.fillStyle(ok ? 0x6dff7a : 0xff5d5d, 0.3);
        Art.diamond(gfx, tw.x, tw.y, HW - 2, HH - 2);
        gfx.fillPath();
        gfx.lineStyle(1.4, ok ? 0xb6ffc0 : 0xffb0b0, 0.7);
        Art.diamond(gfx, tw.x, tw.y, HW - 2, HH - 2);
        gfx.strokePath();
      }
    }
  },

  onMove(p) {
    if (!this.type) return;
    const def = BUILDINGS[this.type];
    const { c0, r0 } = this.tileFromPointer(p);
    this.c0 = c0; this.r0 = r0;
    this.valid = this.canPlace(c0, r0, def);

    const centerTile = { c: c0 + (def.cols - 1) / 2, r: r0 + (def.rows - 1) / 2 };
    const w = tileToWorld(centerTile.c, centerTile.r);
    this.ghost.setPosition(w.x, w.y);
    this.ghost.setTint(this.valid ? 0x9dff9d : 0xff7d7d);
    this.ghost.setAlpha(this.valid ? 0.8 : 0.55);

    const gfx = this.scene.footprint;
    gfx.clear();
    for (let c = c0; c < c0 + def.cols; c++) {
      for (let r = r0; r < r0 + def.rows; r++) {
        const tw = tileToWorld(c, r);
        const ok = c >= 0 && c < MAP.cols && r >= 0 && r < MAP.rows && !this.scene.occupied[c + ',' + r];
        gfx.fillStyle(ok ? 0x6dff7a : 0xff5d5d, 0.3);
        Art.diamond(gfx, tw.x, tw.y, HW - 2, HH - 2);
        gfx.fillPath();
        gfx.lineStyle(1.4, ok ? 0xb6ffc0 : 0xffb0b0, 0.7);
        Art.diamond(gfx, tw.x, tw.y, HW - 2, HH - 2);
        gfx.strokePath();
      }
    }
  },

  canPlace(c0, r0, def) {
    for (let c = c0; c < c0 + def.cols; c++) {
      for (let r = r0; r < r0 + def.rows; r++) {
        if (c < 0 || c >= MAP.cols || r < 0 || r >= MAP.rows) return false;
        if (this.scene.occupied[c + ',' + r]) return false;
      }
    }
    return true;
  },

  onDown(p) { this.onMove(p); },

  onUp(p) {
    if (!this.type) return;
    this.onMove(p);
    if (!this.valid) {
      toast('المكان ده مش فاضي — جرّب بلاطة تانية');
      return;
    }
    const now = performance.now();
    if (now - this.lastPlace < 180) return;
    this.lastPlace = now;
    this.scene.addBuilding(this.type, this.c0, this.r0);
    const def = BUILDINGS[this.type];
    toast('تم بناء ' + def.name);
    this.onMove(p);
  }
};
/* ===========================================================
   economy.js — المرحلة ٢: الاقتصاد، التحديد، والترقية
   =========================================================== */
const Economy = {
  init(scene) {
    this.scene = scene;
    this.coins = ECONOMY.startCoins;
    this.countEl = document.getElementById('coin-count');
    this.chestEl = document.getElementById('chest');
    this.updateHud();
  },
  updateHud() {
    if (this.countEl) this.countEl.textContent = Math.floor(this.coins).toLocaleString('en-US');
    if (typeof Phase2 !== 'undefined' && Phase2.selected) Phase2.refreshPanel();
  },
  add(n) {
    this.coins += n;
    this.updateHud();
    if (this.chestEl) {
      this.chestEl.classList.remove('pop');
      void this.chestEl.offsetWidth;
      this.chestEl.classList.add('pop');
    }
  },
  spend(n) {
    if (this.coins < n) return false;
    this.coins -= n;
    this.updateHud();
    return true;
  }
};

const Phase2 = {
  init(scene) {
    this.scene = scene;
    this.selected = null;
    this.panel = document.getElementById('panel');
    this.buildbar = document.getElementById('buildbar');
    this.flyLayer = scene.add.container(0, 0).setScrollFactor(0).setDepth(30000);

    this.glow = scene.add.image(0, 0, 'glow')
      .setDepth(-4000).setVisible(false).setAlpha(0.85);
    this.ring = scene.add.graphics().setDepth(-3999).setVisible(false);

    this.bindPanel();
  },

  /* ---------- أدوات ---------- */
  worldToScreen(x, y) {
    const cam = this.scene.cameras.main;
    const wv = cam.worldView;
    return { x: (x - wv.x) * cam.zoom, y: (y - wv.y) * cam.zoom };
  },
  chestPoint() {
    const el = document.getElementById('chest');
    if (!el) return { x: 60, y: 40 };
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  },
  topOf(b) {
    const def = BUILDINGS[b.type];
    const scale = b.spr.scaleY;
    return { x: b.spr.x, y: b.spr.y - (def.topOffset || def.baseH * def.originY) * scale };
  },
  clampToView(x, y, margin) {
    const cam = this.scene.cameras.main;
    const wv = cam.worldView;
    const m = (margin || 40) / cam.zoom;
    return {
      x: Math.max(wv.x + m, Math.min(wv.x + wv.width - m, x)),
      y: Math.max(wv.y + m, y)
    };
  },

  /* ---------- الاقتصاد: إنتاج المنجم ---------- */
  tick(dt) {
    const mine = ECONOMY.mine;
    this.scene.placed.forEach(b => {
      if (b.type === 'mine' && !b.upgrading) {
        const cap = mine.cap(b.level);
        if (b.packs < cap) {
          b.prodTimer += dt;
          if (b.prodTimer >= mine.interval(b.level)) {
            b.prodTimer = 0;
            b.packs++;
            this.showBubble(b);
          }
        }
      }
      if (b.upgrading) this.tickUpgrade(b, dt);
    });
  },

  showBubble(b) {
    if (!b.bubble) {
      const t0 = this.topOf(b);
      const top = this.clampToView(t0.x, t0.y - 26, 46);
      const cont = this.scene.add.container(top.x, top.y).setDepth(20000);
      const coin = this.scene.add.image(0, 0, 'coin').setScale(0.62);
      const halo = this.scene.add.image(0, 0, 'glow').setScale(0.28).setAlpha(0.75);
      const txt = this.scene.add.text(0, 1, '1', {
        fontFamily: 'system-ui, Tahoma, sans-serif', fontSize: '15px', color: '#3a2400',
        fontStyle: 'bold'
      }).setOrigin(0.5);
      cont.add([halo, coin, txt]);
      cont.setData('txt', txt);
      b.bubble = cont;
      this.scene.tweens.add({
        targets: cont, y: top.y - 8, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
      });
    }
    b.bubble.setVisible(true);
    b.bubble.getData('txt').setText(String(b.packs));
    b.bubble.setScale(1.25);
    this.scene.tweens.add({ targets: b.bubble, scale: 1, duration: 260, ease: 'Back.easeOut' });
  },

  hideBubble(b) {
    if (b.bubble) b.bubble.setVisible(false);
  },

  collect(b) {
    if (!b.packs) return;
    const packs = b.packs;
    const value = ECONOMY.mine.value(b.level) * packs;
    b.packs = 0;
    this.hideBubble(b);
    const n = Math.min(packs * 3, 9);
    for (let i = 0; i < n; i++) this.flyCoin(b, i * 60);
    this.scene.time.delayedCall(n * 60 + 380, () => {
      Economy.add(value);
      toast('+' + value + ' ذهب');
    });
  },

  flyCoin(b, delay) {
    const top = this.topOf(b);
    const from = this.worldToScreen(top.x, top.y);
    const to = this.chestPoint();
    const coin = this.scene.add.image(from.x, from.y, 'coin')
      .setScrollFactor(0).setDepth(30001).setScale(0.5);
    this.flyLayer.add(coin);
    const midX = (from.x + to.x) / 2 + Art.rnd(-70, 70);
    const midY = Math.min(from.y, to.y) - Art.rnd(60, 150);
    const state = { t: 0 };
    this.scene.tweens.add({
      targets: state, t: 1, delay, duration: 720, ease: 'Sine.easeIn',
      onUpdate: () => {
        const t = state.t, u = 1 - t;
        coin.x = u * u * from.x + 2 * u * t * midX + t * t * to.x;
        coin.y = u * u * from.y + 2 * u * t * midY + t * t * to.y;
        coin.setScale(0.5 - 0.28 * t);
        coin.setAngle(t * 220);
      },
      onComplete: () => coin.destroy()
    });
  },

  /* ---------- التحديد ---------- */
  handleTap(p) {
    const wx = p.worldX, wy = p.worldY;

    // فقاعات الذهب الأول
    for (const b of this.scene.placed) {
      if (b.bubble && b.bubble.visible) {
        const bx = b.bubble.x, by = b.bubble.y;
        if (Math.hypot(wx - bx, wy - by) < 46) { this.collect(b); return true; }
      }
    }
    // المباني
    let hit = null;
    this.scene.placed.forEach(b => {
      const r = b.spr.getBounds();
      if (Phaser.Geom.Rectangle.Contains(r, wx, wy)) {
        if (!hit || b.spr.depth > hit.spr.depth) hit = b;
      }
    });
    if (hit) { this.select(hit); return true; }
    this.deselect();
    return false;
  },

  select(b) {
    this.selected = b;
    const def = BUILDINGS[b.type];
    const s = b.spr.scaleY;
    this.glow.setVisible(true)
      .setPosition(b.spr.x, b.spr.y - 6)
      .setScale((def.cols * 0.62) * s, (def.cols * 0.42) * s);
    this.scene.tweens.killTweensOf(this.glow);
    this.scene.tweens.add({
      targets: this.glow, alpha: { from: 0.55, to: 0.95 }, duration: 900,
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });

    this.drawRing(b, 1);
    this.scene.tweens.addCounter({
      from: 0, to: 1, duration: 1100, yoyo: true, repeat: -1,
      onUpdate: tw => { if (this.selected === b) this.drawRing(b, 0.55 + 0.45 * tw.getValue()); }
    });

    this.openPanel(b);
  },

  drawRing(b, alpha) {
    const def = BUILDINGS[b.type];
    const hw = def.cols * HW, hh = def.rows * HH;
    const cx = b.spr.x, cy = b.spr.y;
    const g = this.ring;
    g.clear();
    g.setVisible(true);
    for (let i = 0; i < 3; i++) {
      const k = 1 + i * 0.06;
      g.lineStyle(3 - i * 0.7, 0xffd977, alpha * (1 - i * 0.25));
      Art.diamond(g, cx, cy, hw * k, hh * k);
      g.strokePath();
    }
  },

  deselect() {
    if (!this.selected) return;
    this.selected = null;
    this.glow.setVisible(false);
    this.ring.clear();
    this.ring.setVisible(false);
    if (this.panel) this.panel.hidden = true;
    if (this.buildbar) this.buildbar.classList.remove('hidden');
  },

  /* ---------- لوحة الخيارات ---------- */
  bindPanel() {
    const up = document.getElementById('p-upgrade');
    if (up) up.addEventListener('click', () => {
      if (this.selected) this.startUpgrade(this.selected);
    });
    const close = document.getElementById('p-close');
    if (close) close.addEventListener('click', () => this.deselect());
  },

  openPanel(b) {
    if (!this.panel) return;
    this.panel.hidden = false;
    if (this.buildbar) this.buildbar.classList.add('hidden');
    this.refreshPanel();
  },

  refreshPanel() {
    const b = this.selected;
    if (!b || !this.panel) return;
    const def = BUILDINGS[b.type];
    document.getElementById('p-name').textContent = def.name;
    document.getElementById('p-level').textContent = 'مستوى ' + b.level;
    document.getElementById('p-power').textContent = 'القوة ' + b.power;
    const up = document.getElementById('p-upgrade');
    const costEl = document.getElementById('p-cost');
    const maxed = b.level >= ECONOMY.maxLevel;
    if (maxed) {
      up.disabled = true;
      costEl.textContent = 'أقصى مستوى';
    } else {
      const cost = UPGRADE[b.type].cost(b.level);
      costEl.textContent = cost + '';
      up.disabled = !!b.upgrading || Economy.coins < cost;
    }
    const prog = document.getElementById('p-progress');
    if (prog) prog.hidden = !b.upgrading;
  },

  /* ---------- الترقية ---------- */
  startUpgrade(b) {
    if (b.upgrading) return;
    if (b.level >= ECONOMY.maxLevel) { toast('المبنى وصل أقصى مستوى'); return; }
    const cost = UPGRADE[b.type].cost(b.level);
    if (!Economy.spend(cost)) { toast('مش معاك ذهب كفاية — اجمع من المنجم'); return; }
    const dur = UPGRADE[b.type].dur(b.level);
    b.upgrading = { t: 0, dur };
    this.makeBar(b);
    this.spawnWorkers(b);
    toast('بدأت الترقية — العمال جايين');
    this.refreshPanel();
  },

  makeBar(b) {
    const t0 = this.topOf(b);
    const top = this.clampToView(t0.x, t0.y - 46, 96);
    const w = 110, h = 14;
    const cont = this.scene.add.container(top.x, top.y).setDepth(21000);
    const bg = this.scene.add.rectangle(0, 0, w, h, 0x1a1207, 0.85).setStrokeStyle(2, 0xffd977, 0.9);
    const fill = this.scene.add.rectangle(-w / 2 + 2, 0, 0, h - 4, 0x62c462, 1).setOrigin(0, 0.5);
    const label = this.scene.add.text(0, -18, 'بيتبني…', {
      fontFamily: 'system-ui, Tahoma, sans-serif', fontSize: '12px', color: '#ffe9b0'
    }).setOrigin(0.5);
    cont.add([bg, fill, label]);
    cont.setData('fill', fill);
    cont.setData('w', w);
    b.bar = cont;
  },

  spawnWorkers(b) {
    const hall = this.scene.placed.find(x => x.type === 'townhall') || b;
    const from = { x: hall.spr.x, y: hall.spr.y };
    b.workers = [];
    for (let i = 0; i < 2; i++) {
      const w = this.scene.add.image(from.x, from.y, 'worker')
        .setOrigin(0.5, 1).setDepth(25000).setScale(0.9);
      const side = i === 0 ? -1 : 1;
      const tx = b.spr.x + side * (BUILDINGS[b.type].cols * 34);
      const ty = b.spr.y + 6;
      b.workers.push(w);
      this.scene.tweens.add({
        targets: w, x: tx, y: ty, duration: 1100 + i * 180, ease: 'Sine.easeInOut',
        onUpdate: () => { w.setDepth(w.y); },
        onComplete: () => {
          // بيشتغل بالشاكوش
          this.scene.tweens.add({
            targets: w, angle: { from: -14, to: 10 }, duration: 240,
            yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
          });
          b.sparkTimer = this.scene.time.addEvent({
            delay: 260, loop: true, callback: () => {
              if (!b.upgrading) return;
              const p = this.scene.add.particles(w.x + side * 12, w.y - 26, 'spark', {
                lifespan: { min: 220, max: 460 },
                speed: { min: 40, max: 120 },
                angle: { min: -120, max: -20 },
                gravityY: 220,
                scale: { start: 0.7, end: 0 },
                quantity: 5, emitting: false, blendMode: 'ADD'
              }).setDepth(26000);
              p.explode(5);
              this.scene.time.delayedCall(600, () => p.destroy());
            }
          });
        }
      });
    }
  },

  tickUpgrade(b, dt) {
    b.upgrading.t += dt;
    const p = Math.min(1, b.upgrading.t / b.upgrading.dur);
    if (b.bar) {
      const w = b.bar.getData('w');
      const fill = b.bar.getData('fill');
      fill.width = Math.max(0, (w - 4) * p);
    }
    if (p >= 1) this.finishUpgrade(b);
  },

  finishUpgrade(b) {
    b.upgrading = null;
    if (b.sparkTimer) { b.sparkTimer.remove(); b.sparkTimer = null; }
    if (b.bar) { b.bar.destroy(); b.bar = null; }
    b.level++;
    b.power = UPGRADE[b.type].power(b.level);
    const tex = b.type + '_' + Math.min(b.level, ECONOMY.maxLevel);
    b.spr.setTexture(tex);
    const s = 1 + (b.level - 1) * 0.07;
    b.spr.setScale(1.18, 0.88);
    this.scene.tweens.add({ targets: b.spr, scaleX: s, scaleY: s, duration: 460, ease: 'Back.easeOut' });
    if (b.shadow) b.shadow.setScale(BUILDINGS[b.type].cols * 0.62 * s, BUILDINGS[b.type].cols * 0.5 * s);

    // شرار احتفالي
    const burst = this.scene.add.particles(b.spr.x, b.spr.y - 30, 'spark', {
      lifespan: { min: 400, max: 900 },
      speed: { min: 80, max: 260 },
      angle: { min: 200, max: 340 },
      gravityY: 260,
      scale: { start: 1, end: 0 },
      quantity: 26, emitting: false, blendMode: 'ADD'
    }).setDepth(26000);
    burst.explode(26);
    this.scene.time.delayedCall(1200, () => burst.destroy());

    // العمال يرجعوا
    (b.workers || []).forEach(w => {
      this.scene.tweens.killTweensOf(w);
      w.setAngle(0);
      const hall = this.scene.placed.find(x => x.type === 'townhall') || b;
      this.scene.tweens.add({
        targets: w, x: hall.spr.x, y: hall.spr.y, alpha: 0, duration: 900,
        ease: 'Sine.easeIn', onComplete: () => w.destroy()
      });
    });
    b.workers = [];
    toast(BUILDINGS[b.type].name + ' بقى مستوى ' + b.level);
    if (this.selected === b) this.refreshPanel();
  }
};
/* ===========================================================
   main.js — تشغيل اللعبة
   =========================================================== */
let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1700);
}

window.addEventListener('load', () => {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#0b1d12',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: window.innerWidth,
      height: window.innerHeight
    },
    render: { antialias: true, powerPreference: 'high-performance' },
    scene: [WorldScene]
  });
  window.__game = game;

  // منع تكبير الصفحة بالدبل تاتش على الموبايل
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());
});
