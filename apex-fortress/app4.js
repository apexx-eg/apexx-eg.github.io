/* ===========================================================
   قلعة أپيكس — إعدادات اللعبة والرياضيات الأيزومترية
   =========================================================== */
const ISO = { W: 128, H: 64 };          // مقاس البلاطة الأيزومترية (2:1)
const HW = ISO.W / 2, HH = ISO.H / 2;   // نصف العرض ونصف الارتفاع

const MAP = {
  cols: 16,          // مساحة البناء
  rows: 16,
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
  cannon:   { key: 'cannon',   cols: 2, rows: 2, name: 'المدفع الثقيل', height: 210, turretY: 148, turret: 'turret_cannon' },
  archer:   { key: 'archer',   cols: 2, rows: 2, name: 'برج الرماة',   height: 240, turretY: 178, turret: 'turret_archer' },
  wizard:   { key: 'wizard',   cols: 2, rows: 2, name: 'برج الساحر',   height: 250, turretY: 190, turret: 'turret_wizard' }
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
  wall:     { cost: l => 60 + 60 * l,   dur: l => 4000 + 2000 * l, power: l => 20 + 15 * l },
  archer:   { cost: l => 230 + 230 * l, dur: l => 7000 + 3000 * l, power: l => 85 + 55 * l },
  wizard:   { cost: l => 280 + 280 * l, dur: l => 8000 + 3500 * l, power: l => 100 + 65 * l }
};

/* ===========================================================
   المرحلة ٣: القتال
   =========================================================== */
const COMBAT = {
  /* أبراج الدفاع */
  tower: {
    cannon: { range: 330, rate: 1500, dmg: 42, splash: 30, kind: 'ball',  label: 'المدفع الثقيل', air: false },
    archer: { range: 320, rate: 850,  dmg: 17, splash: 0,  kind: 'arrow', label: 'برج الرماة',   air: true },
    wizard: { range: 305, rate: 1700, dmg: 34, splash: 64, kind: 'fire',  label: 'برج الساحر',   air: true }
  },
  /* الوحدات المهاجمة */
  unit: {
    knight:  { hp: 230, speed: 64,  dmg: 17, rate: 720,  shield: 3, scale: 1.00, name: 'فارس مدرّع' },
    giant:   { hp: 950, speed: 40,  dmg: 55, rate: 1450, scale: 1.32, name: 'عملاق' },
    breaker: { hp: 95,  speed: 112, dmg: 240, rate: 0,   scale: 0.88, name: 'مفجّر' },
    /* المرحلة ٥ */
    dragon:  { hp: 430, speed: 84,  dmg: 44, rate: 1250, scale: 1.00, flying: true, name: 'تنين طائر' },
    hero:    { hp: 1700, speed: 76, dmg: 96, rate: 920, scale: 1.42, ally: true, name: 'الملك البربري' },
    militia: { hp: 110, speed: 104, dmg: 13, rate: 640, scale: 0.66, ally: true, name: 'حرس البطل' }
  },
  /* صحة المباني */
  hp: { townhall: 620, mine: 300, wall: 210, cannon: 380, archer: 320, wizard: 350 },
  /* مضاعفات صعوبة الوحدات الطايرة */
  airMul: 1,
  /* الموجات */
  waves: [
    { knights: 4, giants: 0, breakers: 0, dragons: 0 },
    { knights: 5, giants: 1, breakers: 2, dragons: 1 },
    { knights: 6, giants: 2, breakers: 3, dragons: 2 },
    { knights: 8, giants: 3, breakers: 4, dragons: 3 }
  ]
};

/* ===========================================================
   المرحلة ٥: التعويذات والبطل
   =========================================================== */
const SPELLS = {
  lightning: { key: 'lightning', name: 'صاعقة', cd: 15000, radius: 160, dmg: 320, stun: 3500 },
  heal:      { key: 'heal',      name: 'شفاء',  cd: 19000, radius: 155, dur: 5500, hps: 95, repair: 16 },
  rage:      { key: 'rage',      name: 'غضب',   cd: 21000, radius: 150, dur: 6000, mult: 1.9, towerRate: 0.55 }
};

const HERO = {
  abilityCd: 18000,
  militia: 3,
  boost: 1.6,
  boostDur: 6000,
  rage: 1.9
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


  /* ====================== برج الرماة ====================== */
  function archerTower() {
    const hw = 128, hh = 64, H = 380, W = 2 * hw + 130;
    const c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, baseY = H - hh - 14;
    const rx = 86, ry = 43, bodyH = 168;

    // قاعدة حجرية
    ctx.fillStyle = '#6f665a';
    ctx.beginPath(); ctx.ellipse(cx, baseY, rx + 16, ry + 10, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#8d8478';
    ctx.beginPath(); ctx.ellipse(cx, baseY - 8, rx + 9, ry + 5, 0, 0, 6.3); ctx.fill();

    // جسم البرج (أسطوانة مدببة شوية)
    const topY = baseY - bodyH;
    const topRx = rx * 0.86;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - rx, baseY - 8);
    ctx.quadraticCurveTo(cx - rx * 0.99, topY + 40, cx - topRx, topY);
    ctx.ellipse(cx, topY, topRx, ry * 0.86, 0, Math.PI, 0, true);
    ctx.quadraticCurveTo(cx + rx * 0.99, topY + 40, cx + rx, baseY - 8);
    ctx.ellipse(cx, baseY - 8, rx, ry, 0, 0, Math.PI, false);
    ctx.closePath();
    ctx.clip();
    const bg = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
    bg.addColorStop(0, '#c2b8a5'); bg.addColorStop(0.32, '#a89e8c');
    bg.addColorStop(0.7, '#79705f'); bg.addColorStop(1, '#4f4838');
    ctx.fillStyle = bg; ctx.fillRect(cx - rx - 4, topY - ry - 6, rx * 2 + 8, bodyH + ry * 2 + 20);

    // مداميك حجرية
    const rows = 9;
    for (let i = 1; i < rows; i++) {
      const yy = topY + (bodyH / rows) * i;
      const k = 1 - (i / rows) * 0.14;
      ctx.strokeStyle = 'rgba(40,34,26,0.32)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(cx, yy, rx * k * 1.01, ry * 0.98 * k, 0, 0, Math.PI); ctx.stroke();
      // فواصل الطوب
      for (let j = 0; j < 5; j++) {
        const a = Math.PI * (0.1 + j * 0.2) + (i % 2) * 0.1;
        const px = cx + Math.cos(a) * rx * k, py = yy + Math.sin(a) * ry * 0.98 * k;
        ctx.strokeStyle = 'rgba(40,34,26,0.22)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - bodyH / rows + 2); ctx.stroke();
      }
    }
    // بقع وطحالب
    for (let i = 0; i < 34; i++) {
      const px = cx + rnd(-rx, rx), py = topY + rnd(0, bodyH);
      ctx.fillStyle = alpha(Math.random() < 0.5 ? '#2b2a22' : '#5c7f43', rnd(0.05, 0.22));
      ctx.beginPath(); ctx.ellipse(px, py, rnd(4, 13), rnd(3, 8), 0, 0, 6.3); ctx.fill();
    }
    ctx.restore();

    // فتحات السهام
    const slit = (sx, sy, h) => {
      ctx.fillStyle = '#211c15';
      ctx.beginPath();
      ctx.moveTo(sx - 5, sy); ctx.lineTo(sx + 5, sy);
      ctx.lineTo(sx + 5, sy - h); ctx.lineTo(sx - 5, sy - h);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,235,180,0.10)';
      ctx.fillRect(sx - 5, sy - h, 10, 4);
      ctx.strokeStyle = '#c9bfa9'; ctx.lineWidth = 2.2;
      ctx.strokeRect(sx - 7.5, sy - h - 3, 15, h + 4);
    };
    slit(cx - 26, baseY - 58, 22);
    slit(cx + 22, baseY - 66, 22);
    slit(cx - 2, baseY - 118, 18);

    // سلم خشبي
    ctx.strokeStyle = '#6b4a25'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 58, baseY - 6); ctx.lineTo(cx - 44, topY + 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 40, baseY - 6); ctx.lineTo(cx - 26, topY + 18); ctx.stroke();
    ctx.lineWidth = 2.4; ctx.strokeStyle = '#8a5a32';
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const x1 = cx - 58 + (14 * t), y1 = baseY - 6 - (bodyH - 24) * t;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + 18, y1); ctx.stroke();
    }

    // منصة خشبية فوق
    ctx.fillStyle = '#5b3a1f';
    ctx.beginPath(); ctx.ellipse(cx, topY + 6, topRx + 16, ry * 0.92 + 8, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#8a5a32';
    ctx.beginPath(); ctx.ellipse(cx, topY, topRx + 14, ry * 0.9 + 7, 0, 0, 6.3); ctx.fill();
    // ألواح المنصة
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, topY, topRx + 14, ry * 0.9 + 7, 0, 0, 6.3); ctx.clip();
    for (let i = -5; i <= 5; i++) {
      ctx.strokeStyle = 'rgba(60,36,16,0.45)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(cx - 110, topY + i * 8); ctx.lineTo(cx + 110, topY + i * 8); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,230,190,0.25)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, topY - 2, topRx + 12, ry * 0.86 + 5, 0, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();

    // سور خشبي قصير حوالين المنصة من ورا
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.06 + i * 0.11);
      const px = cx + Math.cos(a) * (topRx + 10), py = topY + Math.sin(a) * (ry * 0.9 + 5);
      if (Math.sin(a) > 0.25) continue;
      ctx.fillStyle = i % 2 ? '#7a4f28' : '#6b4a25';
      ctx.fillRect(px - 3.5, py - 26, 7, 26);
      ctx.fillStyle = 'rgba(255,220,180,0.18)';
      ctx.fillRect(px - 3.5, py - 26, 7, 3);
    }
    // حبل/حاجز
    ctx.strokeStyle = '#c8a06a'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - topRx - 8, topY - 22);
    ctx.quadraticCurveTo(cx, topY - ry - 16, cx + topRx + 8, topY - 22);
    ctx.stroke();

    // سارية علم
    ctx.strokeStyle = '#6b4a25'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx + 46, topY - 10); ctx.lineTo(cx + 46, topY - 96); ctx.stroke();
    ctx.fillStyle = '#c8402f';
    ctx.beginPath();
    ctx.moveTo(cx + 48, topY - 96);
    ctx.quadraticCurveTo(cx + 78, topY - 90, cx + 88, topY - 78);
    ctx.quadraticCurveTo(cx + 70, topY - 70, cx + 48, topY - 66);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f3c14a';
    ctx.beginPath(); ctx.arc(cx + 48, topY - 96, 3.4, 0, 6.3); ctx.fill();

    return { canvas: c, baseY, w: W, h: H };
  }

  /* ====================== برج الساحر ====================== */
  function wizardTower() {
    const hw = 128, hh = 64, H = 410, W = 2 * hw + 130;
    const c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, baseY = H - hh - 14;
    const rx = 80, ry = 40, bodyH = 182;

    // قاعدة
    ctx.fillStyle = '#4a4450';
    ctx.beginPath(); ctx.ellipse(cx, baseY, rx + 18, ry + 11, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#6b6478';
    ctx.beginPath(); ctx.ellipse(cx, baseY - 8, rx + 10, ry + 6, 0, 0, 6.3); ctx.fill();

    const topY = baseY - bodyH;
    const topRx = rx * 0.9;

    // البرج
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - rx, baseY - 8);
    ctx.quadraticCurveTo(cx - rx * 0.98, topY + 44, cx - topRx, topY);
    ctx.ellipse(cx, topY, topRx, ry * 0.88, 0, Math.PI, 0, true);
    ctx.quadraticCurveTo(cx + rx * 0.98, topY + 44, cx + rx, baseY - 8);
    ctx.ellipse(cx, baseY - 8, rx, ry, 0, 0, Math.PI, false);
    ctx.closePath();
    ctx.clip();
    const bg = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
    bg.addColorStop(0, '#9d94ad'); bg.addColorStop(0.3, '#7d7590');
    bg.addColorStop(0.72, '#544c63'); bg.addColorStop(1, '#332e3d');
    ctx.fillStyle = bg; ctx.fillRect(cx - rx - 4, topY - ry - 6, rx * 2 + 8, bodyH + ry * 2 + 20);
    // مداميك
    for (let i = 1; i < 10; i++) {
      const yy = topY + (bodyH / 10) * i;
      const k = 1 - (i / 10) * 0.12;
      ctx.strokeStyle = 'rgba(28,22,36,0.35)'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.ellipse(cx, yy, rx * k * 1.01, ry * 0.98 * k, 0, 0, Math.PI); ctx.stroke();
    }
    // بقع
    for (let i = 0; i < 30; i++) {
      const px = cx + rnd(-rx, rx), py = topY + rnd(0, bodyH);
      ctx.fillStyle = alpha(Math.random() < 0.5 ? '#241f2e' : '#8a7fa8', rnd(0.05, 0.2));
      ctx.beginPath(); ctx.ellipse(px, py, rnd(4, 12), rnd(3, 8), 0, 0, 6.3); ctx.fill();
    }
    ctx.restore();

    // شبابيك متوهجة
    const win = (wx, wy, w, h) => {
      ctx.fillStyle = '#1b1526';
      ctx.beginPath();
      ctx.moveTo(wx - w / 2, wy); ctx.lineTo(wx + w / 2, wy);
      ctx.lineTo(wx + w / 2, wy - h); ctx.quadraticCurveTo(wx, wy - h - w * 0.9, wx - w / 2, wy - h);
      ctx.closePath(); ctx.fill();
      const g = ctx.createLinearGradient(wx, wy, wx, wy - h);
      g.addColorStop(0, 'rgba(168,110,255,0.95)'); g.addColorStop(1, 'rgba(90,50,180,0.55)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(wx - w / 2 + 2, wy - 2); ctx.lineTo(wx + w / 2 - 2, wy - 2);
      ctx.lineTo(wx + w / 2 - 2, wy - h + 2); ctx.quadraticCurveTo(wx, wy - h - w * 0.6, wx - w / 2 + 2, wy - h + 2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#cbb6ff'; ctx.lineWidth = 1.6; ctx.stroke();
    };
    win(cx - 30, baseY - 60, 16, 26);
    win(cx + 26, baseY - 92, 16, 26);
    win(cx - 4, baseY - 140, 14, 22);

    // حجر أساس متوهج عند القاعدة
    ctx.strokeStyle = 'rgba(170,120,255,0.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, baseY - 12, rx + 2, ry + 2, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,190,255,0.45)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(cx, baseY - 16, rx - 2, ry, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();

    // شرفة علوية
    ctx.fillStyle = '#3b3548';
    ctx.beginPath(); ctx.ellipse(cx, topY + 8, topRx + 18, ry * 0.94 + 9, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#6b6478';
    ctx.beginPath(); ctx.ellipse(cx, topY, topRx + 16, ry * 0.9 + 8, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(120,80,190,0.35)';
    ctx.beginPath(); ctx.ellipse(cx, topY - 2, topRx + 4, ry * 0.8 + 3, 0, 0, 6.3); ctx.fill();

    // برج مدبب في الخلف (مش بيغطي الساحر)
    const sx = cx - 46;
    ctx.fillStyle = '#4a4458';
    ctx.beginPath();
    ctx.moveTo(sx - 26, topY - 6); ctx.lineTo(sx + 26, topY - 6);
    ctx.lineTo(sx + 18, topY - 96); ctx.lineTo(sx - 18, topY - 96);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.moveTo(sx + 6, topY - 6); ctx.lineTo(sx + 26, topY - 6);
    ctx.lineTo(sx + 18, topY - 96); ctx.lineTo(sx + 6, topY - 96);
    ctx.closePath(); ctx.fill();
    // سقف مخروطي بنفسجي
    const rg = ctx.createLinearGradient(sx - 30, topY - 96, sx + 30, topY - 150);
    rg.addColorStop(0, '#a97bff'); rg.addColorStop(0.5, '#6b3fc4'); rg.addColorStop(1, '#3b2071');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(sx - 32, topY - 92); ctx.lineTo(sx + 32, topY - 92);
    ctx.quadraticCurveTo(sx + 10, topY - 140, sx + 2, topY - 158);
    ctx.quadraticCurveTo(sx - 8, topY - 136, sx - 32, topY - 92);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx - 24, topY - 96); ctx.quadraticCurveTo(sx - 4, topY - 130, sx + 1, topY - 152); ctx.stroke();
    // كريستالة على القمة
    ctx.fillStyle = '#d9b6ff';
    ctx.beginPath();
    ctx.moveTo(sx + 2, topY - 172); ctx.lineTo(sx + 9, topY - 158);
    ctx.lineTo(sx + 2, topY - 150); ctx.lineTo(sx - 5, topY - 158); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();

    // حجر متوهج في نص الشرفة
    const cg = ctx.createRadialGradient(cx + 4, topY - 6, 1, cx + 4, topY - 6, 22);
    cg.addColorStop(0, 'rgba(230,200,255,0.9)'); cg.addColorStop(0.5, 'rgba(150,90,240,0.4)');
    cg.addColorStop(1, 'rgba(120,60,220,0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(cx + 4, topY - 6, 22, 0, 6.3); ctx.fill();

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

  const painters = { townhall, mine, cannon, wall, archer: archerTower, wizard: wizardTower };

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
    const fit = Math.min(this.scale.width / 2150, this.scale.height / 1800);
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
    Combat.init(this);
    Juice.init(this);
    if (typeof Pool !== 'undefined') Pool.init(this);
    if (typeof Spells !== 'undefined') Spells.init(this);
    if (typeof Hero !== 'undefined') Hero.init(this);
    if (typeof Campaign !== 'undefined') Campaign.init(this);
    if (typeof Survival !== 'undefined') Survival.init(this);
    Screens.init(this);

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

  /* ---------- كاميرا: إصبع واحد سحب، إصبعين زوم ---------- */
  bindCamera() {
    const cam = this.cameras.main;

    this.input.on('pointerdown', (p) => {
      if (BuildSystem.isPlacing()) { BuildSystem.onDown(p); return; }
      const pts = this.activePointers();
      if (pts.length >= 2) {
        this.pinching = this.pinchState();
        this.drag = null;
        return;
      }
      this.pinching = null;
      this.drag = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: 0 };
    });

    this.input.on('pointermove', (p) => {
      const pts = this.activePointers();

      /* إصبعين: تكبير/تصغير */
      if (pts.length >= 2) {
        const st = this.pinchState();
        if (!this.pinching) this.pinching = { d: st.d, mx: st.mx, my: st.my, zoom: cam.zoom };
        if (st.d > 0 && this.pinching.d > 0) {
          const z = Phaser.Math.Clamp(this.pinching.zoom * (st.d / this.pinching.d), this.minZoom, this.maxZoom);
          cam.setZoom(z);
          cam.scrollX += (this.pinching.mx - st.mx) / z;
          cam.scrollY += (this.pinching.my - st.my) / z;
        }
        this.pinching.d = st.d; this.pinching.mx = st.mx; this.pinching.my = st.my; this.pinching.zoom = cam.zoom;
        this.drag = null;
        return;
      }

      /* إصبع واحد: سحب الكاميرا */
      this.pinching = null;
      if (BuildSystem.isPlacing()) { BuildSystem.onMove(p); return; }
      if (!this.drag) {
        if (!p.isDown) return;
        this.drag = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: 0 };
      }
      const dx = p.x - this.drag.x, dy = p.y - this.drag.y;
      this.drag.moved = Math.max(this.drag.moved, Math.hypot(dx, dy));
      cam.scrollX = this.drag.sx - dx / cam.zoom;
      cam.scrollY = this.drag.sy - dy / cam.zoom;
    });

    const endDrag = (p) => {
      const moved = this.drag ? this.drag.moved : 0;
      this.drag = null;
      this.pinching = null;
      if (BuildSystem.isPlacing()) { BuildSystem.onUp(p); return; }
      if (typeof Campaign !== 'undefined' && Campaign.active && Campaign.aiming) {
        if (moved < 14) Campaign.deployAt(p.worldX, p.worldY);
        return;
      }
      if (typeof Spells !== 'undefined' && Spells.aiming) {
        if (moved < 14) Spells.castAt(p.worldX, p.worldY);
        return;
      }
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
      Math.min(this.scale.width / 2150, this.scale.height / 1800),
      this.scale.width / 1300), 0.34, 1.15);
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

    const rec = {
      type, c0, r0, spr, shadow,
      level: 1,
      power: UPGRADE[type].power(1),
      packs: 0, prodTimer: 0, bubble: null,
      upgrading: null, bar: null, workers: [], sparkTimer: null
    };
    for (let c = c0; c < c0 + def.cols; c++) {
      for (let r = r0; r < r0 + def.rows; r++) this.occupied[c + ',' + r] = rec;
    }
    this.placed.push(rec);
    if (typeof Combat !== 'undefined') Combat.attach(rec);
    if (typeof Sfx !== 'undefined') Sfx.build();
    if (typeof Screens !== 'undefined' && Screens.started) Screens.save();
    return rec;
  }

  update(time, delta) {
    const sdt = delta * (typeof Juice !== 'undefined' ? Juice.timeScale : 1);
    if (this.fall) this.fall.tilePositionY -= delta * 0.16;
    if (typeof Juice !== 'undefined') Juice.update();
    if (typeof Phase2 !== 'undefined') Phase2.tick(sdt);
    if (typeof Combat !== 'undefined') Combat.tick(sdt);
    if (typeof Spells !== 'undefined') Spells.tick(sdt);
    if (typeof Hero !== 'undefined') Hero.tick(sdt);
    if (typeof Campaign !== 'undefined') Campaign.tick(sdt);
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
    if (typeof Screens !== 'undefined' && Screens.started) Screens.save();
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
      if (typeof Sfx !== 'undefined') Sfx.coinBig();
      if (typeof Juice !== 'undefined') {
        const top = this.topOf(b);
        Juice.damage(top.x, top.y - 10, value, 'coin');
      }
      toast('+' + value + ' ذهب');
      if (typeof Screens !== 'undefined' && Screens.started) Screens.save();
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
    if (typeof Sfx !== 'undefined') Sfx.upgrade();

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
    if (typeof Screens !== 'undefined' && Screens.started) Screens.save();
    if (this.selected === b) this.refreshPanel();
  }
};
/* ===========================================================
   audio.js — المرحلة ٤: كل الأصوات بتتولد في الكود بـ Web Audio
   مفيش أي ملفات صوت — كله مذبذبات وضجيج متفلتر
   =========================================================== */
const Sfx = {
  ctx: null,
  master: null,
  noise: null,
  muted: false,
  ready: false,

  init() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      // مخزن ضجيج أبيض جاهز
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      this.ready = true;
    } catch (e) { this.ready = false; }
    return this.ctx;
  },

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  toggle() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return !this.muted;
  },

  /* ---------- أدوات ---------- */
  now() { return this.ctx ? this.ctx.currentTime : 0; },

  tone(freq, dur, opt) {
    if (!this.ready || this.muted) return;
    opt = opt || {};
    const t = this.now() + (opt.delay || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = opt.type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.to), t + dur);
    const vol = (opt.vol == null ? 0.3 : opt.vol);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (opt.filter) {
      const f = this.ctx.createBiquadFilter();
      f.type = opt.filter;
      f.frequency.value = opt.freq || 1200;
      f.Q.value = opt.q || 1;
      o.connect(f); node = f;
    }
    node.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  },

  burst(dur, opt) {
    if (!this.ready || this.muted) return;
    opt = opt || {};
    const t = this.now() + (opt.delay || 0);
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.playbackRate.value = opt.rate || 1;
    const f = this.ctx.createBiquadFilter();
    f.type = opt.filter || 'bandpass';
    f.frequency.setValueAtTime(opt.freq || 1800, t);
    if (opt.to) f.frequency.exponentialRampToValueAtTime(Math.max(60, opt.to), t + dur);
    f.Q.value = opt.q || 1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(opt.vol == null ? 0.3 : opt.vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t); s.stop(t + dur + 0.05);
  },

  /* ---------- الأصوات ---------- */
  sword() {                       // سيف بيخبط في درع
    this.burst(0.14, { freq: 2600, to: 900, q: 2.5, vol: 0.34, filter: 'bandpass' });
    this.tone(420, 0.12, { type: 'triangle', to: 180, vol: 0.16 });
    this.tone(1780, 0.09, { type: 'square', vol: 0.05, delay: 0.005 });
  },

  shield() {                      // ضربة اتصدت بالدرع
    this.burst(0.18, { freq: 1500, to: 600, q: 1.8, vol: 0.3, filter: 'bandpass' });
    this.tone(240, 0.16, { type: 'triangle', to: 120, vol: 0.18 });
    this.tone(980, 0.14, { type: 'sine', vol: 0.06 });
  },

  arrow() {                       // صفير السهم
    this.burst(0.26, { freq: 3200, to: 700, q: 6, vol: 0.16, filter: 'bandpass' });
    this.tone(1500, 0.16, { type: 'sine', to: 500, vol: 0.05 });
  },

  arrowHit() {                    // غرز السهم
    this.burst(0.09, { freq: 900, to: 300, q: 2, vol: 0.2 });
  },

  boom(big) {                     // دوي انفجار
    const v = big ? 0.55 : 0.36;
    this.burst(big ? 0.9 : 0.55, { freq: 900, to: 70, q: 0.7, vol: v, filter: 'lowpass' });
    this.tone(big ? 90 : 130, big ? 0.75 : 0.45, { type: 'sine', to: 34, vol: big ? 0.4 : 0.25 });
    if (big) this.tone(58, 0.9, { type: 'triangle', to: 28, vol: 0.22, delay: 0.03 });
  },

  cannon() {                      // المدفع
    this.burst(0.34, { freq: 1400, to: 120, q: 0.8, vol: 0.4, filter: 'lowpass' });
    this.tone(150, 0.3, { type: 'sine', to: 55, vol: 0.3 });
  },

  fire() {                        // كرة نار
    this.burst(0.4, { freq: 700, to: 1900, q: 0.9, vol: 0.2, filter: 'bandpass' });
    this.tone(320, 0.3, { type: 'sawtooth', to: 120, vol: 0.09 });
  },

  coin() {                        // رنين العملة
    this.tone(1180, 0.16, { type: 'sine', vol: 0.16 });
    this.tone(1760, 0.22, { type: 'sine', vol: 0.11, delay: 0.05 });
  },

  coinBig() {
    [1046, 1318, 1568, 2093].forEach((f, i) => this.tone(f, 0.22, { type: 'sine', vol: 0.12, delay: i * 0.055 }));
  },

  build() {                       // بناء
    this.burst(0.2, { freq: 500, to: 200, q: 1, vol: 0.28, filter: 'lowpass' });
    this.tone(320, 0.2, { type: 'triangle', to: 160, vol: 0.14 });
    this.tone(880, 0.18, { type: 'sine', vol: 0.06, delay: 0.06 });
  },

  upgrade() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.24, { type: 'triangle', vol: 0.1, delay: i * 0.075 }));
  },

  hammer() {
    this.burst(0.08, { freq: 2200, to: 800, q: 3, vol: 0.16 });
    this.tone(620, 0.07, { type: 'square', to: 300, vol: 0.05 });
  },

  rally() {                       // صيحة بداية الهجوم
    // نفخة بور (horn) + هتاف
    [196, 294, 392].forEach((f, i) => {
      this.tone(f, 0.55, { type: 'sawtooth', vol: 0.13, delay: i * 0.05, filter: 'lowpass', freq: 900 });
    });
    this.tone(196, 0.7, { type: 'sawtooth', to: 262, vol: 0.1, delay: 0.12, filter: 'lowpass', freq: 1200 });
    this.burst(0.75, { freq: 900, to: 400, q: 0.6, vol: 0.14, filter: 'bandpass', delay: 0.06 });
    // هتاف بعيد
    this.burst(0.5, { freq: 700, to: 1100, q: 0.9, vol: 0.1, filter: 'bandpass', delay: 0.35 });
  },

  victory() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.4, { type: 'triangle', vol: 0.12, delay: i * 0.12 }));
    this.tone(262, 0.8, { type: 'sine', vol: 0.1, delay: 0.1 });
  },

  defeat() {
    [392, 349, 294, 196].forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', vol: 0.12, delay: i * 0.16 }));
    this.tone(98, 1.1, { type: 'sine', to: 60, vol: 0.16, delay: 0.2 });
  },

  click() { this.tone(660, 0.06, { type: 'square', vol: 0.07 }); },
  star() { this.tone(1318, 0.18, { type: 'sine', vol: 0.1 }); },

  /* ---------- المرحلة ٥ ---------- */
  thunder() {                    // الصاعقة
    this.burst(0.9, { freq: 4200, to: 900, q: 0.8, vol: 0.45, filter: 'lowpass' });
    this.burst(0.4, { freq: 6000, to: 2000, q: 1.4, vol: 0.22, filter: 'highpass' });
    this.tone(74, 0.85, { type: 'sawtooth', to: 30, vol: 0.32 });
    this.tone(1400, 0.16, { type: 'square', to: 220, vol: 0.1 });
  },

  heal() {                       // دائرة الشفاء
    [523, 659, 784].forEach((f, i) => this.tone(f, 0.55, { type: 'sine', vol: 0.1, delay: i * 0.07 }));
    this.tone(1046, 0.7, { type: 'sine', vol: 0.07, delay: 0.2 });
  },

  rage() {                       // تعويذة الغضب
    this.tone(160, 0.55, { type: 'sawtooth', to: 480, vol: 0.16 });
    this.tone(240, 0.6, { type: 'square', to: 660, vol: 0.07, delay: 0.05 });
    this.burst(0.5, { freq: 700, to: 2400, q: 1.1, vol: 0.1, filter: 'bandpass' });
  },

  shout() {                      // صرخة البطل
    this.tone(220, 0.42, { type: 'sawtooth', to: 110, vol: 0.22 });
    this.burst(0.34, { freq: 1200, to: 400, q: 0.9, vol: 0.18, filter: 'bandpass' });
    this.tone(330, 0.3, { type: 'triangle', to: 160, vol: 0.1, delay: 0.04 });
  },

  breath() {                     // نفس التنين
    this.burst(0.5, { freq: 500, to: 1400, q: 0.7, vol: 0.16, filter: 'bandpass' });
  }
};
/* ===========================================================
   juice.js — المرحلة ٤: الإحساس السينمائي
   Hit-stop لحظي، اهتزاز شاشة، وأرقام ضرر طايرة
   =========================================================== */
const Juice = {
  init(scene) {
    this.scene = scene;
    this.timeScale = 1;
    this.stopUntil = 0;
    this.numbers = [];
  },

  /* سرعة اللعبة: بتتقلّ لحظة الضربة الكبيرة */
  hitStop(ms, strength) {
    const now = performance.now();
    if (now < this.stopUntil) return;
    this.timeScale = strength == null ? 0.08 : strength;
    this.stopUntil = now + (ms || 80);
    if (this.scene) {
      this.scene.tweens.timeScale = Math.max(0.35, this.timeScale);
      this.scene.time.timeScale = Math.max(0.35, this.timeScale);
    }
  },

  update() {
    if (this.timeScale < 1 && performance.now() > this.stopUntil) {
      this.timeScale = 1;
      if (this.scene) {
        this.scene.tweens.timeScale = 1;
        this.scene.time.timeScale = 1;
      }
    }
  },

  shake(dur, intensity) {
    if (this.scene) this.scene.cameras.main.shake(dur, intensity);
  },

  /* رقم ضرر بيطير لفوق */
  damage(x, y, amount, kind) {
    if (!this.scene) return;
    const n = Math.max(1, Math.round(amount));
    const style = {
      unit:     { color: '#fff3d0', stroke: '#4a2a00', size: 19 },
      shield:   { color: '#bfe8ff', stroke: '#123a55', size: 17 },
      building: { color: '#ffd08a', stroke: '#5a1a00', size: 18 },
      crit:     { color: '#ff9a6b', stroke: '#4a0d00', size: 24 },
      coin:     { color: '#ffe36b', stroke: '#5a3a00', size: 18 },
      heal:     { color: '#9dfd9d', stroke: '#0c3a10', size: 17 }
    }[kind || 'unit'];
    const txt = (kind === 'coin' || kind === 'heal' ? '+' : '-') + n;
    const t = this.scene.add.text(
      x + Art.rnd(-10, 10), y + Art.rnd(-8, 4), txt, {
        fontFamily: 'system-ui, Tahoma, sans-serif',
        fontSize: style.size + 'px',
        color: style.color,
        fontStyle: 'bold',
        stroke: style.stroke,
        strokeThickness: 4
      }
    ).setOrigin(0.5).setDepth(40000).setScale(0.6);
    this.scene.tweens.add({ targets: t, scale: 1, duration: 130, ease: 'Back.easeOut' });
    this.scene.tweens.add({
      targets: t,
      y: t.y - Art.rnd(34, 54),
      x: t.x + Art.rnd(-18, 18),
      alpha: 0,
      duration: 760,
      delay: 90,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy()
    });
  },

  /* كلمة كبيرة على الشاشة (زي «موجة جديدة») */
  banner(text, color) {
    if (!this.scene) return;
    const cam = this.scene.cameras.main;
    const t = this.scene.add.text(cam.width / 2, cam.height * 0.34, text, {
      fontFamily: 'system-ui, Tahoma, sans-serif',
      fontSize: '44px',
      color: color || '#ffe9b0',
      fontStyle: 'bold',
      stroke: '#20140a',
      strokeThickness: 7
    }).setOrigin(0.5).setScrollFactor(0).setDepth(45000).setScale(0.4).setAlpha(0);
    this.scene.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 260, ease: 'Back.easeOut' });
    this.scene.tweens.add({
      targets: t, alpha: 0, y: t.y - 40, duration: 700, delay: 850,
      onComplete: () => t.destroy()
    });
  }
};
/* ===========================================================
   unitart.js — المرحلة ٣: رسم الوحدات والمقذوفات والمؤثرات
   كل الفريمات مرسومة بالكود على كانفس، والحركة بتتعمل بتبديل
   التيكستشرز (run / atk / die) لكل وحدة.
   =========================================================== */
const UnitArt = (function () {
  const cv = Art.cv, rnd = Art.rnd, alpha = Art.alpha, shade = Art.shade;
  const TAU = Math.PI * 2;

  /* ---------- أدوات ---------- */
  function limb(ctx, x1, y1, x2, y2, w, color) {
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function joint(ctx, x, y, w, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, w, 0, TAU); ctx.fill();
  }
  function softShadow(ctx, cx, base, rx, ry, a) {
    const g = ctx.createRadialGradient(cx, base, 1, cx, base, rx);
    g.addColorStop(0, 'rgba(8,20,10,' + a + ')');
    g.addColorStop(1, 'rgba(8,20,10,0)');
    ctx.save(); ctx.translate(cx, base); ctx.scale(1, ry / rx); ctx.translate(-cx, -base);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, base, rx, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* ===========================================================
     الفارس المدرّع — knights
     =========================================================== */
  function knightFrame(p) {
    const W = 72, H = 90, c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2 - 1, base = H - 7;
    const bob = p.bob || 0, la = p.legA || 0, ra = p.legB || 0;
    const sword = p.sword || -0.9;
    const hipY = base - 31 + bob;

    softShadow(ctx, cx + 2, base, 22, 8, 0.45);

    ctx.save();
    if (p.tilt) { ctx.translate(cx, base); ctx.rotate(p.tilt); ctx.translate(-cx, -base); }
    if (p.alpha != null) ctx.globalAlpha = p.alpha;

    const leg = (hx, ang, dark) => {
      const kx = hx + Math.sin(ang) * 13, ky = hipY + Math.cos(ang) * 15;
      const fx = kx + Math.sin(ang * 0.35) * 4, fy = ky + 15;
      limb(ctx, hx, hipY, kx, ky, 9, dark ? '#5a646e' : '#6d7883');
      limb(ctx, kx, ky, fx, fy, 7.5, dark ? '#4a545d' : '#5b656f');
      joint(ctx, kx, ky, 4.6, '#8f9aa5');
      ctx.fillStyle = dark ? '#3a2b1c' : '#4a3722';
      ctx.beginPath();
      ctx.moveTo(fx - 4, fy); ctx.lineTo(fx + 7, fy);
      ctx.lineTo(fx + 6, fy + 4.5); ctx.lineTo(fx - 4.5, fy + 4.5);
      ctx.closePath(); ctx.fill();
    };
    leg(cx - 5, ra, true);
    leg(cx + 5, la, false);

    const shx = cx - 13 + (p.shieldX || 0), shy = hipY - 8;
    ctx.save();
    ctx.translate(shx, shy); ctx.rotate(p.shieldRot || -0.12);
    const sg = ctx.createLinearGradient(-11, -14, 11, 14);
    sg.addColorStop(0, '#eef4f8'); sg.addColorStop(0.45, '#b9c4cd');
    sg.addColorStop(1, '#6f7a85');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(0, -15); ctx.quadraticCurveTo(11, -13, 11, -2);
    ctx.quadraticCurveTo(11, 11, 0, 17);
    ctx.quadraticCurveTo(-11, 11, -11, -2);
    ctx.quadraticCurveTo(-11, -13, 0, -15);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3f4952'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = 'rgba(190,52,40,0.85)';
    ctx.fillRect(-11, -3, 22, 5);
    ctx.fillStyle = '#f3c14a';
    ctx.beginPath(); ctx.arc(0, -6, 4.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#a9750f'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(-1, -13); ctx.stroke();
    ctx.restore();

    const tg = ctx.createLinearGradient(cx - 11, hipY - 26, cx + 11, hipY);
    tg.addColorStop(0, '#f0f5f9'); tg.addColorStop(0.4, '#aab6c1');
    tg.addColorStop(0.75, '#6b7783'); tg.addColorStop(1, '#48525b');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(cx - 10, hipY + 2);
    ctx.quadraticCurveTo(cx - 12, hipY - 14, cx - 9, hipY - 24);
    ctx.lineTo(cx + 9, hipY - 24);
    ctx.quadraticCurveTo(cx + 12, hipY - 14, cx + 10, hipY + 2);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#39424a'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#5a3c22'; ctx.fillRect(cx - 10, hipY - 3, 20, 4);
    ctx.fillStyle = '#f3c14a'; ctx.fillRect(cx - 2.5, hipY - 3.5, 5, 5);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 6, hipY - 20); ctx.quadraticCurveTo(cx - 7, hipY - 10, cx - 5, hipY - 2); ctx.stroke();

    const px = cx + 9, py = hipY - 22;
    const pg = ctx.createRadialGradient(px - 2, py - 2, 1, px, py, 9);
    pg.addColorStop(0, '#f2f7fb'); pg.addColorStop(0.6, '#9aa6b1'); pg.addColorStop(1, '#525c66');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(px, py, 8, 7, -0.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#39424a'; ctx.lineWidth = 1.2; ctx.stroke();

    const ex = cx + 14, ey = hipY - 10 + (p.handY || 0);
    limb(ctx, px, py + 2, ex, ey, 6.5, '#7d8892');
    joint(ctx, ex, ey, 4.4, '#c8a074');
    ctx.save();
    ctx.translate(ex, ey); ctx.rotate(sword);
    ctx.fillStyle = '#6b4a25'; ctx.fillRect(-2.4, -2, 4.8, 11);
    ctx.fillStyle = '#f3c14a'; ctx.fillRect(-7, -3.5, 14, 3.4);
    const bg = ctx.createLinearGradient(-3, 0, 3, 0);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, '#d3dde6'); bg.addColorStop(1, '#8b97a2');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-3, -4); ctx.lineTo(3, -4); ctx.lineTo(2.4, -40); ctx.lineTo(0, -46); ctx.lineTo(-2.4, -40);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a555f'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.restore();

    const hy = hipY - 31;
    ctx.fillStyle = '#d8b48c';
    ctx.beginPath(); ctx.arc(cx, hy, 7.2, 0, TAU); ctx.fill();
    const hg = ctx.createLinearGradient(cx - 8, hy - 9, cx + 8, hy + 4);
    hg.addColorStop(0, '#f4f8fc'); hg.addColorStop(0.5, '#a9b5c0'); hg.addColorStop(1, '#5d6872');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(cx, hy - 1, 8.4, Math.PI, 0);
    ctx.lineTo(cx + 8.4, hy + 4);
    ctx.lineTo(cx - 8.4, hy + 4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a444c'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#1b2126';
    ctx.fillRect(cx - 6.4, hy + 0.5, 12.8, 2.6);
    ctx.fillStyle = '#c8402f';
    ctx.beginPath();
    ctx.moveTo(cx - 1, hy - 9);
    ctx.quadraticCurveTo(cx - 10, hy - 18, cx - 13, hy - 12);
    ctx.quadraticCurveTo(cx - 8, hy - 9, cx - 1, hy - 7);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8e2318';
    ctx.beginPath(); ctx.moveTo(cx - 1, hy - 8); ctx.quadraticCurveTo(cx - 8, hy - 15, cx - 12, hy - 11);
    ctx.quadraticCurveTo(cx - 7, hy - 9, cx - 1, hy - 7); ctx.closePath(); ctx.fill();

    ctx.restore();
    return c;
  }

  /* ===========================================================
     العملاق — giants
     =========================================================== */
  function giantFrame(p) {
    const W = 104, H = 126, c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, base = H - 8;
    const bob = p.bob || 0, la = p.legA || 0, ra = p.legB || 0;
    const hipY = base - 42 + bob;

    softShadow(ctx, cx, base, 34, 12, 0.5);

    ctx.save();
    if (p.tilt) { ctx.translate(cx, base); ctx.rotate(p.tilt); ctx.translate(-cx, -base); }
    if (p.alpha != null) ctx.globalAlpha = p.alpha;

    const skin = ctx.createLinearGradient(cx - 26, hipY - 50, cx + 26, hipY + 10);
    skin.addColorStop(0, '#e6bd91'); skin.addColorStop(0.45, '#c2926a'); skin.addColorStop(1, '#8a6242');
    const skinDark = '#7d5738';

    const leg = (hx, ang) => {
      const kx = hx + Math.sin(ang) * 15, ky = hipY + Math.cos(ang) * 20;
      const fx = kx + Math.sin(ang * 0.3) * 5, fy = ky + 20;
      limb(ctx, hx, hipY, kx, ky, 20, '#b98a62');
      limb(ctx, kx, ky, fx, fy, 16, '#a87a55');
      ctx.fillStyle = '#4c3520';
      ctx.beginPath();
      ctx.moveTo(fx - 10, fy); ctx.lineTo(fx + 12, fy);
      ctx.lineTo(fx + 11, fy + 8); ctx.lineTo(fx - 11, fy + 8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(fx - 10, fy, 21, 2.5);
    };
    leg(cx - 12, ra); leg(cx + 12, la);

    ctx.fillStyle = '#6b4a25';
    ctx.beginPath();
    ctx.moveTo(cx - 26, hipY + 4); ctx.lineTo(cx + 26, hipY + 4);
    ctx.lineTo(cx + 22, hipY + 22); ctx.lineTo(cx - 22, hipY + 22);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3f2a14'; ctx.lineWidth = 1.6;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * 10, hipY + 6); ctx.lineTo(cx + i * 9, hipY + 21); ctx.stroke();
    }
    ctx.fillStyle = '#f3c14a';
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(cx + i * 10, hipY + 8, 1.6, 0, TAU); ctx.fill(); }

    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(cx - 24, hipY + 6);
    ctx.quadraticCurveTo(cx - 32, hipY - 26, cx - 20, hipY - 46);
    ctx.quadraticCurveTo(cx, hipY - 56, cx + 20, hipY - 46);
    ctx.quadraticCurveTo(cx + 32, hipY - 26, cx + 24, hipY + 6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,50,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, hipY - 40); ctx.lineTo(cx, hipY + 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx - 11, hipY - 22, 9, 6, 0.2, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx + 11, hipY - 22, 9, 6, -0.2, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,235,210,0.3)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 16, hipY - 38); ctx.quadraticCurveTo(cx - 22, hipY - 20, cx - 18, hipY - 4); ctx.stroke();

    const armUp = p.armUp || 0;
    const arm = (side, ang) => {
      const sx = cx + side * 22, sy = hipY - 40;
      const ex = sx + side * Math.cos(ang) * 24, ey = sy + Math.sin(ang) * 26;
      limb(ctx, sx, sy, ex, ey, 15, '#c2926a');
      joint(ctx, sx, sy, 10, skin);
      ctx.fillStyle = '#b98a62';
      ctx.beginPath(); ctx.arc(ex, ey, 9.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = skinDark; ctx.lineWidth = 1.5; ctx.stroke();
      return [ex, ey];
    };
    arm(-1, 1.35 + armUp * 1.2);
    const a2 = arm(1, 1.35 + armUp * 1.2);
    if (p.club !== false) {
      ctx.save();
      ctx.translate(a2[0], a2[1]);
      ctx.rotate(1.15 - armUp * 1.1);
      ctx.fillStyle = '#5b3a1f';
      ctx.fillRect(-3.5, -6, 7, 44);
      const cg = ctx.createLinearGradient(-12, -30, 12, 6);
      cg.addColorStop(0, '#9c6a3c'); cg.addColorStop(1, '#4e3018');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.ellipse(0, -22, 13, 17, 0.15, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(255,220,180,0.25)';
      ctx.beginPath(); ctx.ellipse(-4, -28, 5, 7, 0.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#cfd6dd';
      [[-8, -14], [7, -18], [0, -34]].forEach(([sx2, sy2]) => {
        ctx.beginPath(); ctx.arc(sx2, sy2, 1.8, 0, TAU); ctx.fill();
      });
      ctx.restore();
    }

    const hy = hipY - 60;
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(cx, hy, 14, 0, TAU); ctx.fill();
    ctx.strokeStyle = skinDark; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#4a3524';
    ctx.beginPath();
    ctx.moveTo(cx - 12, hy + 2); ctx.quadraticCurveTo(cx, hy + 22, cx + 12, hy + 2);
    ctx.quadraticCurveTo(cx, hy + 12, cx - 12, hy + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2a1d12';
    ctx.beginPath(); ctx.arc(cx - 5, hy - 3, 2.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 5, hy - 3, 2.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx - 9, hy - 8); ctx.lineTo(cx - 2, hy - 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 9, hy - 8); ctx.lineTo(cx + 2, hy - 5); ctx.stroke();
    ctx.fillStyle = '#6b4a25';
    ctx.fillRect(cx - 14, hy - 12, 28, 4);
    ctx.fillStyle = '#f3c14a'; ctx.beginPath(); ctx.arc(cx, hy - 10, 2.4, 0, TAU); ctx.fill();

    ctx.restore();
    return c;
  }

  /* ===========================================================
     مفجّر الأسوار — wall breakers
     =========================================================== */
  function breakerFrame(p) {
    const W = 58, H = 74, c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, base = H - 6;
    const bob = p.bob || 0, la = p.legA || 0, ra = p.legB || 0;
    const hipY = base - 20 + bob;

    softShadow(ctx, cx, base, 16, 6, 0.45);

    ctx.save();
    if (p.tilt) { ctx.translate(cx, base); ctx.rotate(p.tilt); ctx.translate(-cx, -base); }
    if (p.alpha != null) ctx.globalAlpha = p.alpha;

    const green = ctx.createLinearGradient(cx - 10, hipY - 16, cx + 10, hipY + 6);
    green.addColorStop(0, '#a8d472'); green.addColorStop(0.5, '#74ad46'); green.addColorStop(1, '#43712a');

    const leg = (hx, ang) => {
      const kx = hx + Math.sin(ang) * 8, ky = hipY + Math.cos(ang) * 8;
      const fx = kx + Math.sin(ang * 0.4) * 3, fy = ky + 10;
      limb(ctx, hx, hipY, kx, ky, 6, '#5d9138');
      limb(ctx, kx, ky, fx, fy, 5, '#4e7c2e');
      ctx.fillStyle = '#4a3520';
      ctx.beginPath(); ctx.ellipse(fx, fy + 1, 4.4, 2.6, 0, 0, TAU); ctx.fill();
    };
    leg(cx - 4, ra); leg(cx + 4, la);

    ctx.fillStyle = green;
    ctx.beginPath();
    ctx.moveTo(cx - 8, hipY + 4);
    ctx.quadraticCurveTo(cx - 11, hipY - 10, cx - 7, hipY - 16);
    ctx.lineTo(cx + 7, hipY - 16);
    ctx.quadraticCurveTo(cx + 11, hipY - 10, cx + 8, hipY + 4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a5c22'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#7a4f28';
    ctx.fillRect(cx - 8, hipY - 8, 16, 5);
    ctx.fillStyle = '#c8a074';
    ctx.fillRect(cx - 2, hipY - 8, 4, 5);

    const lift = p.lift == null ? 1 : p.lift;
    const hx2 = cx + 2, hy2 = hipY - 16 - lift * 12;
    limb(ctx, cx - 7, hipY - 13, cx - 11, hipY - 6, 4.6, '#74ad46');
    limb(ctx, cx + 7, hipY - 13, hx2 + 6, hy2 + 4, 4.6, '#74ad46');
    limb(ctx, cx - 6, hipY - 14, hx2 - 8, hy2 + 4, 4.6, '#74ad46');

    const hy = hipY - 24;
    ctx.fillStyle = green;
    ctx.beginPath(); ctx.arc(cx, hy, 7.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3d6b24';
    ctx.beginPath(); ctx.arc(cx, hy - 1, 8.4, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillStyle = '#ffe14a';
    ctx.beginPath(); ctx.arc(cx - 3, hy + 1, 1.9, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 3, hy + 1, 1.9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#22180c';
    ctx.beginPath(); ctx.arc(cx - 3, hy + 1, 0.9, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 3, hy + 1, 0.9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath(); ctx.moveTo(cx - 3, hy + 4); ctx.lineTo(cx - 1, hy + 7); ctx.lineTo(cx + 1, hy + 4); ctx.closePath(); ctx.fill();

    if (p.bomb !== false) {
      const bx = hx2, by = hy2;
      const bg = ctx.createRadialGradient(bx - 3, by - 4, 1, bx, by, 9);
      bg.addColorStop(0, '#5a5a62'); bg.addColorStop(0.6, '#2a2a30'); bg.addColorStop(1, '#101014');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(bx, by, 8.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(bx - 2, by - 2, 5, Math.PI * 0.8, Math.PI * 1.6); ctx.stroke();
      ctx.strokeStyle = '#b08040'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx + 3, by - 7);
      ctx.quadraticCurveTo(bx + 9, by - 13, bx + 6, by - 17); ctx.stroke();
      const fg = ctx.createRadialGradient(bx + 6, by - 17, 0, bx + 6, by - 17, 5);
      fg.addColorStop(0, 'rgba(255,255,220,1)'); fg.addColorStop(0.4, 'rgba(255,170,40,0.9)');
      fg.addColorStop(1, 'rgba(255,120,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(bx + 6, by - 17, 5, 0, TAU); ctx.fill();
    }

    ctx.restore();
    return c;
  }

  /* ===========================================================
     أشكال صغيرة: مدفع، رامي، ساحر
     =========================================================== */
  function turretCannon() {
    const W = 150, H = 52, c = cv(W, H), ctx = c.getContext('2d');
    const cy = H / 2;
    const g = ctx.createLinearGradient(0, cy - 17, 0, cy + 17);
    g.addColorStop(0, '#98a3ad'); g.addColorStop(0.3, '#5c6670');
    g.addColorStop(0.7, '#333a42'); g.addColorStop(1, '#151a1f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(8, cy - 14); ctx.lineTo(126, cy - 12);
    ctx.lineTo(126, cy + 12); ctx.lineTo(8, cy + 16);
    ctx.closePath(); ctx.fill();
    [0.2, 0.55, 0.88].forEach(t => {
      const x = 8 + (118 * t);
      ctx.fillStyle = '#3d4750';
      ctx.fillRect(x - 6, cy - 16, 12, 32);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x - 6, cy - 16, 12, 3.5);
    });
    ctx.fillStyle = '#0d1116';
    ctx.beginPath(); ctx.ellipse(128, cy, 8, 12.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#39424b';
    ctx.beginPath(); ctx.ellipse(126, cy - 1.5, 6, 9.5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(14, cy - 11); ctx.lineTo(120, cy - 9.5); ctx.stroke();
    ctx.fillStyle = '#4a3520';
    ctx.beginPath(); ctx.arc(10, cy, 11, 0, TAU); ctx.fill();
    return c;
  }

  function archerFigure(draw) {
    const W = 46, H = 60, c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2 - 2, base = H - 4;
    limb(ctx, cx - 3, base - 16, cx - 5, base, 4.4, '#5b7d4a');
    limb(ctx, cx + 3, base - 16, cx + 5, base, 4.4, '#4e6f3e');
    const g = ctx.createLinearGradient(cx - 8, base - 34, cx + 8, base - 12);
    g.addColorStop(0, '#8fbf62'); g.addColorStop(1, '#3f6a2c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - 7, base - 13); ctx.lineTo(cx + 7, base - 13);
    ctx.lineTo(cx + 6, base - 32); ctx.lineTo(cx - 6, base - 32); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(cx + 9, base - 26, 12, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,225,0.85)'; ctx.lineWidth = 1.1;
    const pull = draw ? 5 : 0;
    ctx.beginPath();
    ctx.moveTo(cx + 12.5, base - 37); ctx.lineTo(cx + 5 - pull, base - 26); ctx.lineTo(cx + 12.5, base - 15);
    ctx.stroke();
    if (draw) {
      ctx.strokeStyle = '#c9a06a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx + 4, base - 26); ctx.lineTo(cx + 20, base - 26); ctx.stroke();
      ctx.fillStyle = '#dfe7ee';
      ctx.beginPath(); ctx.moveTo(cx + 22, base - 26); ctx.lineTo(cx + 17, base - 28.5);
      ctx.lineTo(cx + 17, base - 23.5); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#e8bb8f';
    ctx.beginPath(); ctx.arc(cx, base - 37, 6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4e7c34';
    ctx.beginPath(); ctx.arc(cx, base - 38, 6.8, Math.PI * 0.98, Math.PI * 2.02); ctx.fill();
    ctx.fillStyle = '#c8402f';
    ctx.beginPath(); ctx.moveTo(cx + 1, base - 44); ctx.quadraticCurveTo(cx - 9, base - 50, cx - 11, base - 44);
    ctx.quadraticCurveTo(cx - 6, base - 43, cx + 1, base - 42); ctx.closePath(); ctx.fill();
    return c;
  }

  function wizardFigure() {
    const W = 50, H = 64, c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2 - 1, base = H - 4;
    const g = ctx.createLinearGradient(cx - 11, base - 40, cx + 11, base);
    g.addColorStop(0, '#7a5cc4'); g.addColorStop(0.55, '#4b3389'); g.addColorStop(1, '#2b1d52');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - 12, base); ctx.lineTo(cx + 12, base);
    ctx.lineTo(cx + 8, base - 34); ctx.lineTo(cx - 8, base - 34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f3c14a';
    ctx.fillRect(cx - 10, base - 24, 20, 3);
    limb(ctx, cx - 7, base - 30, cx - 12, base - 20, 4.6, '#4b3389');
    limb(ctx, cx + 7, base - 30, cx + 13, base - 22, 4.6, '#4b3389');
    ctx.fillStyle = '#e8bb8f';
    ctx.beginPath(); ctx.arc(cx, base - 39, 6.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#efe6ff';
    ctx.beginPath();
    ctx.moveTo(cx - 11, base - 42); ctx.lineTo(cx + 11, base - 42);
    ctx.lineTo(cx + 2, base - 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6b4fa8';
    ctx.beginPath();
    ctx.moveTo(cx - 11, base - 42); ctx.lineTo(cx + 11, base - 42);
    ctx.lineTo(cx + 9, base - 45); ctx.lineTo(cx - 9, base - 45); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6b4a25'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(cx + 14, base - 4); ctx.lineTo(cx + 16, base - 34); ctx.stroke();
    const og = ctx.createRadialGradient(cx + 16, base - 36, 0, cx + 16, base - 36, 7);
    og.addColorStop(0, 'rgba(255,240,255,1)'); og.addColorStop(0.35, 'rgba(180,120,255,0.9)');
    og.addColorStop(1, 'rgba(120,60,220,0)');
    ctx.fillStyle = og;
    ctx.beginPath(); ctx.arc(cx + 16, base - 36, 7, 0, TAU); ctx.fill();
    return c;
  }

  /* ===========================================================
     مقذوفات ومؤثرات
     =========================================================== */
  function arrowTex() {
    const W = 40, H = 12, c = cv(W, H), ctx = c.getContext('2d');
    const cy = H / 2;
    ctx.fillStyle = '#a97c48'; ctx.fillRect(4, cy - 1, 26, 2);
    ctx.fillStyle = '#dfe7ee';
    ctx.beginPath(); ctx.moveTo(38, cy); ctx.lineTo(28, cy - 4); ctx.lineTo(28, cy + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8402f';
    ctx.beginPath(); ctx.moveTo(2, cy - 5); ctx.lineTo(10, cy - 1); ctx.lineTo(10, cy + 1); ctx.lineTo(2, cy + 5); ctx.closePath(); ctx.fill();
    return c;
  }
  function ballTex() {
    const S = 22, c = cv(S, S), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(S * 0.35, S * 0.32, 1, S / 2, S / 2, S / 2);
    g.addColorStop(0, '#8d949c'); g.addColorStop(0.5, '#3a4046'); g.addColorStop(1, '#0d1013');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 1, 0, TAU); ctx.fill();
    return c;
  }
  function fireTex() {
    const S = 34, c = cv(S, S), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(S / 2, S / 2, 1, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,255,245,1)'); g.addColorStop(0.25, 'rgba(255,230,130,1)');
    g.addColorStop(0.55, 'rgba(255,140,30,0.92)'); g.addColorStop(1, 'rgba(200,50,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(255,190,80,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const a = rnd(0, TAU);
      ctx.beginPath();
      ctx.moveTo(S / 2 + Math.cos(a) * 6, S / 2 + Math.sin(a) * 6);
      ctx.lineTo(S / 2 + Math.cos(a) * 14, S / 2 + Math.sin(a) * 14);
      ctx.stroke();
    }
    return c;
  }
  function muzzleTex() {
    const W = 56, H = 44, c = cv(W, H), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(W * 0.3, H / 2, 1, W * 0.3, H / 2, W * 0.7);
    g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.3, 'rgba(255,214,90,0.95)');
    g.addColorStop(0.6, 'rgba(255,130,20,0.6)'); g.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(6, H / 2);
    ctx.lineTo(30, H / 2 - 7); ctx.lineTo(54, H / 2 - 2);
    ctx.lineTo(54, H / 2 + 2); ctx.lineTo(30, H / 2 + 7);
    ctx.closePath(); ctx.fill();
    return c;
  }
  function smokeTex() {
    const S = 64, c = cv(S, S), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(210,205,196,0.85)');
    g.addColorStop(0.5, 'rgba(150,146,138,0.45)');
    g.addColorStop(1, 'rgba(110,106,100,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    return c;
  }
  function scorchTex() {
    const W = 220, H = 120, c = cv(W, H), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W / 2);
    g.addColorStop(0, 'rgba(24,16,10,0.85)');
    g.addColorStop(0.55, 'rgba(38,26,14,0.55)');
    g.addColorStop(1, 'rgba(50,36,20,0)');
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(1, 0.55); ctx.translate(-W / 2, -H / 2);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(W / 2, H / 2, W / 2, 0, TAU); ctx.fill();
    ctx.restore();
    for (let i = 0; i < 40; i++) {
      const a = rnd(0, TAU), r = rnd(10, 90);
      ctx.fillStyle = 'rgba(20,14,8,' + rnd(0.1, 0.4) + ')';
      ctx.beginPath();
      ctx.ellipse(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * 0.5, rnd(4, 14), rnd(3, 8), a, 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 12; i++) {
      const a = rnd(0, TAU), r = rnd(0, 70);
      ctx.fillStyle = 'rgba(255,' + Math.floor(rnd(90, 170)) + ',40,' + rnd(0.3, 0.8) + ')';
      ctx.beginPath();
      ctx.arc(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * 0.5, rnd(1.4, 3), 0, TAU);
      ctx.fill();
    }
    return c;
  }
  function rubbleTex(size) {
    const W = size === 1 ? 110 : size === 2 ? 150 : 200;
    const H = size === 1 ? 74 : size === 2 ? 96 : 124;
    const c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, base = H - 10;
    const g = ctx.createRadialGradient(cx, base - 6, 4, cx, base - 6, W * 0.45);
    g.addColorStop(0, 'rgba(30,20,12,0.75)'); g.addColorStop(1, 'rgba(40,28,16,0)');
    ctx.save(); ctx.translate(cx, base); ctx.scale(1, 0.5); ctx.translate(-cx, -base);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, base, W * 0.45, 0, TAU); ctx.fill();
    ctx.restore();
    const n = size * 7;
    for (let i = 0; i < n; i++) {
      const px = cx + rnd(-W * 0.36, W * 0.36);
      const py = base + rnd(-6, 6);
      const w = rnd(10, 26), h = rnd(7, 15);
      const sg = ctx.createLinearGradient(px - w, py - h, px + w, py);
      sg.addColorStop(0, '#a9a094'); sg.addColorStop(0.6, '#6f675c'); sg.addColorStop(1, '#3b342c');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(px - w / 2, py);
      ctx.lineTo(px - w / 2 + rnd(2, 6), py - h);
      ctx.lineTo(px + w / 2 - rnd(2, 5), py - h + rnd(-2, 3));
      ctx.lineTo(px + w / 2, py);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(30,24,18,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,220,0.12)';
      ctx.fillRect(px - w / 2 + 2, py - h + 1, w - 6, 2);
    }
    for (let i = 0; i < 5; i++) {
      const px = cx + rnd(-W * 0.3, W * 0.3), py = base + rnd(-4, 4);
      ctx.save(); ctx.translate(px, py); ctx.rotate(rnd(-0.5, 0.5));
      ctx.fillStyle = '#3a2a1c';
      ctx.fillRect(-rnd(10, 22), -3, rnd(20, 44), 5);
      ctx.restore();
    }
    for (let i = 0; i < 6; i++) {
      const px = cx + rnd(-W * 0.2, W * 0.2), py = base - rnd(6, 24);
      ctx.fillStyle = 'rgba(120,116,110,' + rnd(0.05, 0.16) + ')';
      ctx.beginPath(); ctx.arc(px, py, rnd(6, 16), 0, TAU); ctx.fill();
    }
    return c;
  }

  /* ===========================================================
     تسجيل كل التيكستشرات
     =========================================================== */
  function register(scene) {
    const add = (key, canvas) => { if (!scene.textures.exists(key)) scene.textures.addCanvas(key, canvas); };
    const frames = { knight: {}, giant: {}, breaker: {} };

    const kRun = [];
    for (let i = 0; i < 6; i++) {
      const ph = i / 6;
      kRun.push(knightFrame({
        legA: Math.sin(ph * TAU) * 0.62,
        legB: -Math.sin(ph * TAU) * 0.62,
        bob: Math.abs(Math.sin(ph * TAU * 2)) * -1.6,
        sword: -0.9 + Math.sin(ph * TAU) * 0.12,
        shieldX: Math.sin(ph * TAU) * 1.4
      }));
    }
    const kAtk = [
      knightFrame({ legA: 0.35, legB: -0.3, sword: -2.3, handY: -6, bob: -1 }),
      knightFrame({ legA: 0.45, legB: -0.35, sword: -1.6, handY: -8, bob: -2 }),
      knightFrame({ legA: 0.6, legB: -0.5, sword: 0.85, handY: 4, bob: 0 }),
      knightFrame({ legA: 0.5, legB: -0.4, sword: 0.4, handY: 1, bob: 0 })
    ];
    const kDie = [
      knightFrame({ legA: 0.3, legB: -0.2, tilt: 0.35, alpha: 1, sword: 0.6 }),
      knightFrame({ legA: 0.2, legB: -0.1, tilt: 0.9, alpha: 0.95, sword: 1.1 }),
      knightFrame({ legA: 0.1, legB: 0, tilt: 1.4, alpha: 0.85, sword: 1.5 }),
      knightFrame({ legA: 0, legB: 0, tilt: 1.55, alpha: 0.6, sword: 1.6 }),
      knightFrame({ legA: 0, legB: 0, tilt: 1.6, alpha: 0.25, sword: 1.6 })
    ];

    const gRun = [];
    for (let i = 0; i < 6; i++) {
      const ph = i / 6;
      gRun.push(giantFrame({
        legA: Math.sin(ph * TAU) * 0.42,
        legB: -Math.sin(ph * TAU) * 0.42,
        bob: Math.abs(Math.sin(ph * TAU * 2)) * -2.4,
        armUp: Math.sin(ph * TAU) * 0.1
      }));
    }
    const gAtk = [
      giantFrame({ legA: 0.2, legB: -0.2, armUp: 0.6, bob: -2 }),
      giantFrame({ legA: 0.25, legB: -0.25, armUp: 1.0, bob: -4 }),
      giantFrame({ legA: 0.3, legB: -0.3, armUp: -0.25, bob: 2 }),
      giantFrame({ legA: 0.25, legB: -0.25, armUp: -0.1, bob: 1 })
    ];
    const gDie = [
      giantFrame({ tilt: -0.25, alpha: 1 }),
      giantFrame({ tilt: -0.7, alpha: 0.95 }),
      giantFrame({ tilt: -1.2, alpha: 0.8 }),
      giantFrame({ tilt: -1.5, alpha: 0.55 }),
      giantFrame({ tilt: -1.6, alpha: 0.2 })
    ];

    const bRun = [];
    for (let i = 0; i < 6; i++) {
      const ph = i / 6;
      bRun.push(breakerFrame({
        legA: Math.sin(ph * TAU) * 0.9,
        legB: -Math.sin(ph * TAU) * 0.9,
        bob: Math.abs(Math.sin(ph * TAU * 2)) * -1.4,
        lift: 1 + Math.sin(ph * TAU * 2) * 0.12
      }));
    }
    const bAtk = [
      breakerFrame({ legA: 0.4, legB: -0.4, lift: 0.4 }),
      breakerFrame({ legA: 0.2, legB: -0.2, lift: 0.1, bomb: true }),
      breakerFrame({ legA: 0, legB: 0, lift: 0, bomb: false }),
      breakerFrame({ legA: 0, legB: 0, lift: 0.2, bomb: false })
    ];
    const bDie = [
      breakerFrame({ tilt: 0.4, alpha: 1 }),
      breakerFrame({ tilt: 1.0, alpha: 0.9 }),
      breakerFrame({ tilt: 1.5, alpha: 0.7 }),
      breakerFrame({ tilt: 1.6, alpha: 0.4 }),
      breakerFrame({ tilt: 1.6, alpha: 0.15 })
    ];

    const store = (type, mode, arr) => {
      frames[type][mode] = [];
      arr.forEach((canvas, i) => {
        const key = type + '_' + mode + '_' + i;
        add(key, canvas);
        frames[type][mode].push(key);
      });
    };
    store('knight', 'run', kRun); store('knight', 'atk', kAtk); store('knight', 'die', kDie);
    store('giant', 'run', gRun); store('giant', 'atk', gAtk); store('giant', 'die', gDie);
    store('breaker', 'run', bRun); store('breaker', 'atk', bAtk); store('breaker', 'die', bDie);

    add('arrow', arrowTex());
    add('cball', ballTex());
    add('fireball', fireTex());
    add('muzzle', muzzleTex());
    add('smoke', smokeTex());
    add('scorch', scorchTex());

    add('turret_cannon', turretCannon());
    add('turret_archer', archerFigure(false));
    add('turret_archer_draw', archerFigure(true));
    add('turret_wizard', wizardFigure());

    add('rubble1', rubbleTex(1));
    add('rubble2', rubbleTex(2));
    add('rubble3', rubbleTex(3));

    return frames;
  }

  return { register, knightFrame, giantFrame, breakerFrame };
})();
/* ===========================================================
   unitart5.js — المرحلة ٥: رسم البطل (الملك البربري) والتنين الطائر
   كل الفريمات مرسومة بالكود على كانفس زي باقي الوحدات.
   =========================================================== */
const UnitArt5 = (function () {
  const cv = Art.cv, rnd = Art.rnd;
  const TAU = Math.PI * 2;

  function limb(ctx, x1, y1, x2, y2, w, color) {
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function joint(ctx, x, y, w, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, w, 0, TAU); ctx.fill();
  }
  function softShadow(ctx, cx, base, rx, ry, a) {
    const g = ctx.createRadialGradient(cx, base, 1, cx, base, rx);
    g.addColorStop(0, 'rgba(8,20,10,' + a + ')');
    g.addColorStop(1, 'rgba(8,20,10,0)');
    ctx.save(); ctx.translate(cx, base); ctx.scale(1, ry / rx); ctx.translate(-cx, -base);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, base, rx, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* ===========================================================
     الملك البربري — بطل القرية
     =========================================================== */
  function heroFrame(p) {
    const W = 150, H = 196, c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, base = H - 12;
    const bob = p.bob || 0;
    const la = p.legA || 0, lb = p.legB || 0;
    const armA = p.armA == null ? 0.35 : p.armA;      // ذراع الشمال (المطرقة)
    const armB = p.armB == null ? -0.25 : p.armB;
    const hipY = base - 62 + bob;

    const skin = '#c98b5e', skinDark = '#a86f47', skinLight = '#e0a273';
    const fur = '#5a4130', furLight = '#7a5b41';
    const steel = '#9aa7b4', steelDark = '#5d6b78', gold = '#f2c249';

    softShadow(ctx, cx + 2, base, 44, 14, 0.5);

    ctx.save();
    if (p.tilt) { ctx.translate(cx, base); ctx.rotate(p.tilt); ctx.translate(-cx, -base); }
    if (p.alpha != null) ctx.globalAlpha = p.alpha;

    /* عباءة حمرا ورا */
    const capeSway = (p.cape || 0) * 6;
    const cg = ctx.createLinearGradient(cx - 40, hipY - 40, cx + 40, base);
    cg.addColorStop(0, '#9e2b22'); cg.addColorStop(0.55, '#7d1f18'); cg.addColorStop(1, '#4e120e');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(cx - 26, hipY - 44);
    ctx.quadraticCurveTo(cx - 46 - capeSway, hipY + 10, cx - 34 - capeSway, base - 6);
    ctx.lineTo(cx + 34 + capeSway, base - 6);
    ctx.quadraticCurveTo(cx + 46 + capeSway, hipY + 10, cx + 26, hipY - 44);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,8,6,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    // فرو على أطراف العباءة
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.moveTo(cx - 34 - capeSway, base - 6);
    ctx.quadraticCurveTo(cx, base + 4, cx + 34 + capeSway, base - 6);
    ctx.quadraticCurveTo(cx, base - 2, cx - 34 - capeSway, base - 6);
    ctx.fill();

    /* رجلين */
    const leg = (hx, ang, dark) => {
      const kx = hx + Math.sin(ang) * 17, ky = hipY + Math.cos(ang) * 22;
      const fx = kx + Math.sin(ang * 0.3) * 5, fy = ky + 24;
      limb(ctx, hx, hipY, kx, ky, 17, dark ? skinDark : skin);
      limb(ctx, kx, ky, fx, fy, 14, dark ? skinDark : skin);
      joint(ctx, kx, ky, 8, dark ? skinDark : skinLight);
      // جزمة فرو
      ctx.fillStyle = dark ? '#3f2c1e' : fur;
      ctx.beginPath();
      ctx.moveTo(fx - 11, fy - 3); ctx.lineTo(fx + 12, fy - 3);
      ctx.lineTo(fx + 13, fy + 10); ctx.lineTo(fx - 12, fy + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = furLight;
      ctx.fillRect(fx - 12, fy - 6, 25, 6);
    };
    leg(cx - 11, lb, true);
    leg(cx + 11, la, false);

    /* جسم */
    const bg = ctx.createLinearGradient(cx - 30, hipY - 50, cx + 30, hipY + 6);
    bg.addColorStop(0, skinLight); bg.addColorStop(0.5, skin); bg.addColorStop(1, skinDark);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(cx - 30, hipY - 46);
    ctx.quadraticCurveTo(cx - 36, hipY - 18, cx - 22, hipY + 4);
    ctx.lineTo(cx + 22, hipY + 4);
    ctx.quadraticCurveTo(cx + 36, hipY - 18, cx + 30, hipY - 46);
    ctx.quadraticCurveTo(cx, hipY - 58, cx - 30, hipY - 46);
    ctx.closePath(); ctx.fill();
    // عضلات
    ctx.strokeStyle = 'rgba(120,64,34,0.45)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(cx - 16, hipY - 34); ctx.quadraticCurveTo(cx, hipY - 28, cx + 16, hipY - 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, hipY - 26); ctx.lineTo(cx, hipY - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 14, hipY - 14); ctx.lineTo(cx + 14, hipY - 14); ctx.stroke();
    // حزام
    ctx.fillStyle = '#4a3320';
    ctx.fillRect(cx - 24, hipY - 4, 48, 13);
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.arc(cx, hipY + 2, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8a6510'; ctx.lineWidth = 1.6; ctx.stroke();

    /* درع كتف */
    const pad = (px, py, s) => {
      ctx.save(); ctx.translate(px, py); ctx.scale(s, s);
      const g = ctx.createLinearGradient(-16, -12, 16, 14);
      g.addColorStop(0, '#cfd8e0'); g.addColorStop(0.5, steel); g.addColorStop(1, steelDark);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-18, -6); ctx.quadraticCurveTo(-14, -20, 0, -20);
      ctx.quadraticCurveTo(16, -20, 18, -4);
      ctx.quadraticCurveTo(10, 12, 0, 14);
      ctx.quadraticCurveTo(-12, 12, -18, -6);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#39434d'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = gold;
      ctx.beginPath(); ctx.arc(0, -4, 4, 0, TAU); ctx.fill();
      ctx.restore();
    };

    /* ذراع المطرقة (الشمال) */
    const shx = cx - 28, shy = hipY - 40;
    const ex = shx + Math.sin(armA) * 26, ey = shy + Math.cos(armA) * 26;
    const hx = ex + Math.sin(armA + 0.5) * 24, hy = ey + Math.cos(armA + 0.5) * 24;
    limb(ctx, shx, shy, ex, ey, 15, skin);
    limb(ctx, ex, ey, hx, hy, 13, skinDark);
    joint(ctx, ex, ey, 8, skinLight);

    /* المطرقة */
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate((p.hammer || 0) + (armA * 0.55) - 0.9);
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(-3.5, -6, 7, 58);
    ctx.fillStyle = '#8a5f34';
    ctx.fillRect(-2, -6, 2.4, 58);
    const hg = ctx.createLinearGradient(-22, -26, 22, -8);
    hg.addColorStop(0, '#cfd8e0'); hg.addColorStop(0.55, steel); hg.addColorStop(1, '#4d5a66');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-21, -30); ctx.lineTo(21, -30); ctx.lineTo(25, -12); ctx.lineTo(-25, -12);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2f3941'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = gold;
    ctx.fillRect(-21, -26, 42, 4);
    ctx.restore();

    pad(shx - 2, shy - 2, 1.05);

    /* ذراع التانية */
    const shx2 = cx + 28, shy2 = hipY - 40;
    const ex2 = shx2 + Math.sin(armB) * 22, ey2 = shy2 + Math.cos(armB) * 24;
    limb(ctx, shx2, shy2, ex2, ey2, 15, skinDark);
    joint(ctx, ex2, ey2, 8, skin);
    pad(shx2 + 2, shy2 - 2, 1.05);

    /* رقبة + راس */
    const headY = hipY - 66 + bob;
    limb(ctx, cx, hipY - 48, cx, headY + 12, 20, skin);
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.ellipse(cx, headY, 19, 20, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = skinLight;
    ctx.beginPath(); ctx.ellipse(cx - 5, headY - 4, 10, 11, -0.3, 0, TAU); ctx.fill();
    // دقن
    ctx.fillStyle = '#d9a05a';
    ctx.beginPath();
    ctx.moveTo(cx - 17, headY + 4);
    ctx.quadraticCurveTo(cx - 15, headY + 28, cx, headY + 30);
    ctx.quadraticCurveTo(cx + 15, headY + 28, cx + 17, headY + 4);
    ctx.quadraticCurveTo(cx, headY + 16, cx - 17, headY + 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b47f3f';
    ctx.beginPath();
    ctx.moveTo(cx - 9, headY + 12);
    ctx.quadraticCurveTo(cx, headY + 26, cx + 9, headY + 12);
    ctx.quadraticCurveTo(cx, headY + 18, cx - 9, headY + 12);
    ctx.fill();
    // عينين
    ctx.fillStyle = '#2b1b10';
    ctx.beginPath(); ctx.arc(cx - 7, headY - 3, 2.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 7, headY - 3, 2.4, 0, TAU); ctx.fill();
    // حواج
    ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 12, headY - 9); ctx.lineTo(cx - 3, headY - 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 12, headY - 9); ctx.lineTo(cx + 3, headY - 7); ctx.stroke();

    /* تاج */
    const cwy = headY - 20;
    const tg = ctx.createLinearGradient(cx - 20, cwy - 12, cx + 20, cwy + 6);
    tg.addColorStop(0, '#ffe28a'); tg.addColorStop(0.5, gold); tg.addColorStop(1, '#b78413');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cwy + 4);
    ctx.lineTo(cx - 20, cwy - 8);
    ctx.lineTo(cx - 11, cwy + 1);
    ctx.lineTo(cx - 4, cwy - 12);
    ctx.lineTo(cx + 4, cwy + 1);
    ctx.lineTo(cx + 12, cwy - 10);
    ctx.lineTo(cx + 20, cwy + 2);
    ctx.lineTo(cx + 20, cwy + 4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a6510'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(cx, cwy + 1, 3.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7fe3ff';
    ctx.beginPath(); ctx.arc(cx - 13, cwy - 1, 2.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 13, cwy - 1, 2.4, 0, TAU); ctx.fill();

    ctx.restore();
    return c;
  }

  /* ===========================================================
     التنين الطائر — وحدة الجو
     =========================================================== */
  function dragonFrame(p) {
    const W = 190, H = 158, c = cv(W, H), ctx = c.getContext('2d');
    const cx = W / 2, cy = 74 + (p.bob || 0);
    const flap = p.wing == null ? 0.5 : p.wing;          // 0 = مضموم، 1 = مفتوح
    const dark = '#1f4a3c', mid = '#2e6b52', light = '#479372', belly = '#9ad6a8';

    ctx.save();
    if (p.tilt) { ctx.translate(cx, cy); ctx.rotate(p.tilt); ctx.translate(-cx, -cy); }
    if (p.alpha != null) ctx.globalAlpha = p.alpha;

    /* الجناح البعيد */
    const wing = (side, alphaK, scaleK) => {
      ctx.save();
      ctx.globalAlpha = (ctx.globalAlpha) * alphaK;
      ctx.translate(cx + side * 6, cy - 6);
      ctx.rotate(side * (0.25 + flap * 0.9) * 0.75);
      ctx.scale(side * scaleK, scaleK);
      const wg = ctx.createLinearGradient(0, -20, 70, 26);
      wg.addColorStop(0, mid); wg.addColorStop(0.6, dark); wg.addColorStop(1, '#16362c');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(34, -46 - flap * 16, 74, -22 - flap * 26);
      ctx.quadraticCurveTo(58, -4, 62, 16 + flap * 4);
      ctx.quadraticCurveTo(38, 4, 22, 14);
      ctx.quadraticCurveTo(12, 8, 0, 10);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#0f2a22'; ctx.lineWidth = 2; ctx.stroke();
      // عروق الجناح
      ctx.strokeStyle = 'rgba(140,200,170,0.35)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(66, -18 - flap * 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, 4); ctx.lineTo(60, 12 + flap * 3); ctx.stroke();
      ctx.restore();
    };
    wing(-1, 0.75, 0.92);

    /* الديل */
    ctx.strokeStyle = mid; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 24, cy + 14);
    ctx.quadraticCurveTo(cx + 58, cy + 20, cx + 74, cy - 2);
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(cx + 74, cy - 2);
    ctx.lineTo(cx + 92, cy - 12);
    ctx.lineTo(cx + 86, cy + 4);
    ctx.lineTo(cx + 94, cy + 8);
    ctx.lineTo(cx + 72, cy + 10);
    ctx.closePath(); ctx.fill();

    /* جسم */
    const bg = ctx.createLinearGradient(cx - 20, cy - 24, cx + 20, cy + 26);
    bg.addColorStop(0, light); bg.addColorStop(0.45, mid); bg.addColorStop(1, dark);
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 34, 22, -0.12, 0, TAU); ctx.fill();
    // بطن
    ctx.fillStyle = belly;
    ctx.beginPath(); ctx.ellipse(cx + 2, cy + 12, 24, 11, -0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(40,80,60,0.35)'; ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 9, cy + 4);
      ctx.lineTo(cx + i * 9 + 1, cy + 20);
      ctx.stroke();
    }

    /* رقبة + راس */
    ctx.strokeStyle = mid; ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy - 4);
    ctx.quadraticCurveTo(cx - 40, cy - 22, cx - 50, cy - 30);
    ctx.stroke();
    ctx.fillStyle = mid;
    ctx.beginPath(); ctx.ellipse(cx - 58, cy - 34, 19, 14, -0.35, 0, TAU); ctx.fill();
    // خطم
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(cx - 70, cy - 38);
    ctx.quadraticCurveTo(cx - 88, cy - 34, cx - 86, cy - 26);
    ctx.quadraticCurveTo(cx - 74, cy - 24, cx - 66, cy - 30);
    ctx.closePath(); ctx.fill();
    // قرون
    ctx.fillStyle = '#e8e2cf';
    ctx.beginPath();
    ctx.moveTo(cx - 52, cy - 44); ctx.quadraticCurveTo(cx - 46, cy - 62, cx - 34, cy - 58);
    ctx.quadraticCurveTo(cx - 44, cy - 52, cx - 46, cy - 42); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 62, cy - 44); ctx.quadraticCurveTo(cx - 60, cy - 60, cx - 50, cy - 58);
    ctx.quadraticCurveTo(cx - 56, cy - 50, cx - 56, cy - 42); ctx.closePath(); ctx.fill();
    // عين
    ctx.fillStyle = '#ffcf4a';
    ctx.beginPath(); ctx.arc(cx - 62, cy - 37, 3.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a1a00';
    ctx.beginPath(); ctx.arc(cx - 62.6, cy - 37, 1.5, 0, TAU); ctx.fill();
    // فم ونار
    if (p.mouth) {
      ctx.fillStyle = '#5a1408';
      ctx.beginPath(); ctx.ellipse(cx - 82, cy - 27, 9, 5, -0.2, 0, TAU); ctx.fill();
      const fg = ctx.createRadialGradient(cx - 92, cy - 26, 2, cx - 92, cy - 26, 22);
      fg.addColorStop(0, 'rgba(255,244,190,0.95)');
      fg.addColorStop(0.4, 'rgba(255,160,50,0.85)');
      fg.addColorStop(1, 'rgba(220,60,10,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(cx - 96, cy - 26, 20, 0, TAU); ctx.fill();
    } else {
      ctx.strokeStyle = '#123028'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 84, cy - 28); ctx.lineTo(cx - 70, cy - 27); ctx.stroke();
    }

    /* الجناح القريب */
    wing(1, 1, 1);

    ctx.restore();
    return c;
  }

  /* ===========================================================
     تسجيل تيكستشرات المرحلة ٥
     =========================================================== */
  function register(scene) {
    const add = (key, canvas) => { if (!scene.textures.exists(key)) scene.textures.addCanvas(key, canvas); };
    const frames = { hero: {}, dragon: {} };
    const store = (type, mode, arr) => {
      frames[type][mode] = [];
      arr.forEach((canvas, i) => {
        const key = type + '_' + mode + '_' + i;
        add(key, canvas);
        frames[type][mode].push(key);
      });
    };

    /* البطل */
    const hRun = [];
    for (let i = 0; i < 6; i++) {
      const ph = i / 6;
      hRun.push(heroFrame({
        legA: Math.sin(ph * TAU) * 0.5,
        legB: -Math.sin(ph * TAU) * 0.5,
        bob: Math.abs(Math.sin(ph * TAU * 2)) * -2,
        armA: 0.35 + Math.sin(ph * TAU) * 0.12,
        armB: -0.25 - Math.sin(ph * TAU) * 0.14,
        cape: Math.sin(ph * TAU) * 0.9,
        hammer: 0
      }));
    }
    const hAtk = [
      heroFrame({ legA: 0.3, legB: -0.25, armA: -1.5, hammer: -0.5, bob: -3, cape: -0.6 }),
      heroFrame({ legA: 0.4, legB: -0.3, armA: -2.3, hammer: -0.9, bob: -5, cape: -0.3 }),
      heroFrame({ legA: 0.55, legB: -0.45, armA: 0.35, hammer: 0.9, bob: 2, cape: 1.1 }),
      heroFrame({ legA: 0.45, legB: -0.35, armA: 0.2, hammer: 0.5, bob: 0, cape: 0.6 })
    ];
    const hDie = [
      heroFrame({ tilt: 0.3, alpha: 1, armA: 0.6, cape: 0.8 }),
      heroFrame({ tilt: 0.85, alpha: 0.95, armA: 0.9, cape: 1.2 }),
      heroFrame({ tilt: 1.35, alpha: 0.8, armA: 1.2, cape: 1.4 }),
      heroFrame({ tilt: 1.55, alpha: 0.55, armA: 1.4, cape: 1.5 }),
      heroFrame({ tilt: 1.6, alpha: 0.2, armA: 1.5, cape: 1.5 })
    ];
    store('hero', 'run', hRun); store('hero', 'atk', hAtk); store('hero', 'die', hDie);

    /* التنين */
    const dRun = [];
    for (let i = 0; i < 6; i++) {
      const ph = i / 6;
      dRun.push(dragonFrame({
        wing: 0.5 + Math.sin(ph * TAU) * 0.5,
        bob: Math.sin(ph * TAU) * 3.5
      }));
    }
    const dAtk = [
      dragonFrame({ wing: 0.75, mouth: true, bob: -2 }),
      dragonFrame({ wing: 0.55, mouth: true, bob: 1 }),
      dragonFrame({ wing: 0.85, mouth: true, bob: -1 }),
      dragonFrame({ wing: 0.65, mouth: false, bob: 0 })
    ];
    const dDie = [
      dragonFrame({ wing: 0.8, tilt: 0.25, alpha: 1 }),
      dragonFrame({ wing: 0.6, tilt: 0.7, alpha: 0.9 }),
      dragonFrame({ wing: 0.45, tilt: 1.2, alpha: 0.7 }),
      dragonFrame({ wing: 0.3, tilt: 1.6, alpha: 0.45 }),
      dragonFrame({ wing: 0.2, tilt: 1.8, alpha: 0.15 })
    ];
    store('dragon', 'run', dRun); store('dragon', 'atk', dAtk); store('dragon', 'die', dDie);

    return frames;
  }

  return { register, heroFrame, dragonFrame };
})();
/* ===========================================================
   pool.js — المرحلة ٦: Object Pooling للقذائف والمؤثرات
   بدل ما نعمل ونمسح صورة كل طلقة، بناخدها من مخزن ونرجّعها.
   =========================================================== */
const Pool = {
  init(scene) {
    this.scene = scene;
    this.images = {};
    this.live = 0;          // عدد المؤثرات الشغالة دلوقتي
    this.maxFx = 46;        // سقف المؤثرات عشان الفريم يفضل ثابت
    this.stats = { taken: 0, reused: 0, skipped: 0 };
  },

  /* صورة من المخزن */
  image(tex) {
    const list = this.images[tex] || (this.images[tex] = []);
    let spr = list.pop();
    if (spr && spr.active !== undefined) {
      this.stats.reused++;
    } else {
      spr = this.scene.add.image(0, 0, tex);
      this.stats.taken++;
    }
    spr.setActive(true).setVisible(true);
    spr.setAlpha(1).setScale(1).setRotation(0).setTint(0xffffff).clearTint();
    if (spr.blendMode !== undefined) spr.setBlendMode(Phaser.BlendModes.NORMAL);
    return spr;
  },

  /* رجّع الصورة للمخزن */
  free(spr) {
    if (!spr || !spr.active) return;
    spr.setActive(false).setVisible(false);
    const tex = spr.texture ? spr.texture.key : 'unknown';
    const list = this.images[tex] || (this.images[tex] = []);
    if (list.length < 160) list.push(spr);
    else spr.destroy();
  },

  /* مؤثر متقطع: بيرجع false لو السقف اتعدّى (بنستغنى عن المؤثر بدل ما الفريم يقع) */
  allowFx() {
    if (this.live >= this.maxFx) { this.stats.skipped++; return false; }
    this.live++;
    this.scene.time.delayedCall(1200, () => { this.live = Math.max(0, this.live - 1); });
    return true;
  },

  /* انفجار جزيئات مع سقف */
  burst(tex, x, y, cfg, count) {
    if (!this.allowFx()) return null;
    const em = this.scene.add.particles(x, y, tex, cfg);
    em.explode(count || 8);
    this.scene.time.delayedCall(Math.min(2000, (cfg.lifespan && cfg.lifespan.max) || 900), () => em.destroy());
    return em;
  }
};
/* ===========================================================
   combat.js — المرحلة ٣: القتال، الأبراج، الوحدات، التدمير
   =========================================================== */

/* ---------- شبكة الحركة و A* ---------- */
const Nav = {
  init(scene) {
    this.scene = scene;
    this.min = -6;
    this.max = MAP.cols + 5;
  },
  key(c, r) { return c + ',' + r; },
  blocked(c, r) { return !!this.scene.occupied[this.key(c, r)]; },
  inside(c, r) { return c >= this.min && c <= this.max && r >= this.min && r <= this.max; },
  free(c, r) { return this.inside(c, r) && !this.blocked(c, r); },

  nearestFree(c, r) {
    for (let rad = 1; rad <= 5; rad++) {
      let best = null, bd = 1e9;
      for (let dc = -rad; dc <= rad; dc++) {
        for (let dr = -rad; dr <= rad; dr++) {
          if (Math.max(Math.abs(dc), Math.abs(dr)) !== rad) continue;
          const nc = c + dc, nr = r + dr;
          if (!this.free(nc, nr)) continue;
          const d = dc * dc + dr * dr;
          if (d < bd) { bd = d; best = { c: nc, r: nr }; }
        }
      }
      if (best) return best;
    }
    return null;
  },

  lineClear(c1, r1, c2, r2) {
    const n = Math.max(Math.abs(c2 - c1), Math.abs(r2 - r1)) * 2;
    if (n === 0) return true;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const c = Math.round(c1 + (c2 - c1) * t);
      const r = Math.round(r1 + (r2 - r1) * t);
      if (!this.free(c, r)) return false;
    }
    return true;
  },

  findPath(sc, sr, gc, gr) {
    if (!this.inside(gc, gr)) return null;
    if (this.blocked(gc, gr)) {
      const f = this.nearestFree(gc, gr);
      if (!f) return null;
      gc = f.c; gr = f.r;
    }
    let s = { c: sc, r: sr };
    if (!this.free(s.c, s.r)) {
      const f = this.nearestFree(s.c, s.r);
      if (!f) return null;
      s = f;
    }
    const W = this.max - this.min + 1;
    const idx = (c, r) => (r - this.min) * W + (c - this.min);
    const total = W * W;
    const gScore = new Float32Array(total).fill(Infinity);
    const fScore = new Float32Array(total).fill(Infinity);
    const came = new Int32Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const startI = idx(s.c, s.r), goalI = idx(gc, gr);
    if (startI === goalI) return [{ c: gc, r: gr }];
    gScore[startI] = 0;
    const h = (c, r) => {
      const dx = Math.abs(c - gc), dy = Math.abs(r - gr);
      return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy);
    };
    fScore[startI] = h(s.c, s.r);
    const open = [startI];
    let guard = 0;
    while (open.length && guard++ < 4000) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (fScore[open[i]] < fScore[open[bi]]) bi = i;
      const cur = open.splice(bi, 1)[0];
      if (cur === goalI) {
        const out = [];
        let k = cur;
        while (k !== -1) {
          const cc = (k % W) + this.min, rr = Math.floor(k / W) + this.min;
          out.unshift({ c: cc, r: rr });
          k = came[k];
        }
        // تنعيم المسار
        const sm = [out[0]];
        let i = 0;
        while (i < out.length - 1) {
          let j = out.length - 1;
          for (; j > i + 1; j--) if (this.lineClear(out[i].c, out[i].r, out[j].c, out[j].r)) break;
          sm.push(out[j]);
          i = j;
        }
        sm.shift();
        return sm;
      }
      closed[cur] = 1;
      const cc = (cur % W) + this.min, rr = Math.floor(cur / W) + this.min;
      for (let dc = -1; dc <= 1; dc++) {
        for (let dr = -1; dr <= 1; dr++) {
          if (!dc && !dr) continue;
          const nc = cc + dc, nr = rr + dr;
          if (!this.free(nc, nr)) continue;
          if (dc && dr && (!this.free(cc + dc, rr) || !this.free(cc, rr + dr))) continue;
          const ni = idx(nc, nr);
          if (closed[ni]) continue;
          const step = (dc && dr) ? Math.SQRT2 : 1;
          const ng = gScore[cur] + step;
          if (ng < gScore[ni]) {
            gScore[ni] = ng;
            came[ni] = cur;
            fScore[ni] = ng + h(nc, nr);
            if (open.indexOf(ni) === -1) open.push(ni);
          }
        }
      }
    }
    return null;
  }
};

/* ===========================================================
   Combat — نظام المعركة
   =========================================================== */
const Combat = {
  init(scene) {
    this.scene = scene;
    this.units = [];
    this.shots = [];
    this.wave = 0;
    this.waveActive = false;
    this.kills = 0;
    this.raid = false;
    this.frames = UnitArt.register(scene);
    if (typeof UnitArt5 !== 'undefined') Object.assign(this.frames, UnitArt5.register(scene));
    // حرس البطل بيستخدم رسم الفارس بحجم أصغر
    this.frames.militia = this.frames.knight;
    Nav.init(scene);

    this.waveEl = document.getElementById('wave');
    this.waveTitle = document.getElementById('wave-title');
    this.waveSub = document.getElementById('wave-sub');
    this.atkBtn = document.getElementById('attack');
    if (this.atkBtn) this.atkBtn.addEventListener('click', () => this.startWave());
  },

  /* ================= المباني: صحة + برج ================= */
  attach(b) {
    const def = BUILDINGS[b.type];
    b.maxHp = Math.round((COMBAT.hp[b.type] || 300) * (1 + 0.35 * (b.level - 1)));
    b.hp = b.maxHp;
    b.dead = false;
    b.owner = b.owner || 'player';
    b.hpBar = null;
    b.crackGfx = null;
    b.burning = false;
    b.smokeEv = null;
    b.cd = 400;
    if (def.turret) {
      const origin = b.type === 'cannon' ? [0.16, 0.5] : [0.5, 1];
      b.turret = this.scene.add.image(b.spr.x, b.spr.y, def.turret)
        .setOrigin(origin[0], origin[1])
        .setDepth(b.spr.depth + 0.4)
        .setScale(b.spr.scaleX);
      if (b.type === 'archer') b.turret.setScale(0.92);
      if (b.type === 'wizard') b.turret.setScale(0.95);
    }
    return b;
  },

  muzzle(b) {
    const def = BUILDINGS[b.type];
    const s = b.spr.scaleY;
    if (b.type === 'cannon') return { x: b.spr.x, y: b.spr.y - def.turretY * s };
    return { x: b.spr.x, y: b.spr.y - (def.turretY - 26) * s };
  },

  /* ================= الحلقة الرئيسية ================= */
  tick(dt) {
    if (!this.scene) return;
    const placed = this.scene.placed;
    for (let i = 0; i < placed.length; i++) {
      const b = placed[i];
      if (b.dead) continue;
      if (b.turret) {
        const def = BUILDINGS[b.type];
        b.turret.setPosition(b.spr.x, b.spr.y - def.turretY * b.spr.scaleY);
        b.turret.setDepth(b.spr.depth + 0.4);
      }
      if (b.hpBar) this.placeHpBar(b);
      if (COMBAT.tower[b.type]) this.tickTower(b, dt);
    }
    for (let i = this.units.length - 1; i >= 0; i--) this.tickUnit(this.units[i], dt);
    for (let i = this.shots.length - 1; i >= 0; i--) this.tickShot(this.shots[i], dt);
  },

  /* ================= الأبراج ================= */
  tickTower(b, dt) {
    const T = COMBAT.tower[b.type];
    b.cd -= dt;
    const range = T.range * (1 + 0.06 * (b.level - 1));
    const foeSide = b.owner === 'goblin' ? 'ally' : 'enemy';
    const target = this.nearestUnit(b.spr.x, b.spr.y, range, T.air !== false, foeSide);
    if (!target) {
      if (b.type === 'cannon' && b.turret) {
        b.turret.rotation += Math.sin(Date.now() / 900) * 0.0008;
      }
      return;
    }
    const m = this.muzzle(b);
    const ang = Math.atan2(target.spr.y - 20 - m.y, target.x - m.x);
    if (b.type === 'cannon' && b.turret) b.turret.setRotation(ang);
    if (b.type === 'archer' && b.turret) b.turret.setScale(target.x < b.spr.x ? -0.92 : 0.92, 0.92);
    if (b.cd <= 0) {
      const rageK = (b.rageUntil || 0) > this.scene.time.now ? (SPELLS.rage.towerRate || 0.6) : 1;
      b.cd = T.rate * rageK;
      this.fireTower(b, T, target, m, ang);
    }
  },

  /* canAir=false يعني المدفع الأرضي ميقدرش يضرب الطاير */
  nearestUnit(x, y, range, canAir, side) {
    const want = side || 'enemy';
    let best = null, bd = range * range;
    for (const u of this.units) {
      if (u.state === 'die' || u.side !== want) continue;
      if (u.flying && canAir === false) continue;
      const dx = u.x - x, dy = (u.y - 18) - y;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  },

  enemiesAlive() {
    let n = 0;
    for (const u of this.units) if (u.side !== 'ally' && u.state !== 'die') n++;
    return n;
  },

  nearestAllyUnit(x, y, range) {
    let best = null, bd = range * range;
    for (const u of this.units) {
      if (u.side !== 'ally' || u.state === 'die') continue;
      const dx = u.x - x, dy = u.y - y;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  },

  nearestEnemyUnit(x, y, range, canAir) {
    let best = null, bd = range * range;
    for (const u of this.units) {
      if (u.side === 'ally' || u.state === 'die') continue;
      if (u.flying && canAir === false) continue;
      const dx = u.x - x, dy = u.y - y;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  },

  fireTower(b, T, target, m, ang) {
    const dmg = T.dmg * (1 + 0.22 * (b.level - 1));
    const hitSide = b.owner === 'goblin' ? 'ally' : 'enemy';
    if (T.kind === 'arrow') {
      // قوس فيزيائي حقيقي: بنحسب مكان الهدف المتوقّع
      const dist = Math.hypot(target.x - m.x, target.spr.y - 20 - m.y);
      const flight = 520 + dist * 0.45;
      const lead = { x: target.x + (target.vx || 0) * flight * 0.55, y: target.spr.y - 22 + (target.vy || 0) * flight * 0.4 };
      this.addShot({ kind: 'arrow', tex: 'arrow', from: m, to: lead, dur: flight, arc: 34 + dist * 0.16, dmg, target, splash: 0, hitSide });
      if (typeof Sfx !== 'undefined') Sfx.arrow();
      if (b.turret) {
        b.turret.setTexture('turret_archer_draw');
        this.scene.time.delayedCall(220, () => { if (b.turret && !b.dead) b.turret.setTexture('turret_archer'); });
      }
      // صوت بصري: اهتزاز بسيط للقوس
    } else if (T.kind === 'ball') {
      const aim = { x: target.x + (target.vx || 0) * 420 * 0.8, y: target.spr.y - 18 + (target.vy || 0) * 420 * 0.8 };
      if (typeof Sfx !== 'undefined') Sfx.cannon();
      if (typeof Juice !== 'undefined') Juice.hitStop(28, 0.55);
      this.addShot({ kind: 'ball', tex: 'cball', from: m, to: aim, dur: 420, arc: 46, dmg, target, splash: T.splash, hitSide });
      // ارتداد لورا
      if (b.turret) {
        const ox = Math.cos(ang) * 14, oy = Math.sin(ang) * 14;
        this.scene.tweens.killTweensOf(b.turret);
        b.turret.setPosition(b.spr.x, b.spr.y - BUILDINGS[b.type].turretY * b.spr.scaleY);
        this.scene.tweens.add({
          targets: b.turret, x: b.turret.x - ox, y: b.turret.y - oy,
          duration: 70, yoyo: true, ease: 'Quad.easeOut'
        });
      }
      // نار ودخان كثيف
      const flash = this.scene.add.image(m.x + Math.cos(ang) * 26, m.y + Math.sin(ang) * 26, 'muzzle')
        .setDepth(26000).setRotation(ang).setScale(1.1).setBlendMode('ADD');
      this.scene.tweens.add({ targets: flash, alpha: 0, scale: 1.6, duration: 190, onComplete: () => flash.destroy() });
      const smoke = this.scene.add.particles(m.x + Math.cos(ang) * 30, m.y + Math.sin(ang) * 30, 'smoke', {
        lifespan: { min: 600, max: 1200 },
        speed: { min: 30, max: 90 },
        angle: { min: Phaser.Math.RadToDeg(ang) - 28, max: Phaser.Math.RadToDeg(ang) + 28 },
        scale: { start: 0.5, end: 1.5 },
        alpha: { start: 0.7, end: 0 },
        quantity: 9, emitting: false
      }).setDepth(25500);
      smoke.explode(9);
      this.scene.time.delayedCall(1400, () => smoke.destroy());
      const fire = this.scene.add.particles(m.x + Math.cos(ang) * 24, m.y + Math.sin(ang) * 24, 'spark', {
        lifespan: { min: 120, max: 300 },
        speed: { min: 60, max: 180 },
        angle: { min: Phaser.Math.RadToDeg(ang) - 22, max: Phaser.Math.RadToDeg(ang) + 22 },
        scale: { start: 1.1, end: 0 }, quantity: 7, emitting: false, blendMode: 'ADD'
      }).setDepth(26001);
      fire.explode(7);
      this.scene.time.delayedCall(400, () => fire.destroy());
      this.scene.cameras.main.shake(90, 0.0018);
    } else if (T.kind === 'fire') {
      const aim = { x: target.x + (target.vx || 0) * 620 * 0.7, y: target.spr.y - 18 + (target.vy || 0) * 620 * 0.7 };
      if (typeof Sfx !== 'undefined') Sfx.fire();
      this.addShot({ kind: 'fire', tex: 'fireball', from: m, to: aim, dur: 620, arc: 70, dmg, target, splash: T.splash, hitSide });
      if (b.turret) {
        this.scene.tweens.add({ targets: b.turret, scaleX: 1.12, scaleY: 1.12, duration: 130, yoyo: true });
      }
    }
  },

  /* ================= المقذوفات ================= */
  addShot(o) {
    const spr = (typeof Pool !== 'undefined' && Pool.scene ? Pool.image(o.tex) : this.scene.add.image(o.from.x, o.from.y, o.tex));
    spr.setPosition(o.from.x, o.from.y).setDepth(26500);
    if (o.kind === 'arrow') spr.setScale(0.95);
    if (o.kind === 'fire') spr.setBlendMode('ADD').setScale(0.9);
    this.shots.push({ ...o, spr, t: 0 });
  },

  tickShot(s, dt) {
    s.t += dt;
    const p = Math.min(1, s.t / s.dur);
    const x = s.from.x + (s.to.x - s.from.x) * p;
    const y = s.from.y + (s.to.y - s.from.y) * p - Math.sin(p * Math.PI) * s.arc;
    const px = s.spr.x, py = s.spr.y;
    s.spr.setPosition(x, y);
    const ang = Math.atan2(y - py, x - px);
    if (s.kind !== 'ball') s.spr.setRotation(ang);
    else s.spr.setRotation(ang + s.t * 0.02);
    if (s.kind === 'fire' && Math.random() < 0.6) {
      const ember = (typeof Pool !== 'undefined' && Pool.scene) ? Pool.image('spark') : this.scene.add.image(x, y, 'spark');
      ember.setPosition(x, y).setScale(0.5).setDepth(26400).setBlendMode('ADD');
      this.scene.tweens.add({ targets: ember, alpha: 0, scale: 0.1, duration: 320,
        onComplete: () => { if (typeof Pool !== 'undefined' && Pool.scene) Pool.free(ember); else ember.destroy(); } });
    }
    if (p >= 1) {
      this.shots.splice(this.shots.indexOf(s), 1);
      this.impact(s);
    }
  },

  impact(s) {
    const x = s.spr.x, y = s.spr.y;
    if (s.kind === 'arrow') {
      const t = s.target;
      const hit = t && t.state !== 'die' && Math.hypot(t.x - x, (t.spr.y - 22) - y) < 46;
      if (hit) {
        if (typeof Sfx !== 'undefined') Sfx.arrowHit();
        this.damageUnit(t, s.dmg, x, y);
        s.spr.setRotation(s.spr.rotation + 0.2);
        const sp0 = s.spr;
        this.scene.tweens.add({ targets: sp0, alpha: 0, duration: 220, delay: 60,
          onComplete: () => { if (typeof Pool !== 'undefined' && Pool.scene) Pool.free(sp0); else sp0.destroy(); } });
      } else {
        // السهم بيغرز في الأرض
        s.spr.setRotation(1.15).setAlpha(1);
        const sp1 = s.spr;
        this.scene.tweens.add({ targets: sp1, alpha: 0, duration: 900, delay: 900,
          onComplete: () => { if (typeof Pool !== 'undefined' && Pool.scene) Pool.free(sp1); else sp1.destroy(); } });
        const puff = this.scene.add.particles(x, y, 'dust', {
          lifespan: 420, speed: { min: 10, max: 40 }, scale: { start: 0.3, end: 0 },
          quantity: 4, emitting: false
        }).setDepth(26000);
        puff.explode(4);
        this.scene.time.delayedCall(700, () => puff.destroy());
      }
      return;
    }
    if (s.kind === 'ball') {
      if (typeof Pool !== 'undefined' && Pool.scene) Pool.free(s.spr); else s.spr.destroy();
      if (typeof Sfx !== 'undefined') Sfx.boom(false);
      this.explosion(x, y, 0.75, false);
      this.scene.cameras.main.shake(120, 0.003);
      this.splashDamage(x, y, s.splash || 44, s.dmg, s.hitSide);
      return;
    }
    if (s.kind === 'fire') {
      if (typeof Pool !== 'undefined' && Pool.scene) Pool.free(s.spr); else s.spr.destroy();
      if (typeof Sfx !== 'undefined') Sfx.boom(false);
      this.explosion(x, y, 1.05, true);
      this.scorch(x, y + 10);
      this.splashDamage(x, y, s.splash || 60, s.dmg, s.hitSide);
    }
  },

  splashDamage(x, y, radius, dmg, hitSide) {
    const want = hitSide || 'enemy';
    for (const u of this.units.slice()) {
      if (u.state === 'die' || u.side !== want) continue;
      const d = Math.hypot(u.x - x, (u.spr.y - 16) - y);
      if (d < radius) {
        const k = 1 - (d / radius) * 0.55;
        this.damageUnit(u, dmg * k, x, y);
      }
    }
  },

  scorch(x, y) {
    const s = this.scene.add.image(x, y, 'scorch').setDepth(y - 40).setAlpha(0.9).setScale(0.9);
    s.setScale(0.5, 0.34);
    this.scene.tweens.add({ targets: s, scaleX: 0.62, scaleY: 0.42, alpha: 0.75, duration: 500 });
    this.scene.tweens.add({ targets: s, alpha: 0, duration: 6000, delay: 12000, onComplete: () => s.destroy() });
    // جمر بسيط
    const em = this.scene.add.particles(x, y, 'spark', {
      lifespan: { min: 500, max: 1100 }, speed: { min: 8, max: 34 },
      scale: { start: 0.5, end: 0 }, alpha: { start: 0.8, end: 0 },
      frequency: 90, quantity: 1, blendMode: 'ADD'
    }).setDepth(y - 39);
    this.scene.time.delayedCall(3200, () => em.destroy());
  },

  explosion(x, y, scale, fiery) {
    const smoke = this.scene.add.particles(x, y, 'smoke', {
      lifespan: { min: 700, max: 1500 },
      speed: { min: 40, max: 150 * scale },
      angle: { min: 200, max: 340 },
      gravityY: -30,
      scale: { start: 0.6 * scale, end: 2.2 * scale },
      alpha: { start: 0.75, end: 0 },
      quantity: Math.round(10 * scale), emitting: false
    }).setDepth(y + 40);
    smoke.explode(Math.round(10 * scale));
    this.scene.time.delayedCall(1700, () => smoke.destroy());

    const sparks = this.scene.add.particles(x, y, 'spark', {
      lifespan: { min: 240, max: 700 },
      speed: { min: 90, max: 300 * scale },
      angle: { min: 180, max: 360 },
      gravityY: 320,
      scale: { start: 1.2 * scale, end: 0 },
      quantity: Math.round(16 * scale), emitting: false, blendMode: 'ADD'
    }).setDepth(y + 41);
    sparks.explode(Math.round(16 * scale));
    this.scene.time.delayedCall(900, () => sparks.destroy());

    if (fiery) {
      const f = this.scene.add.particles(x, y, 'fireball', {
        lifespan: { min: 200, max: 520 },
        speed: { min: 20, max: 110 },
        scale: { start: 0.8 * scale, end: 0 },
        alpha: { start: 0.95, end: 0 },
        quantity: 8, emitting: false, blendMode: 'ADD'
      }).setDepth(y + 42);
      f.explode(8);
      this.scene.time.delayedCall(700, () => f.destroy());
    }
  },

  /* ================= الوحدات ================= */
  startWave() {
    if (this.waveActive) return;
    if (typeof Campaign !== 'undefined' && Campaign.active) { toast('انت في هجوم على قرية'); return; }
    this.wave++;
    const base = COMBAT.waves[Math.min(this.wave - 1, COMBAT.waves.length - 1)];
    const extra = Math.max(0, this.wave - COMBAT.waves.length);
    const plan = {
      knights: base.knights + extra * 2,
      giants: base.giants + extra,
      breakers: base.breakers + extra,
      dragons: (base.dragons || 0) + Math.floor(extra / 2)
    };
    const mul = 1 + 0.22 * (this.wave - 1);
    const spots = this.spawnSpots();
    const block = (spot, i) => ({
      c: spot.c + (i % 3) - 1,
      r: spot.r + Math.floor(i / 3) * (spot.r < 0 ? -1 : 1)
    });
    const spawnGroup = (type, n, delayStep) => {
      if (!n) return;
      const spot = spots[Art.rint(0, spots.length - 1)];
      for (let i = 0; i < n; i++) {
        const p = block(spot, i);
        this.scene.time.delayedCall(i * delayStep, () => {
          if (this.waveActive) this.spawn(type, p.c + Art.rnd(-0.25, 0.25), p.r + Art.rnd(-0.25, 0.25), mul);
        });
      }
    };
    spawnGroup('knight', plan.knights, 220);
    spawnGroup('giant', plan.giants, 420);
    spawnGroup('breaker', plan.breakers, 260);
    spawnGroup('dragon', plan.dragons, 620);
    this.waveActive = true;
    this.kills = 0;
    this.waveStartAt = this.scene.time.now;
    this.lostThisWave = 0;
    if (typeof Screens !== 'undefined') Screens.lost = 0;
    if (typeof Sfx !== 'undefined') Sfx.rally();
    if (typeof Juice !== 'undefined') {
      Juice.banner('الموجة ' + this.wave, '#ffd9a0');
      Juice.shake(220, 0.004);
    }
    if (this.atkBtn) { this.atkBtn.classList.add('busy'); this.atkBtn.disabled = true; }
    this.showWave('الموجة ' + this.wave, 'الأعداء جايين…');
    if (typeof Hero !== 'undefined') Hero.onWaveStart();
    toast('الموجة ' + this.wave + ' بدأت!');
  },

  spawnSpots() {
    const spots = [];
    const min = -5, max = MAP.cols + 4;
    for (let c = min; c <= max; c += 2) { spots.push({ c, r: min }); spots.push({ c, r: max }); }
    for (let r = min; r <= max; r += 2) { spots.push({ c: min, r }); spots.push({ c: max, r }); }
    return spots;
  },

  spawn(type, c, r, mul, side) {
    const st = COMBAT.unit[type];
    const w = tileToWorld(c, r);
    const tex = this.frames[type].run[0];
    const spr = this.scene.add.image(w.x, w.y, tex)
      .setOrigin(0.5, 1).setScale(st.scale).setDepth(w.y + (st.flying ? 160 : 0));
    if (type === 'militia') spr.setTint(0xffe6bd);
    const u = {
      type, side: side || (st.ally ? 'ally' : 'enemy'), flying: !!st.flying,
      spr, x: w.x, y: w.y, vx: 0, vy: 0,
      hp: st.hp * (mul || 1), maxHp: st.hp * (mul || 1),
      speed: st.speed, dmg: st.dmg * (mul || 1), rate: st.rate,
      shieldLeft: st.shield || 0,
      state: 'run', mode: 'run', frame: 0, frameT: 0,
      cd: 0, path: null, pathT: 0, target: null, slot: 0,
      kx: 0, ky: 0, stepT: 0, hpBar: null, born: this.scene.time.now,
      stunUntil: 0, rageUntil: 0, boostUntil: 0
    };
    this.units.push(u);
    this.updateWaveHud();
    return u;
  },

  unitTile(u) {
    const t = worldToTile(u.x, u.y);
    return { c: Math.round(t.c), r: Math.round(t.r) };
  },

  pickTarget(u) {
    const list = this.scene.placed.filter(b => !b.dead);
    if (!list.length) return null;
    const nearest = arr => {
      let best = null, bd = 1e9;
      for (const b of arr) {
        const d = Math.hypot(b.spr.x - u.x, b.spr.y - u.y);
        if (d < bd) { bd = d; best = b; }
      }
      return best;
    };
    if (u.type === 'giant') {
      const towers = list.filter(b => COMBAT.tower[b.type]);
      if (towers.length) return nearest(towers);
    }
    if (u.type === 'breaker') {
      const walls = list.filter(b => b.type === 'wall');
      if (walls.length) return nearest(walls);
    }
    const nonWall = list.filter(b => b.type !== 'wall');
    return nearest(nonWall.length ? nonWall : list);
  },

  slotTile(b, i) {
    const def = BUILDINGS[b.type];
    const ring = [];
    for (let c = b.c0 - 1; c <= b.c0 + def.cols; c++) {
      for (let r = b.r0 - 1; r <= b.r0 + def.rows; r++) {
        const insideC = c >= b.c0 && c < b.c0 + def.cols;
        const insideR = r >= b.r0 && r < b.r0 + def.rows;
        if (insideC && insideR) continue;
        if (!Nav.free(c, r)) continue;
        ring.push({ c, r });
      }
    }
    if (!ring.length) return null;
    return ring[i % ring.length];
  },

  inReach(u, b) {
    const p = this.approachPoint(u, b);
    const reach = u.type === 'giant' ? 30 : 22;
    return Math.hypot(u.x - p.x, u.y - p.y) <= reach;
  },

  /* أقرب نقطة على حرف المبنى للوحدة */
  approachPoint(u, b) {
    const def = BUILDINGS[b.type];
    const hw = def.cols * HW * 0.72, hh = def.rows * HH * 0.72;
    let dx = u.x - b.spr.x, dy = u.y - b.spr.y;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) { dx = 1; dy = 0; }
    const k = Math.abs(dx) / hw + Math.abs(dy) / hh;
    if (k <= 1) return { x: u.x, y: u.y };
    return { x: b.spr.x + dx / k, y: b.spr.y + dy / k };
  },

  animUnit(u, dt) {
    u.frameT += dt;
    const rate = u.mode === 'run' ? 90 : u.mode === 'die' ? 140 : 110;
    if (u.frameT >= rate) {
      u.frameT = 0;
      const arr = this.frames[u.type][u.mode] || this.frames[u.type].run;
      if (u.mode === 'die') {
        if (u.frame < arr.length - 1) u.frame++;
        else { this.removeUnit(u); return false; }
      } else if (u.mode === 'atk') {
        if (u.frame < arr.length - 1) u.frame++;
        else { u.mode = 'run'; u.frame = 0; }
      } else {
        u.frame = (u.frame + 1) % arr.length;
      }
      u.spr.setTexture(this.frames[u.type][u.mode][u.frame]);
    }
    return true;
  },

  tickUnit(u, dt) {
    if (!this.animUnit(u, dt)) return;
    if (u.state === 'die') { this.placeUnit(u); return; }
    if (u.side === 'ally') { this.tickAlly(u, dt); return; }

    // شلل الصاعقة
    if (u.stunUntil && this.scene.time.now < u.stunUntil) {
      if (Math.random() < 0.07) {
        const z = this.scene.add.image(u.x + Art.rnd(-16, 16), u.y - Art.rnd(20, 60), 'spark')
          .setDepth(u.y + 2).setTint(0xbfe4ff).setScale(Art.rnd(0.4, 0.8)).setBlendMode('ADD');
        this.scene.tweens.add({ targets: z, alpha: 0, duration: 300, onComplete: () => z.destroy() });
      }
      this.placeUnit(u);
      return;
    }

    // لو فيه بطل أو حرس قريب، قاتله الأول
    const foeAlly = this.nearestAllyUnit(u.x, u.y, 80);
    if (foeAlly) { this.fightAlly(u, foeAlly, dt); this.placeUnit(u); return; }

    // هدف
    if (!u.target || u.target.dead) {
      u.target = this.pickTarget(u);
      u.path = null;
      u.pathT = 0;
    }
    if (!u.target) { this.placeUnit(u); return; }

    // في المدى؟ هجوم
    if (this.inReach(u, u.target)) {
      u.mode = 'atk';
      u.cd -= dt;
      if (u.cd <= 0) {
        u.cd = u.rate;
        if (u.type === 'breaker') { this.breakerBoom(u); return; }
        this.damageBuilding(u.target, u.dmg, u);
        if (typeof Sfx !== 'undefined') {
          if (u.type === 'giant') { Sfx.hammer(); if (typeof Juice !== 'undefined') Juice.hitStop(40, 0.4); }
          else Sfx.sword();
        }
        // ضربة على المبنى
        this.scene.add.particles(u.target.spr.x + Art.rnd(-20, 20), u.target.spr.y - 14, 'spark', {
          lifespan: 320, speed: { min: 40, max: 120 }, gravityY: 200,
          scale: { start: 0.6, end: 0 }, quantity: 5, emitting: false, blendMode: 'ADD'
        }).setDepth(26000).explode(5);
        if (u.type === 'giant') {
          this.scene.cameras.main.shake(150, 0.004);
          const puff = this.scene.add.particles(u.x, u.y, 'dust', {
            lifespan: 520, speed: { min: 30, max: 90 }, scale: { start: 0.5, end: 0 },
            quantity: 8, emitting: false
          }).setDepth(u.y + 1);
          puff.explode(8);
          this.scene.time.delayedCall(800, () => puff.destroy());
        }
      }
      this.placeUnit(u);
      return;
    }

    // حركة
    u.pathT -= dt;
    if (u.flying) u.path = null;
    if (!u.flying && (!u.path || u.pathT <= 0)) {
      const slot = this.slotTile(u.target, u.slot);
      const from = this.unitTile(u);
      u.path = slot ? Nav.findPath(from.c, from.r, slot.c, slot.r) : null;
      u.pathT = 900;
      if (!u.flying && !u.path && u.type !== 'breaker') {
        // الطريق مسدود: اكسر السور
        const walls = this.scene.placed.filter(b => !b.dead && b.type === 'wall');
        if (walls.length) {
          let best = null, bd = 1e9;
          for (const w of walls) {
            const d = Math.hypot(w.spr.x - u.x, w.spr.y - u.y);
            if (d < bd) { bd = d; best = w; }
          }
          u.target = best;
        }
      }
    }
    let tx = null, ty = null;
    if (u.path && u.path.length) {
      const wp = u.path[0];
      const w = tileToWorld(wp.c, wp.r);
      if (Math.hypot(w.x - u.x, w.y - u.y) < 14) {
        u.path.shift();
        if (!u.path.length) { u.path = null; }
      } else { tx = w.x; ty = w.y; }
    }
    if (tx == null) {
      const ap = this.approachPoint(u, u.target);
      tx = ap.x; ty = ap.y;
    }

    let dx = tx - u.x, dy = ty - u.y;
    const d = Math.hypot(dx, dy) || 1;
    let vx = (dx / d) * u.speed, vy = (dy / d) * u.speed;

    // تباعد بين الجنود (مفيش تجمّع فوق بعض)
    if (!u.flying) for (const o of this.units) {
      if (o === u || o.state === 'die' || o.flying) continue;
      const ox = u.x - o.x, oy = u.y - o.y;
      const od = Math.hypot(ox, oy);
      const minD = (u.type === 'giant' || o.type === 'giant') ? 46 : 28;
      if (od > 0.1 && od < minD) {
        const push = (minD - od) / minD * 34;
        vx += (ox / od) * push;
        vy += (oy / od) * push;
      }
    }
    // ارتداد الضربات
    vx += u.kx; vy += u.ky;
    u.kx *= 0.86; u.ky *= 0.86;

    u.x += vx * dt / 1000;
    u.y += vy * dt / 1000;
    u.vx = vx / 1000; u.vy = vy / 1000;

    // مشي في اتجاه الحركة
    if (Math.abs(dx) > 3) u.spr.setScale(Math.abs(u.spr.scaleX) * (dx < 0 ? -1 : 1), Math.abs(u.spr.scaleY));
    if (u.mode !== 'atk') u.mode = 'run';

    // خطوات العملاق
    if (u.type === 'giant') {
      u.stepT -= dt;
      if (u.stepT <= 0) {
        u.stepT = 620;
        this.scene.cameras.main.shake(130, 0.0035);
        const puff = this.scene.add.particles(u.x, u.y, 'dust', {
          lifespan: 520, speed: { min: 20, max: 70 }, scale: { start: 0.45, end: 0 },
          quantity: 6, emitting: false
        }).setDepth(u.y + 1);
        puff.explode(6);
        this.scene.time.delayedCall(800, () => puff.destroy());
      }
    }
    this.placeUnit(u);
  },

  placeUnit(u) {
    u.spr.setPosition(u.x, u.y);
    u.spr.setDepth(u.y + (u.flying ? 170 : 0));
    if (u.hpBar) {
      u.hpBar.setPosition(u.x, u.y - 74 * Math.abs(u.spr.scaleY));
      u.hpBar.setDepth(u.y + 0.6 + (u.flying ? 170 : 0));
    }
  },

  /* قتال البطل/الحرس ضد الأعداء */
  tickAlly(u, dt) {
    const now = this.scene.time.now;
    if (u.stunUntil && now < u.stunUntil) { this.placeUnit(u); return; }
    const raging = (u.rageUntil || 0) > now;
    const boost = (u.boostUntil || 0) > now ? HERO.boost : 1;
    const rm = raging ? SPELLS.rage.mult : 1;
    if (u.raid) { this.tickRaidUnit(u, dt, rm, boost, raging); return; }
    const foe = this.nearestEnemyUnit(u.x, u.y, 1500, false);
    if (!foe) {
      u.mode = 'run';
      u.target = null;
      this.placeUnit(u);
      return;
    }
    u.target = foe;
    const dx = foe.x - u.x, dy = foe.y - u.y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = u.type === 'hero' ? 52 : 34;
    if (d <= reach) {
      u.mode = 'atk';
      u.cd -= dt;
      if (u.cd <= 0) {
        u.cd = u.rate / rm;
        this.damageUnit(foe, u.dmg * rm, u.x, u.y);
        if (typeof Sfx !== 'undefined') (u.type === 'hero' ? Sfx.hammer() : Sfx.sword());
        const spark = this.scene.add.particles(foe.x, foe.y - 26, 'spark', {
          lifespan: 300, speed: { min: 50, max: 150 }, gravityY: 180,
          scale: { start: 0.7, end: 0 }, quantity: u.type === 'hero' ? 8 : 4, emitting: false, blendMode: 'ADD'
        }).setDepth(foe.y + 3);
        spark.explode(u.type === 'hero' ? 8 : 4);
        this.scene.time.delayedCall(600, () => spark.destroy());
        if (u.type === 'hero') {
          this.scene.cameras.main.shake(110, 0.0028);
          if (typeof Juice !== 'undefined') Juice.hitStop(30, 0.5);
        }
      }
    } else {
      const sp = u.speed * boost * (raging ? 1.35 : 1);
      let vx = (dx / d) * sp, vy = (dy / d) * sp;
      // تباعد بسيط بين البطل وحرسه
      for (const o of this.units) {
        if (o === u || o.side !== 'ally' || o.state === 'die') continue;
        const ox = u.x - o.x, oy = u.y - o.y;
        const od = Math.hypot(ox, oy);
        if (od > 0.1 && od < 30) { vx += (ox / od) * 26; vy += (oy / od) * 26; }
      }
      u.x += vx * dt / 1000;
      u.y += vy * dt / 1000;
      u.vx = vx / 1000; u.vy = vy / 1000;
      if (Math.abs(dx) > 3) u.spr.setScale(Math.abs(u.spr.scaleX) * (dx < 0 ? -1 : 1), Math.abs(u.spr.scaleY));
      u.mode = 'run';
    }
    this.placeUnit(u);
  },

  nearestGoblin(x, y) {
    let best = null, bd = 1e9;
    for (const b of this.scene.placed) {
      if (b.dead || b.owner !== 'goblin') continue;
      const d = Math.hypot(b.spr.x - x, b.spr.y - y);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  },

  /* وحدة هجوم على قرية الغيلان: بتمشي على أقرب مبنى وتكسره */
  tickRaidUnit(u, dt, rm, boost, raging) {
    const target = this.nearestGoblin(u.x, u.y);
    if (!target) { u.mode = 'run'; this.placeUnit(u); return; }
    u.target = target;
    const ap = this.approachPoint(u, target);
    const dx = ap.x - u.x, dy = ap.y - u.y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = u.type === 'hero' ? 56 : u.type === 'giant' ? 42 : 32;
    if (d <= reach) {
      u.mode = 'atk';
      u.cd -= dt;
      if (u.cd <= 0) {
        u.cd = u.rate / rm;
        if (u.type === 'breaker') { this.breakerBoom(u); return; }
        this.damageBuilding(target, u.dmg * rm, u);
        if (typeof Sfx !== 'undefined') (u.type === 'hero' ? Sfx.hammer() : Sfx.sword());
        if (typeof Pool !== 'undefined' && Pool.scene) {
          Pool.burst('spark', target.spr.x + Art.rnd(-18, 18), target.spr.y - 16, {
            lifespan: 320, speed: { min: 40, max: 120 }, gravityY: 200,
            scale: { start: 0.6, end: 0 }, blendMode: 'ADD'
          }, 5);
        }
        if (u.type === 'hero') {
          this.scene.cameras.main.shake(110, 0.0028);
          if (typeof Juice !== 'undefined') Juice.hitStop(30, 0.5);
        }
      }
    } else {
      const sp = u.speed * boost * (raging ? 1.35 : 1);
      u.x += (dx / d) * sp * dt / 1000;
      u.y += (dy / d) * sp * dt / 1000;
      if (Math.abs(dx) > 3) u.spr.setScale(Math.abs(u.spr.scaleX) * (dx < 0 ? -1 : 1), Math.abs(u.spr.scaleY));
      u.mode = 'run';
    }
    this.placeUnit(u);
  },

  /* العدو بيدافع عن نفسه ضد البطل */
  fightAlly(u, ally, dt) {
    u.mode = 'atk';
    u.cd -= dt;
    if (u.cd <= 0) {
      u.cd = u.rate || 900;
      this.damageUnit(ally, u.dmg, u.x, u.y);
      if (typeof Sfx !== 'undefined') Sfx.sword();
    }
    if (Math.abs(ally.x - u.x) > 3) {
      u.spr.setScale(Math.abs(u.spr.scaleX) * (ally.x < u.x ? -1 : 1), Math.abs(u.spr.scaleY));
    }
  },

  damageUnit(u, dmg, fromX, fromY) {
    if (!u || u.state === 'die') return;
    let d = dmg;
    if (u.type === 'knight' && u.shieldLeft > 0) {
      u.shieldLeft--;
      d *= 0.18;
      // وميض على الدرع
      const sh = this.scene.add.image(u.x - 10, u.y - 34, 'spark').setScale(1.1).setDepth(u.y + 2).setBlendMode('ADD');
      this.scene.tweens.add({ targets: sh, alpha: 0, scale: 0.2, duration: 240, onComplete: () => sh.destroy() });
      if (typeof Sfx !== 'undefined') Sfx.shield();
    }
    u.hp -= d;
    if (typeof Juice !== 'undefined') Juice.damage(u.x, u.y - 56, d, u.type === 'knight' && u.shieldLeft >= 0 && d < dmg * 0.5 ? 'shield' : (d > 60 ? 'crit' : 'unit'));
    // وميض أبيض
    u.spr.setTintFill(0xffffff);
    this.scene.time.delayedCall(85, () => { if (u.spr && u.spr.active) u.spr.clearTint(); });
    // ارتداد
    const ang = Math.atan2(u.y - fromY, u.x - fromX);
    u.kx += Math.cos(ang) * 90;
    u.ky += Math.sin(ang) * 90;
    // شريط صحة
    if (!u.hpBar) this.makeUnitHpBar(u);
    this.updateUnitHpBar(u);
    if (u.hp <= 0) this.killUnit(u);
  },

  makeUnitHpBar(u) {
    const w = 40;
    const bg = this.scene.add.rectangle(0, 0, w, 5, 0x1a1207, 0.8).setStrokeStyle(1, 0x000000, 0.5);
    const fill = this.scene.add.rectangle(-w / 2 + 1, 0, w - 2, 3, 0xd8503f, 1).setOrigin(0, 0.5);
    const cont = this.scene.add.container(u.x, u.y - 74, [bg, fill]).setDepth(u.y + 0.6);
    cont.setData('fill', fill); cont.setData('w', w - 2);
    u.hpBar = cont;
  },
  updateUnitHpBar(u) {
    if (!u.hpBar) return;
    const k = Math.max(0, u.hp / u.maxHp);
    u.hpBar.getData('fill').width = u.hpBar.getData('w') * k;
  },

  killUnit(u) {
    if (u.state === 'die') return;
    u.state = 'die'; u.mode = 'die'; u.frame = 0; u.frameT = 0;
    u.path = null;
    if (u.hpBar) { u.hpBar.destroy(); u.hpBar = null; }
    if (u.side === 'ally') {
      if (u.isHero && typeof Hero !== 'undefined') Hero.onDeath();
    } else {
      this.kills++;
      this.totalKills = (this.totalKills || 0) + 1;
    }
    this.updateWaveHud();
    // دم/غبار
    const puff = this.scene.add.particles(u.x, u.y - 10, 'dust', {
      lifespan: 520, speed: { min: 20, max: 70 }, scale: { start: 0.45, end: 0 },
      quantity: 6, emitting: false
    }).setDepth(u.y + 1);
    puff.explode(6);
    this.scene.time.delayedCall(800, () => puff.destroy());
  },

  removeUnit(u) {
    if (u.spr) u.spr.destroy();
    if (u.hpBar) u.hpBar.destroy();
    const i = this.units.indexOf(u);
    if (i >= 0) this.units.splice(i, 1);
    if (!this.enemiesAlive() && this.waveActive) this.waveCleared();
  },

  breakerBoom(u) {
    const b = u.target;
    u.state = 'die';
    if (typeof Sfx !== 'undefined') Sfx.boom(true);
    if (typeof Juice !== 'undefined') { Juice.hitStop(90, 0.06); Juice.shake(260, 0.009); }
    this.explosion(u.x, u.y - 14, 1.6, true);
    this.scene.cameras.main.shake(260, 0.009);
    this.scorch(u.x, u.y);
    this.damageBuilding(b, u.dmg, u);
    // شظايا
    for (let i = 0; i < 10; i++) {
      const sh = this.scene.add.image(u.x, u.y - 16, 'spark').setScale(Art.rnd(0.5, 1.1)).setDepth(26500).setBlendMode('ADD');
      this.scene.tweens.add({
        targets: sh, x: u.x + Art.rnd(-90, 90), y: u.y + Art.rnd(-70, 20),
        alpha: 0, duration: Art.rnd(360, 700), onComplete: () => sh.destroy()
      });
    }
    this.removeUnit(u);
  },

  /* ================= تدمير المباني ================= */
  damageBuilding(b, dmg, src) {
    if (!b || b.dead) return;
    b.hp -= dmg;
    if (typeof Juice !== 'undefined') {
      const def2 = BUILDINGS[b.type];
      Juice.damage(b.spr.x + Art.rnd(-16, 16), b.spr.y - (def2.topOffset || 100) * b.spr.scaleY * 0.55, dmg, dmg > 70 ? 'crit' : 'building');
    }
    if (!b.hpBar) this.makeHpBar(b);
    this.updateHpBar(b);
    if (!b.burning && b.hp <= b.maxHp * 0.5) this.startBurning(b);
    if (b.hp <= 0) this.destroyBuilding(b);
  },

  makeHpBar(b) {
    const w = 64;
    const bg = this.scene.add.rectangle(0, 0, w, 7, 0x1a1207, 0.85).setStrokeStyle(1.2, 0x000000, 0.6);
    const fill = this.scene.add.rectangle(-w / 2 + 1.5, 0, w - 3, 4, 0x62c462, 1).setOrigin(0, 0.5);
    const cont = this.scene.add.container(b.spr.x, b.spr.y, [bg, fill]).setDepth(b.spr.depth + 0.7);
    cont.setData('fill', fill); cont.setData('w', w - 3);
    b.hpBar = cont;
    this.placeHpBar(b);
  },
  placeHpBar(b) {
    const def = BUILDINGS[b.type];
    const y = b.spr.y - (def.topOffset || def.baseH * def.originY) * b.spr.scaleY - 14;
    b.hpBar.setPosition(b.spr.x, y);
    b.hpBar.setDepth(b.spr.depth + 0.7);
  },
  updateHpBar(b) {
    if (!b.hpBar) return;
    const k = Math.max(0, b.hp / b.maxHp);
    const fill = b.hpBar.getData('fill');
    fill.width = b.hpBar.getData('w') * k;
    fill.fillColor = k > 0.6 ? 0x62c462 : k > 0.3 ? 0xe0a72b : 0xd8503f;
  },

  startBurning(b) {
    b.burning = true;
    b.spr.setTint(0xc9a98f);
    const def = BUILDINGS[b.type];
    const top = { x: b.spr.x, y: b.spr.y - (def.topOffset || 120) * b.spr.scaleY * 0.6 };
    // دخان مستمر
    b.smokeEv = this.scene.add.particles(top.x, top.y, 'smoke', {
      lifespan: { min: 900, max: 1800 },
      speed: { min: 12, max: 44 },
      angle: { min: 250, max: 290 },
      gravityY: -34,
      scale: { start: 0.35, end: 1.5 },
      alpha: { start: 0.55, end: 0 },
      frequency: 240,
      quantity: 1
    }).setDepth(b.spr.depth + 0.8);
    // شرار متقطع
    b.sparkEv = this.scene.time.addEvent({
      delay: 380, loop: true, callback: () => {
        if (b.dead) return;
        const p = this.scene.add.particles(b.spr.x + Art.rnd(-26, 26), b.spr.y - Art.rnd(20, 70), 'spark', {
          lifespan: { min: 300, max: 700 }, speed: { min: 20, max: 90 },
          gravityY: 180, scale: { start: 0.55, end: 0 }, quantity: 3, emitting: false, blendMode: 'ADD'
        }).setDepth(b.spr.depth + 0.9);
        p.explode(3);
        this.scene.time.delayedCall(800, () => p.destroy());
      }
    });
    // شقوق
    this.drawCracks(b);
  },

  drawCracks(b) {
    const def = BUILDINGS[b.type];
    const g = this.scene.add.graphics().setDepth(b.spr.depth + 0.5);
    const cx = b.spr.x, cy = b.spr.y - def.topOffset * b.spr.scaleY * 0.45;
    const w = (def.baseW || 200) * b.spr.scaleX * 0.24;
    const h = (def.baseH || 260) * b.spr.scaleY * 0.22;
    for (let i = 0; i < 8; i++) {
      let x = cx + Art.rnd(-w, w), y = cy + Art.rnd(-h, h * 0.8);
      g.lineStyle(Art.rnd(1.2, 2.4), 0x140d06, Art.rnd(0.35, 0.7));
      g.beginPath();
      g.moveTo(x, y);
      const n = Art.rint(3, 5);
      for (let j = 0; j < n; j++) {
        x += Art.rnd(-9, 9); y += Art.rnd(5, 14);
        g.lineTo(x, y);
      }
      g.strokePath();
    }
    b.crackGfx = g;
  },

  destroyBuilding(b) {
    if (b.dead) return;
    b.dead = true;
    b.hp = 0;
    const def = BUILDINGS[b.type];
    const x = b.spr.x, y = b.spr.y - 24;

    this.explosion(x, y, b.type === 'townhall' ? 2.2 : 1.5, true);
    this.scene.cameras.main.shake(b.type === 'townhall' ? 420 : 260, b.type === 'townhall' ? 0.014 : 0.009);
    if (typeof Sfx !== 'undefined') Sfx.boom(b.type === 'townhall');
    if (typeof Juice !== 'undefined') Juice.hitStop(b.type === 'townhall' ? 140 : 95, 0.05);
    this.lostThisWave = (this.lostThisWave || 0) + 1;
    if (typeof Screens !== 'undefined') { Screens.lost = (Screens.lost || 0) + 1; }
    this.scorch(b.spr.x, b.spr.y + 4);

    // أنقاض
    const size = Math.max(def.cols, def.rows) >= 3 ? 3 : Math.max(def.cols, def.rows) === 2 ? 2 : 1;
    const rub = this.scene.add.image(b.spr.x, b.spr.y + 6, 'rubble' + size)
      .setOrigin(0.5, 0.62).setDepth(b.spr.y - 1);
    rub.setAlpha(0);
    this.scene.tweens.add({ targets: rub, alpha: 1, duration: 420 });
    // دخان ما بعد الانفجار
    const sm = this.scene.add.particles(b.spr.x, b.spr.y - 30, 'smoke', {
      lifespan: { min: 1400, max: 2600 }, speed: { min: 10, max: 40 },
      angle: { min: 250, max: 290 }, gravityY: -22,
      scale: { start: 0.6, end: 2.6 }, alpha: { start: 0.5, end: 0 },
      frequency: 260, quantity: 1
    }).setDepth(b.spr.y + 0.4);
    this.scene.time.delayedCall(4200, () => sm.destroy());

    // تنظيف
    if (b.hpBar) { b.hpBar.destroy(); b.hpBar = null; }
    if (b.crackGfx) { b.crackGfx.destroy(); b.crackGfx = null; }
    if (b.smokeEv) { b.smokeEv.destroy(); b.smokeEv = null; }
    if (b.sparkEv) { b.sparkEv.remove(); b.sparkEv = null; }
    if (b.turret) { b.turret.destroy(); b.turret = null; }
    if (b.bar) { b.bar.destroy(); b.bar = null; }
    if (b.sparkTimer) { b.sparkTimer.remove(); b.sparkTimer = null; }
    (b.workers || []).forEach(w => w.destroy());
    b.workers = [];
    if (b.bubble) b.bubble.destroy();
    b.upgrading = null;
    b.spr.destroy();
    if (b.shadow) b.shadow.destroy();

    // فك البلاطات
    for (let c = b.c0; c < b.c0 + def.cols; c++) {
      for (let r = b.r0; r < b.r0 + def.rows; r++) delete this.scene.occupied[c + ',' + r];
    }
    const i = this.scene.placed.indexOf(b);
    if (i >= 0) this.scene.placed.splice(i, 1);
    if (typeof Phase2 !== 'undefined' && Phase2.selected === b) Phase2.deselect();

    toast(def.name + ' اتهدم!');
    if (typeof Survival !== 'undefined' && Survival.active && b.type === 'townhall') Survival.onDefeat();
    if (typeof Screens !== 'undefined' && Screens.started) {
      if (b.type === 'townhall') Screens.battleEnd('defeat');
      else Screens.save();
    }
  },

  /* ================= الموجات ================= */
  updateWaveHud() {
    if (!this.waveActive) return;
    const alive = this.enemiesAlive();
    this.showWave('الموجة ' + this.wave, alive + ' عدو متبقّي');
    if (!alive && this.scene.time.now - (this.waveStartAt || 0) > 1500) this.waveCleared();
  },

  showWave(title, sub) {
    if (!this.waveEl) return;
    this.waveEl.hidden = false;
    this.waveEl.classList.remove('cleared');
    if (this.waveTitle) this.waveTitle.textContent = title;
    if (this.waveSub) this.waveSub.textContent = sub;
  },

  waveCleared() {
    if (!this.waveActive) return;
    this.waveActive = false;
    if (this.waveEl) {
      this.waveEl.classList.add('cleared');
      if (this.waveTitle) this.waveTitle.textContent = 'الموجة ' + this.wave + ' اتصدّت';
      if (this.waveSub) this.waveSub.textContent = 'خسائر العدو: ' + this.kills;
    }
    if (this.atkBtn) { this.atkBtn.classList.remove('busy'); this.atkBtn.disabled = false; }
    toast('الموجة ' + this.wave + ' اتصدّت! اضغط هجوم للموجة الجاية');
    if (typeof Juice !== 'undefined') { Juice.banner('الموجة اتصدّت', '#b6ffc4'); Juice.shake(180, 0.004); }
    if (typeof Survival !== 'undefined' && Survival.active) {
      Survival.onWaveCleared();
      return;
    }
    if (typeof Screens !== 'undefined' && Screens.started) Screens.battleEnd('victory');
  }
};
/* ===========================================================
   spells.js — المرحلة ٥: تعويذات السحر
   صاعقة (ضرر + شلل)، دائرة شفاء، وتعويذة غضب.
   اللاعب يضغط زر التعويذة وبعدها يضغط مكانها على الخريطة.
   =========================================================== */
const Spells = {
  COLORS: { lightning: 0x9fd8ff, heal: 0x6ef08a, rage: 0xb47cff },

  init(scene) {
    this.scene = scene;
    this.aiming = null;
    this.cd = { lightning: 0, heal: 0, rage: 0 };
    this.auras = [];
    this.btns = {};

    document.querySelectorAll('.spell').forEach(btn => {
      const key = btn.dataset.spell;
      if (!key) return;
      this.btns[key] = btn;
      btn.addEventListener('click', (e) => { e.preventDefault(); this.aim(key); });
    });

    this.preview = scene.add.graphics().setDepth(30000).setVisible(false);
    this.chip = document.getElementById('chip-mode');
  },

  /* ---------- اختيار التعويذة ---------- */
  aim(key) {
    if (!this.cd || !SPELLS[key]) return;
    if (typeof Sfx !== 'undefined') Sfx.click();
    if (!Combat.waveActive && !(typeof Campaign !== 'undefined' && Campaign.active)) { toast('التعويذات بتشتغل وقت الهجوم بس'); return; }
    if (this.cd[key] > 0) { toast(SPELLS[key].name + ' لسه بتتجهّز'); return; }
    if (this.aiming === key) { this.stopAim(); return; }

    this.aiming = key;
    const d = SPELLS[key], col = this.COLORS[key];
    this.preview.clear();
    this.preview.fillStyle(col, 0.15);
    this.preview.lineStyle(3, col, 0.9);
    this.preview.fillEllipse(0, 0, d.radius * 2, d.radius);
    this.preview.strokeEllipse(0, 0, d.radius * 2, d.radius);
    this.preview.lineStyle(1.5, 0xffffff, 0.5);
    this.preview.strokeEllipse(0, 0, d.radius * 1.3, d.radius * 0.65);
    this.preview.setVisible(true);
    if (this.chip) this.chip.textContent = 'تحديد التعويذة';
    Object.keys(this.btns).forEach(k => this.btns[k].classList.toggle('aiming', k === key));
    toast(key === 'lightning' ? 'اضغط على الأرض عشان تنزّل الصاعقة'
      : key === 'heal' ? 'اضغط مكان دائرة الشفاء' : 'اضغط مكان دائرة الغضب');
  },

  stopAim() {
    this.aiming = null;
    if (this.preview) this.preview.setVisible(false);
    if (this.chip) this.chip.textContent = 'استكشاف';
    Object.keys(this.btns).forEach(k => this.btns[k].classList.remove('aiming'));
  },

  /* ---------- تنفيذ التعويذة على الخريطة ---------- */
  castAt(wx, wy) {
    const key = this.aiming;
    if (!key) return false;
    const d = SPELLS[key];
    this.stopAim();
    if (this.cd[key] > 0) return false;
    this.cd[key] = d.cd;
    if (key === 'lightning') this.lightning(wx, wy);
    else this.aura(key, wx, wy);
    return true;
  },

  /* ---------- الصاعقة ---------- */
  lightning(x, y) {
    const d = SPELLS.lightning;
    const scene = this.scene;
    const topY = y - 760;

    // شعاع متعرج
    const bolt = scene.add.graphics().setDepth(31000);
    const drawBolt = (width, color, alphaK) => {
      bolt.lineStyle(width, color, alphaK);
      let px = x + Art.rnd(-14, 14), py = topY;
      bolt.beginPath();
      bolt.moveTo(px, py);
      const seg = 11;
      for (let i = 1; i <= seg; i++) {
        const t = i / seg;
        px = x + (1 - t) * Art.rnd(-26, 26) + Art.rnd(-9, 9);
        py = topY + (y - topY) * t;
        bolt.lineTo(px, py);
      }
      bolt.strokePath();
    };
    drawBolt(16, 0x6fb9ff, 0.35);
    drawBolt(6, 0xdff2ff, 1);
    drawBolt(2.5, 0xffffff, 1);
    // فرع صغير
    bolt.lineStyle(3, 0xcbe8ff, 0.85);
    bolt.beginPath();
    bolt.moveTo(x + Art.rnd(-12, 12), topY + (y - topY) * 0.45);
    bolt.lineTo(x + Art.rnd(-60, 60), topY + (y - topY) * 0.62);
    bolt.strokePath();

    scene.tweens.add({ targets: bolt, alpha: 0, duration: 420, delay: 130, onComplete: () => bolt.destroy() });

    // وميض
    const flash = scene.add.image(x, y - 10, 'glow')
      .setDepth(30900).setTint(0xbfe4ff).setBlendMode('ADD').setAlpha(0.95).setScale(3.4);
    scene.tweens.add({ targets: flash, scale: 7, alpha: 0, duration: 520, onComplete: () => flash.destroy() });
    const core = scene.add.image(x, y - 6, 'glow')
      .setDepth(30901).setBlendMode('ADD').setAlpha(1).setScale(1.2);
    scene.tweens.add({ targets: core, scale: 2.6, alpha: 0, duration: 260, onComplete: () => core.destroy() });

    // انفجار وأرض محروقة
    Combat.explosion(x, y - 6, 1.5, true);
    Combat.scorch(x, y);
    scene.cameras.main.shake(340, 0.013);
    if (typeof Sfx !== 'undefined') Sfx.thunder();
    if (typeof Juice !== 'undefined') { Juice.hitStop(110, 0.05); Juice.shake(340, 0.013); }

    // ضرر وشلل
    const now = scene.time.now;
    let hits = 0;
    for (const u of Combat.units.slice()) {
      if (u.side === 'ally' || u.state === 'die') continue;
      const dist = Math.hypot(u.x - x, (u.spr.y - 18) - y);
      if (dist > d.radius) continue;
      hits++;
      const k = 1 - (dist / d.radius) * 0.45;
      Combat.damageUnit(u, d.dmg * k, x, y);
      if (u.state !== 'die') u.stunUntil = now + d.stun;
    }
    if (typeof Juice !== 'undefined') Juice.banner('صاعقة!', '#bfe4ff');
    toast(hits ? 'الصاعقة ضربت ' + hits + ' عدو' : 'الصاعقة نزلت');
  },

  /* ---------- دوائر الشفاء والغضب ---------- */
  aura(key, x, y) {
    const d = SPELLS[key];
    const scene = this.scene;
    const col = this.COLORS[key];
    const now = scene.time.now;

    const g = scene.add.graphics().setDepth(-7000);
    const paint = () => {
      g.clear();
      g.fillStyle(col, key === 'heal' ? 0.26 : 0.3);
      g.fillEllipse(0, 0, d.radius * 2, d.radius);
      g.lineStyle(5, col, 0.95);
      g.strokeEllipse(0, 0, d.radius * 2, d.radius);
      g.lineStyle(2.5, 0xffffff, 0.45);
      g.strokeEllipse(0, 0, d.radius * 1.35, d.radius * 0.68);
      g.lineStyle(2, col, 0.55);
      g.strokeEllipse(0, 0, d.radius * 0.7, d.radius * 0.35);
    };
    paint();
    g.setPosition(x, y);

    // جزيئات الهالة
    const em = scene.add.particles(x, y, 'spark', {
      lifespan: { min: 700, max: 1400 },
      x: { min: -d.radius * 0.85, max: d.radius * 0.85 },
      y: { min: -d.radius * 0.24, max: d.radius * 0.24 },
      speedY: { min: -46, max: -14 },
      speedX: { min: -12, max: 12 },
      scale: { start: 0.7, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: col,
      quantity: 2,
      frequency: 55,
      blendMode: 'ADD'
    }).setDepth(-6900);

    // حلقة بتتوسّع عند الرمي
    const ring = scene.add.image(x, y, 'glow')
      .setDepth(-6950).setTint(col).setBlendMode('ADD').setAlpha(0.9).setScale(0.6);
    scene.tweens.add({ targets: ring, scale: d.radius / 70, alpha: 0, duration: 620, onComplete: () => ring.destroy() });

    this.auras.push({ key, x, y, gfx: g, em, until: now + d.dur, seed: Math.random() * 6 });
    if (typeof Sfx !== 'undefined') (key === 'heal' ? Sfx.heal() : Sfx.rage());
    if (typeof Juice !== 'undefined') {
      Juice.banner(key === 'heal' ? 'دائرة شفاء' : 'تعويذة غضب', key === 'heal' ? '#9dfd9d' : '#d8b6ff');
      Juice.shake(140, 0.002);
    }
    toast(key === 'heal' ? 'دائرة الشفاء اتفعّلت' : 'تعويذة الغضب اتفعّلت');
  },

  /* ---------- التحديث ---------- */
  tick(dt) {
    if (!this.scene) return;
    const now = this.scene.time.now;

    // تبريد الأزرار
    let anyCooling = false;
    Object.keys(this.cd).forEach(k => {
      if (this.cd[k] > 0) { this.cd[k] = Math.max(0, this.cd[k] - dt); anyCooling = true; }
      const btn = this.btns[k];
      if (!btn) return;
      const d = SPELLS[k];
      const pct = this.cd[k] > 0 ? this.cd[k] / d.cd : 0;
      btn.style.setProperty('--cool', pct.toFixed(3));
      const label = btn.querySelector('.sp-cd');
      if (label) label.textContent = this.cd[k] > 0 ? Math.ceil(this.cd[k] / 1000) + 'ث' : '';
      btn.classList.toggle('off', (!Combat.waveActive && !(typeof Campaign !== 'undefined' && Campaign.active)) || this.cd[k] > 0);
    });
    if (!Combat.waveActive && !(typeof Campaign !== 'undefined' && Campaign.active) && this.aiming) this.stopAim();

    // معاينة مكان التعويذة
    if (this.aiming) {
      const p = this.scene.input.activePointer;
      this.preview.setPosition(p.worldX, p.worldY);
      this.preview.setVisible(true);
    }

    // تأثير الدوائر
    for (let i = this.auras.length - 1; i >= 0; i--) {
      const a = this.auras[i];
      if (now >= a.until) {
        a.gfx.destroy();
        a.em.destroy();
        this.auras.splice(i, 1);
        continue;
      }
      a.gfx.setAlpha(0.72 + Math.sin(now / 200 + a.seed) * 0.22);
      if (a.key === 'heal') this.applyHeal(a, dt);
      else this.applyRage(a, now);
    }
  },

  applyHeal(a, dt) {
    const d = SPELLS.heal;
    const r2 = d.radius * d.radius;
    for (const u of Combat.units) {
      if (u.side !== 'ally' || u.state === 'die') continue;
      const dx = u.x - a.x, dy = (u.y - a.y) * 2;
      if (dx * dx + dy * dy > r2) continue;
      if (u.hp >= u.maxHp) continue;
      const before = u.hp;
      u.hp = Math.min(u.maxHp, u.hp + d.hps * dt / 1000);
      if (u.hpBar) Combat.updateUnitHpBar(u);
      if (u.hp - before > 3 && Math.random() < 0.25 && typeof Juice !== 'undefined') {
        Juice.damage(u.x + Art.rnd(-8, 8), u.y - 62, Math.round(u.hp - before), 'heal');
      }
    }
    // بترمّم المباني اللي جوه الدايرة
    for (const b of this.scene.placed) {
      if (b.dead || b.hp >= b.maxHp) continue;
      const dx = b.spr.x - a.x, dy = (b.spr.y - a.y) * 2;
      if (dx * dx + dy * dy > r2) continue;
      b.hp = Math.min(b.maxHp, b.hp + d.repair * dt / 1000);
      if (b.hpBar) Combat.updateHpBar(b);
    }
  },

  applyRage(a, now) {
    const d = SPELLS.rage;
    const r2 = d.radius * d.radius;
    for (const u of Combat.units) {
      if (u.side !== 'ally' || u.state === 'die') continue;
      const dx = u.x - a.x, dy = (u.y - a.y) * 2;
      if (dx * dx + dy * dy > r2) continue;
      u.rageUntil = now + 320;
    }
    // الأبراج كمان بتضرب أسرع جوه دايرة الغضب
    for (const b of this.scene.placed) {
      if (b.dead || !COMBAT.tower[b.type]) continue;
      const dx = b.spr.x - a.x, dy = (b.spr.y - a.y) * 2;
      if (dx * dx + dy * dy > r2) continue;
      b.rageUntil = now + 320;
    }
  }
};
/* ===========================================================
   hero.js — المرحلة ٥: بطل القرية (الملك البربري)
   بينزل المعركة مع كل موجة، بيقاتل الجنود، وله قدرة خاصة:
   صرخة بتستدعي حرس وبتزوّد سرعته.
   =========================================================== */
const Hero = {
  init(scene) {
    this.scene = scene;
    this.unit = null;
    this.cd = 0;
    this.hud = document.getElementById('hero-hud');
    this.fill = document.getElementById('hero-hp-fill');
    this.hpText = document.getElementById('hero-hp-text');
    this.btn = document.getElementById('hero-ability');
    this.btnCd = document.getElementById('hero-ability-cd');
    if (this.btn) {
      this.btn.addEventListener('click', (e) => { e.preventDefault(); this.ability(); });
    }
  },

  /* مكان النزول: جنب البيت الرئيسي */
  spawnSpot() {
    const hall = this.scene.placed.find(b => b.type === 'townhall' && !b.dead);
    if (hall) {
      const def = BUILDINGS.townhall;
      const hc = hall.c0 + (def.cols - 1) / 2, hr = hall.r0 + (def.rows - 1) / 2;
      for (let ring = 2; ring <= 6; ring++) {
        let best = null;
        for (let dc = -ring; dc <= ring; dc++) {
          for (let dr = -ring; dr <= ring; dr++) {
            if (Math.max(Math.abs(dc), Math.abs(dr)) !== ring) continue;
            const c = Math.round(hc + dc), r = Math.round(hr + dr);
            if (!Nav.free(c, r)) continue;
            // نفضّل النزول قدام البيت (الجنوب) عشان البطل يبان
            if (!best || r > best.r) best = { c, r };
          }
        }
        if (best) return best;
      }
    }
    const mid = { c: Math.round(MAP.cols / 2), r: Math.round(MAP.rows / 2) };
    const f = Nav.nearestFree(mid.c, mid.r);
    return f || mid;
  },

  alive() {
    return !!(this.unit && this.unit.spr && this.unit.spr.active && this.unit.state !== 'die');
  },

  onWaveStart() {
    if (this.alive()) {
      // البطل اللي عايش بيستعيد صحته مع الموجة الجديدة
      this.unit.hp = this.unit.maxHp;
      if (this.unit.hpBar) Combat.updateUnitHpBar(this.unit);
      this.showHud(true);
      return;
    }
    this.spawn();
  },

  spawn() {
    const s = this.spawnSpot();
    const u = Combat.spawn('hero', s.c, s.r, 1, 'ally');
    u.isHero = true;
    u.cd = 600;
    this.unit = u;
    this.showHud(true);
    // نزول البطل: غبار + هالة
    const ring = this.scene.add.image(u.x, u.y - 6, 'glow')
      .setDepth(u.y - 2).setTint(0xffd77a).setAlpha(0.9).setScale(0.5);
    this.scene.tweens.add({ targets: ring, scale: 2.4, alpha: 0, duration: 620, onComplete: () => ring.destroy() });
    const puff = this.scene.add.particles(u.x, u.y, 'dust', {
      lifespan: 620, speed: { min: 40, max: 140 }, scale: { start: 0.6, end: 0 },
      quantity: 14, emitting: false
    }).setDepth(u.y + 1);
    puff.explode(14);
    this.scene.time.delayedCall(900, () => puff.destroy());
    if (typeof Sfx !== 'undefined') Sfx.shout();
    if (typeof Juice !== 'undefined') Juice.banner('البطل نزل!', '#ffd77a');
  },

  showHud(on) {
    if (this.hud) this.hud.hidden = !on;
    if (this.btn) this.btn.hidden = !on;
  },

  onDeath() {
    this.showHud(false);
    if (typeof Sfx !== 'undefined') Sfx.defeat();
    if (typeof Juice !== 'undefined') Juice.banner('البطل وقع!', '#ff9a8a');
    toast('البطل وقع — هيرجع مع الموجة الجاية');
  },

  tick(dt) {
    const now = this.scene.time.now;
    if (this.cd > 0) this.cd = Math.max(0, this.cd - dt);

    if (!this.alive()) {
      if (this.hud && !this.hud.hidden) this.showHud(false);
      if (this.btn) this.btn.classList.add('off');
      return;
    }
    const u = this.unit;
    if (this.hud && this.hud.hidden) this.showHud(true);
    if (this.fill) {
      const k = Math.max(0, Math.min(1, u.hp / u.maxHp));
      this.fill.style.width = (k * 100).toFixed(1) + '%';
      this.fill.style.background = k > 0.6
        ? 'linear-gradient(180deg,#7ef08f,#2fa94a)'
        : k > 0.3 ? 'linear-gradient(180deg,#ffd979,#d99a1f)' : 'linear-gradient(180deg,#ff8d7a,#c23a24)';
    }
    if (this.hpText) this.hpText.textContent = Math.max(0, Math.round(u.hp)) + ' / ' + Math.round(u.maxHp);

    if (this.btn) {
      const ready = this.cd <= 0;
      this.btn.classList.toggle('off', !ready);
      if (this.btnCd) this.btnCd.textContent = ready ? 'صرخة' : Math.ceil(this.cd / 1000);
    }
    // هالة زرقا حوالين البطل وقت السرعة
    if (u.boostUntil && now < u.boostUntil && Math.random() < 0.12) {
      const sp = this.scene.add.image(u.x + Art.rnd(-24, 24), u.y - Art.rnd(10, 60), 'spark')
        .setDepth(u.y + 2).setTint(0xffe08a).setScale(Art.rnd(0.4, 0.8)).setBlendMode('ADD');
      this.scene.tweens.add({ targets: sp, alpha: 0, y: sp.y - 24, duration: 420, onComplete: () => sp.destroy() });
    }
  },

  ability() {
    const u = this.unit;
    if (!this.alive()) { toast('البطل مش في المعركة'); return; }
    if (this.cd > 0) { toast('القدرة لسه بتتجهّز'); return; }
    this.cd = HERO.abilityCd;
    u.boostUntil = this.scene.time.now + HERO.boostDur;
    u.cd = 0;

    // استدعاء الحرس
    const t = worldToTile(u.x, u.y);
    for (let i = 0; i < HERO.militia; i++) {
      const ang = (i / HERO.militia) * Math.PI * 2;
      const c = Math.round(t.c + Math.cos(ang) * 1.6);
      const r = Math.round(t.r + Math.sin(ang) * 1.6);
      const spot = Nav.nearestFree(c, r) || { c: Math.round(t.c), r: Math.round(t.r) };
      const m = Combat.spawn('militia', spot.c, spot.r, 1, 'ally');
      m.cd = 300;
      const ring = this.scene.add.image(m.x, m.y - 4, 'glow')
        .setDepth(m.y - 1).setTint(0xffe08a).setAlpha(0.85).setScale(0.35);
      this.scene.tweens.add({ targets: ring, scale: 1.4, alpha: 0, duration: 460, onComplete: () => ring.destroy() });
    }

    // موجة صرخة
    const shock = this.scene.add.image(u.x, u.y - 18, 'glow')
      .setDepth(u.y + 3).setTint(0xffd77a).setAlpha(0.95).setScale(0.6).setBlendMode('ADD');
    this.scene.tweens.add({ targets: shock, scale: 4.2, alpha: 0, duration: 620, onComplete: () => shock.destroy() });
    const sp = this.scene.add.particles(u.x, u.y - 40, 'spark', {
      lifespan: { min: 260, max: 620 }, speed: { min: 90, max: 260 },
      scale: { start: 1, end: 0 }, quantity: 18, emitting: false, blendMode: 'ADD'
    }).setDepth(u.y + 4);
    sp.explode(18);
    this.scene.time.delayedCall(800, () => sp.destroy());

    if (typeof Sfx !== 'undefined') { Sfx.shout(); Sfx.rally(); }
    if (typeof Juice !== 'undefined') {
      Juice.banner('صرخة البطل!', '#ffe08a');
      Juice.shake(260, 0.006);
      Juice.hitStop(70, 0.25);
    }
    toast('البطل استدعى حرسه واشتدّ!');
  }
};
/* ===========================================================
   survival.js — المرحلة ٦: وضع التحدي (موجات لا نهائية) + لوحة الصدارة
   =========================================================== */
const Survival = {
  KEY: 'bastion_survival_v1',

  init(scene) {
    this.scene = scene;
    this.active = false;
    this.best = 0;
    this.runs = [];
    this.load();
    this.btn = document.getElementById('btn-survival');
    this.hud = document.getElementById('survival-hud');
    this.hudWave = document.getElementById('sv-wave');
    this.hudBest = document.getElementById('sv-best');
    if (this.btn) this.btn.addEventListener('click', (e) => { e.preventDefault(); this.toggle(); });
    this.render();
  },

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw) {
        const d = JSON.parse(raw);
        this.best = d.best || 0;
        this.runs = Array.isArray(d.runs) ? d.runs : [];
      }
    } catch (e) {}
  },

  save() {
    try { localStorage.setItem(this.KEY, JSON.stringify({ best: this.best, runs: this.runs.slice(0, 5) })); } catch (e) {}
  },

  toggle() {
    if (typeof Sfx !== 'undefined') Sfx.click();
    if (this.active) this.stop(true);
    else this.start();
  },

  start() {
    if (this.active) return;
    if (typeof Combat !== 'undefined' && Combat.waveActive) { toast('خلص الموجة الحالية الأول'); return; }
    this.active = true;
    Combat.wave = 0;
    this.render();
    toast('وضع التحدي: موجات مش هتخلص!');
    if (typeof Juice !== 'undefined') Juice.banner('وضع التحدي', '#ffd77a');
    if (typeof Sfx !== 'undefined') Sfx.rally();
    Combat.startWave();
  },

  stop(quiet) {
    this.active = false;
    this.render();
    if (!quiet) toast('وضع التحدي وقف');
  },

  /* الموجة اتصدّت: نبدأ اللي بعدها على طول */
  onWaveCleared() {
    if (!this.active) return;
    const w = Combat.wave;
    if (w > this.best) { this.best = w; this.save(); }
    this.render();
    this.scene.time.delayedCall(1400, () => {
      if (this.active && !Combat.waveActive) Combat.startWave();
    });
  },

  /* خسر البيت الرئيسي */
  onDefeat() {
    if (!this.active) return;
    const w = Combat.wave;
    if (w > this.best) this.best = w;
    this.runs.push({ wave: w, ts: Date.now() });
    this.runs.sort((a, b) => b.wave - a.wave);
    this.runs = this.runs.slice(0, 5);
    this.save();
    this.active = false;
    this.render();
  },

  render() {
    if (this.btn) {
      this.btn.classList.toggle('on', this.active);
      this.btn.textContent = this.active ? 'إيقاف التحدي' : 'وضع التحدي';
    }
    if (this.hud) this.hud.hidden = !this.active;
    if (this.hudWave) this.hudWave.textContent = 'الموجة ' + (Combat.wave || 0);
    if (this.hudBest) this.hudBest.textContent = 'أفضل موجة: ' + (this.best || 0);
    const list = document.getElementById('sv-list');
    if (list) {
      list.innerHTML = (this.runs.length ? this.runs : [{ wave: this.best, ts: Date.now() }])
        .map((r, i) => '<div class="sv-row"><span>' + (i + 1) + '</span><b>' + (r.wave || 0) + '</b><span>موجة</span></div>')
        .join('');
    }
  }
};
/* ===========================================================
   campaign.js — المرحلة ٦: خريطة الحملة (١٠ قرى غيلان)
   اللاعب بيهجم على قرية، بينزّل جيشه على الخريطة، بيكسر مبانيها
   وبيكسب دهب. كل قرية ليها تصميم دفاعي مختلف وصعوبة أعلى.
   =========================================================== */
const Campaign = {
  KEY: 'bastion_campaign_v1',
  active: false,
  village: 0,
  aiming: null,

  init(scene) {
    this.scene = scene;
    this.saved = null;
    this.cleared = [];
    this.unlocked = 1;
    this.load();

    this.btn = document.getElementById('btn-campaign');
    this.overlay = document.getElementById('campaign');
    this.grid = document.getElementById('camp-grid');
    this.bar = document.getElementById('raidbar');
    this.barTitle = document.getElementById('raid-title');
    if (this.btn) this.btn.addEventListener('click', (e) => { e.preventDefault(); this.open(); });
    const close = document.getElementById('camp-close');
    if (close) close.addEventListener('click', () => this.close());
    document.querySelectorAll('.raid-unit').forEach(b => {
      b.addEventListener('click', (e) => { e.preventDefault(); this.pick(b.dataset.unit); });
    });
    const flee = document.getElementById('raid-flee');
    if (flee) flee.addEventListener('click', () => this.end(false));
    this.army = {};
    this.render();
  },

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw) {
        const d = JSON.parse(raw);
        this.cleared = Array.isArray(d.cleared) ? d.cleared : [];
        this.unlocked = d.unlocked || 1;
      }
    } catch (e) {}
  },
  save() {
    try { localStorage.setItem(this.KEY, JSON.stringify({ cleared: this.cleared, unlocked: this.unlocked })); } catch (e) {}
  },

  /* ---------- تعريف القرى ---------- */
  villageDef(i) {
    const names = [
      'قرية الغيلان الصغيرة', 'معسكر الأشواك', 'وادي الغبار', 'حصن الحجارة',
      'مخبأ الدهب', 'برج الرمال', 'قلعة الفطر', 'معقل الظلام', 'عرين النار', 'قلعة الزعيم'
    ];
    return {
      id: i + 1,
      name: names[i],
      stars: i + 1,
      reward: 350 + i * 320,
      army: {
        knight: 8 + i,
        giant: 2 + Math.floor(i / 2),
        breaker: 1 + Math.floor(i / 3),
        hero: 1
      }
    };
  },

  layout(i) {
    const L = [];
    const cx = 8, cy = 8;
    L.push(['townhall', cx - 1, cy - 1]);
    const towers = 2 + i;
    const kinds = ['cannon', 'archer', 'wizard'];
    for (let t = 0; t < towers; t++) {
      const ang = (t / towers) * Math.PI * 2 + i * 0.7;
      const rad = 4 + (t % 3);
      const c = Math.round(cx + Math.cos(ang) * rad);
      const r = Math.round(cy + Math.sin(ang) * rad);
      L.push([kinds[(t + i) % 3], c, r]);
    }
    const wallN = 12 + i * 2;
    const wr = 5 + (i % 3);
    for (let k = 0; k < wallN; k++) {
      const ang = (k / wallN) * Math.PI * 2;
      L.push(['wall', Math.round(cx + Math.cos(ang) * wr), Math.round(cy + Math.sin(ang) * wr)]);
    }
    for (let m = 0; m < 2 + Math.floor(i / 2); m++) L.push(['mine', cx - 3 + m * 3, cy + 3]);
    return L;
  },

  /* ---------- الخريطة ---------- */
  open() {
    if (typeof Sfx !== 'undefined') Sfx.click();
    if (this.active) return;
    this.render();
    if (this.overlay) this.overlay.hidden = false;
  },
  close() {
    if (this.overlay) this.overlay.hidden = true;
  },

  render() {
    if (!this.grid) return;
    let html = '';
    for (let i = 0; i < 10; i++) {
      const d = this.villageDef(i);
      const done = this.cleared.indexOf(d.id) >= 0;
      const locked = d.id > this.unlocked;
      html += '<button class="camp-card' + (done ? ' done' : '') + (locked ? ' locked' : '') + '" data-v="' + i + '"' + (locked ? ' disabled' : '') + '>'
        + '<span class="cc-num">' + d.id + '</span>'
        + '<span class="cc-name">' + d.name + '</span>'
        + '<span class="cc-stars">' + '★'.repeat(Math.min(5, Math.ceil(d.stars / 2))) + '</span>'
        + '<span class="cc-reward"><i class="coin-ico"></i>' + d.reward + '</span>'
        + '<span class="cc-state">' + (done ? 'اتدمّرت ✓' : locked ? 'مقفولة' : 'اهجم') + '</span>'
        + '</button>';
    }
    this.grid.innerHTML = html;
    this.grid.querySelectorAll('.camp-card').forEach(el => {
      el.addEventListener('click', () => {
        const i = parseInt(el.dataset.v, 10);
        if (this.cleared.indexOf(i + 1) >= 0) { toast('القرية دي اتدمّرت خلاص'); return; }
        this.close();
        this.start(i);
      });
    });
  },

  /* ---------- بدء الهجوم ---------- */
  start(i) {
    if (this.active) return;
    if (typeof Combat !== 'undefined' && Combat.waveActive) { toast('خلص الموجة الحالية الأول'); return; }
    const def = this.villageDef(i);
    const scene = this.scene;

    // نحفظ القلعة بتاعت اللاعب
    this.saved = scene.placed.map(b => ({ t: b.type, c: b.c0, r: b.r0, l: b.level }));
    scene.placed.slice().forEach(b => Screens.removeBuilding(b));

    // نبني قرية الغيلان
    let built = 0;
    this.layout(i).forEach(([type, c, r]) => {
      if (c < 0 || r < 0 || c > MAP.cols - 1 || r > MAP.rows - 1) return;
      const def2 = BUILDINGS[type];
      let free = true;
      for (let cc = c; cc < c + def2.cols && free; cc++) {
        for (let rr = r; rr < r + def2.rows && free; rr++) if (scene.occupied[cc + ',' + rr]) free = false;
      }
      if (!free) return;
      const rec = scene.addBuilding(type, c, r);
      rec.owner = 'goblin';
      rec.spr.setTint(0xa9dfa2);
      if (rec.shadow) rec.shadow.setTint(0x88bb88);
      built++;
    });

    this.active = true;
    this.village = i;
    this.army = Object.assign({}, def.army);
    this.aiming = null;
    Combat.raid = true;
    Combat.wave = 0;

    // كاميرا على القرية
    const cam = scene.cameras.main;
    const mid = tileToWorld((MAP.cols - 1) / 2, (MAP.rows - 1) / 2);
    cam.setZoom(0.72);
    cam.centerOn(mid.x, mid.y);

    if (this.bar) this.bar.hidden = false;
    const bb = document.getElementById('buildbar');
    if (bb) bb.classList.add('hidden');
    if (typeof BuildSystem !== 'undefined') BuildSystem.cancel();
    if (typeof Phase2 !== 'undefined') Phase2.deselect();
    if (this.barTitle) this.barTitle.textContent = def.name;
    this.updateBar();
    if (typeof Juice !== 'undefined') { Juice.banner(def.name, '#ffd9a0'); Juice.shake(180, 0.003); }
    if (typeof Sfx !== 'undefined') Sfx.rally();
    toast('اختار وحدة واضغط على الأرض عشان تنزّلها');
  },

  updateBar() {
    document.querySelectorAll('.raid-unit').forEach(b => {
      const k = b.dataset.unit;
      const n = this.army[k] || 0;
      const el = b.querySelector('.ru-count');
      if (el) el.textContent = n;
      b.classList.toggle('empty', n <= 0);
      b.classList.toggle('aiming', this.aiming === k);
    });
  },

  pick(unit) {
    if (!this.active) return;
    if (typeof Sfx !== 'undefined') Sfx.click();
    if ((this.army[unit] || 0) <= 0) { toast('مفيش من الوحدة دي'); return; }
    this.aiming = this.aiming === unit ? null : unit;
    this.updateBar();
    if (this.aiming) toast('اضغط على الأرض عشان تنزّل ' + (COMBAT.unit[unit].name || unit));
  },

  /* ضغطة على الخريطة وقت الهجوم */
  deployAt(wx, wy) {
    if (!this.active || !this.aiming) return false;
    const unit = this.aiming;
    if ((this.army[unit] || 0) <= 0) { this.aiming = null; this.updateBar(); return false; }
    const t = worldToTile(wx, wy);
    const spot = Nav.nearestFree(Math.round(t.c), Math.round(t.r));
    if (!spot) { toast('مش مكان ينفع'); return true; }
    const u = Combat.spawn(unit, spot.c, spot.r, 1, 'ally');
    u.raid = true;
    if (unit === 'hero' && typeof Hero !== 'undefined') {
      Hero.unit = u;
      u.isHero = true;
      Hero.showHud(true);
    }
    this.army[unit]--;
    if (this.army[unit] <= 0) this.aiming = null;
    this.updateBar();
    if (typeof Sfx !== 'undefined') Sfx.build();
    return true;
  },

  /* ---------- متابعة الحالة ---------- */
  tick() {
    if (!this.active) return;
    const goblins = this.scene.placed.filter(b => b.owner === 'goblin' && !b.dead);
    if (!goblins.length) { this.end(true); return; }
    const allies = Combat.units.filter(u => u.side === 'ally' && u.state !== 'die').length;
    const left = Object.keys(this.army).reduce((n, k) => n + (this.army[k] || 0), 0);
    if (!allies && !left) this.end(false);
  },

  end(win) {
    if (!this.active) return;
    const def = this.villageDef(this.village);
    this.active = false;
    this.aiming = null;
    Combat.raid = false;
    if (this.bar) this.bar.hidden = true;
    const bb2 = document.getElementById('buildbar');
    if (bb2) bb2.classList.remove('hidden');

    // نشيل الوحدات وقرية الغيلان
    Combat.units.slice().forEach(u => Combat.removeUnit(u));
    this.scene.placed.slice().forEach(b => Screens.removeBuilding(b));

    // نرجّع قلعة اللاعب
    (this.saved || []).forEach(s => {
      if (!BUILDINGS[s.t]) return;
      const rec = this.scene.addBuilding(s.t, s.c, s.r);
      if (s.l > 1 && typeof Screens !== 'undefined') Screens.setLevel(rec, s.l);
    });
    this.saved = null;
    if (typeof Hero !== 'undefined') { Hero.unit = null; Hero.showHud(false); }

    if (win) {
      const id = def.id;
      if (this.cleared.indexOf(id) < 0) this.cleared.push(id);
      this.unlocked = Math.max(this.unlocked, Math.min(10, id + 1));
      this.save();
      Economy.add(def.reward);
      if (typeof Sfx !== 'undefined') Sfx.victory();
      if (typeof Juice !== 'undefined') { Juice.banner('القرية اتدمّرت!', '#ffd77a'); Juice.shake(260, 0.006); }
      toast('كسبت ' + def.reward + ' دهب');
    } else {
      if (typeof Sfx !== 'undefined') Sfx.defeat();
      if (typeof Juice !== 'undefined') Juice.banner('الهجوم فشل', '#ff9a8a');
      toast('جيشك خلص — جرّب تاني');
    }
    this.render();
    if (typeof Screens !== 'undefined') Screens.save();
  }
};
/* ===========================================================
   screens.js — المرحلة ٤: القائمة، ملخص المعركة، والحفظ
   =========================================================== */
const Save = {
  KEY: 'apex_fortress_save_v1',
  read() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || d.v !== 1) return null;
      return d;
    } catch (e) { return null; }
  },
  write(data) {
    try { localStorage.setItem(this.KEY, JSON.stringify(Object.assign({ v: 1, ts: Date.now() }, data))); return true; }
    catch (e) { return false; }
  },
  clear() { try { localStorage.removeItem(this.KEY); } catch (e) {} }
};

const Screens = {
  init(scene) {
    this.scene = scene;
    this.menu = document.getElementById('menu');
    this.summary = document.getElementById('summary');
    this.started = false;
    this.lost = 0;
    this.bind();
    this.refreshMenu();
    // اللعبة واقفة لحد ما يختار
    if (this.menu) this.menu.hidden = false;
  },

  bind() {
    const byId = id => document.getElementById(id);
    const start = byId('btn-start');
    if (start) start.addEventListener('click', () => { Sfx.resume(); Sfx.click(); Save.clear(); this.begin(false); });
    const cont = byId('btn-continue');
    if (cont) cont.addEventListener('click', () => { Sfx.resume(); Sfx.click(); this.begin(true); });
    const sound = byId('btn-sound');
    if (sound) sound.addEventListener('click', () => {
      Sfx.resume();
      const on = Sfx.toggle();
      sound.textContent = on ? '🔊' : '🔇';
      sound.classList.toggle('off', !on);
    });
    const close = byId('sum-btn');
    if (close) close.addEventListener('click', () => { Sfx.click(); this.closeSummary(); });
  },

  refreshMenu() {
    const save = Save.read();
    const cont = document.getElementById('btn-continue');
    if (cont) {
      cont.hidden = !save;
      if (save) {
        const wave = save.wave || 0;
        const n = (save.buildings || []).length;
        const sub = document.getElementById('continue-sub');
        if (sub) sub.textContent = n + ' مبنى · موجة ' + wave;
      }
    }
    const best = document.getElementById('menu-best');
    if (best) {
      const save = Save.read();
      best.textContent = save ? ('آخر موجة: ' + (save.wave || 0)) : 'قلعة جديدة';
    }
  },

  begin(loadSave) {
    this.started = true;
    if (this.menu) this.menu.hidden = true;
    if (loadSave) this.load();
    else this.save();
    this.refreshMenu();
    Juice.banner('باستيون', '#ffe9b0');
    Sfx.build();
    const hint = document.getElementById('hint');
    if (hint) { hint.style.opacity = '1'; setTimeout(() => { hint.style.opacity = '0'; }, 7000); }
  },

  /* ---------------- الحفظ ---------------- */
  save() {
    const sc = this.scene;
    if (!sc || !this.started) return;
    const buildings = sc.placed.map(b => ({ t: b.type, c: b.c0, r: b.r0, l: b.level }));
    Save.write({
      coins: Math.round(Economy.coins),
      wave: Combat.wave || 0,
      buildings,
      kills: Combat.totalKills || 0
    });
  },

  load() {
    const d = Save.read();
    const sc = this.scene;
    if (!d || !sc) return;
    Economy.coins = d.coins || ECONOMY.startCoins;
    Economy.updateHud();
    Combat.wave = d.wave || 0;
    Combat.totalKills = d.kills || 0;
    // امسح الموجود وابنِ المحفوظ
    sc.placed.slice().forEach(b => this.removeBuilding(b));
    (d.buildings || []).forEach(b => {
      if (!BUILDINGS[b.t]) return;
      const rec = sc.addBuilding(b.t, b.c, b.r);
      if (b.l > 1) this.setLevel(rec, Math.min(b.l, ECONOMY.maxLevel));
    });
    toast('رجعت قلعتك — موجة ' + Combat.wave);
  },

  removeBuilding(b) {
    const def = BUILDINGS[b.type];
    for (let c = b.c0; c < b.c0 + def.cols; c++) {
      for (let r = b.r0; r < b.r0 + def.rows; r++) delete this.scene.occupied[c + ',' + r];
    }
    if (b.spr) b.spr.destroy();
    if (b.shadow) b.shadow.destroy();
    if (b.turret) b.turret.destroy();
    if (b.hpBar) b.hpBar.destroy();
    if (b.bar) b.bar.destroy();
    if (b.bubble) b.bubble.destroy();
    const i = this.scene.placed.indexOf(b);
    if (i >= 0) this.scene.placed.splice(i, 1);
  },

  setLevel(rec, level) {
    rec.level = level;
    rec.power = UPGRADE[rec.type].power(level);
    rec.spr.setTexture(rec.type + '_' + Math.min(level, ECONOMY.maxLevel));
    const s = 1 + (level - 1) * 0.07;
    rec.spr.setScale(s);
    if (rec.shadow) rec.shadow.setScale(BUILDINGS[rec.type].cols * 0.62 * s, BUILDINGS[rec.type].cols * 0.5 * s);
    rec.maxHp = Math.round((COMBAT.hp[rec.type] || 300) * (1 + 0.35 * (level - 1)));
    rec.hp = rec.maxHp;
  },

  /* ---------------- ملخص المعركة ---------------- */
  battleEnd(kind) {
    const win = kind === 'victory';
    const stats = {
      wave: Combat.wave || 1,
      kills: Combat.kills || 0,
      lost: this.lost || 0,
      wave2: Combat.wave || 1
    };
    let stars = 0;
    if (win) stars = stats.lost === 0 ? 3 : stats.lost <= 2 ? 2 : 1;
    else stars = stats.kills >= 3 ? 1 : 0;
    const loot = win ? (stats.kills * 10 + stats.wave * 30) : (stats.kills * 5);
    Economy.add(loot);

    if (this.summary) {
      this.summary.hidden = false;
      this.summary.className = 'summary ' + (win ? 'win' : 'lose');
      document.getElementById('sum-title').textContent = win ? 'انتصار!' : 'هزيمة';
      document.getElementById('sum-sub').textContent = win
        ? 'صدّيت الموجة ' + stats.wave + ' وحافظت على قلعتك'
        : 'الموجة ' + stats.wave + ' كسرت دفاعاتك';
      document.getElementById('sum-stars').innerHTML = [0, 1, 2].map(i =>
        '<span class="star ' + (i < stars ? 'on' : '') + '">★</span>').join('');
      document.getElementById('sum-kills').textContent = stats.kills;
      document.getElementById('sum-lost').textContent = stats.lost;
      document.getElementById('sum-loot').textContent = loot.toLocaleString('en-US');
      document.getElementById('sum-wave').textContent = stats.wave;
    }
    if (win) Sfx.victory(); else Sfx.defeat();
    Juice.hitStop(120, 0.05);
    // نجوم بتطلع واحدة ورا التانية
    const starEls = this.summary ? this.summary.querySelectorAll('.star.on') : [];
    starEls.forEach((el, i) => {
      el.style.animationDelay = (0.25 + i * 0.22) + 's';
      setTimeout(() => Sfx.star(), 250 + i * 220);
    });
    this.lost = 0;
    this.pendingKind = kind;
    this.save();
  },

  closeSummary() {
    if (this.summary) this.summary.hidden = true;
    if (this.pendingKind === 'defeat') {
      // رجّع البيت الرئيسي لو اتهدم عشان اللاعب يكمّل
      const hasHall = this.scene.placed.some(b => b.type === 'townhall' && !b.dead);
      if (!hasHall) {
        const spot = this.freeSpot(3, 3);
        if (spot) { this.scene.addBuilding('townhall', spot.c, spot.r); toast('اتبنى بيت رئيسي جديد'); }
      }
      this.scene.placed.forEach(b => { if (!b.dead) { b.hp = b.maxHp; if (b.hpBar) { b.hpBar.destroy(); b.hpBar = null; } b.spr.clearTint(); if (b.burning) { b.burning = false; if (b.smokeEv) b.smokeEv.destroy(); if (b.sparkEv) b.sparkEv.remove(); if (b.crackGfx) b.crackGfx.destroy(); b.smokeEv = null; b.sparkEv = null; b.crackGfx = null; } } });
      this.save();
    }
    this.pendingKind = null;
  },

  freeSpot(cols, rows) {
    for (let c = 0; c <= MAP.cols - cols; c++) {
      for (let r = 0; r <= MAP.rows - rows; r++) {
        let ok = true;
        for (let cc = c; cc < c + cols && ok; cc++) {
          for (let rr = r; rr < r + rows && ok; rr++) if (this.scene.occupied[cc + ',' + rr]) ok = false;
        }
        if (ok) return { c, r };
      }
    }
    return null;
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

/* ---------- تشغيل اللعبة بالعرض على الموبايل ---------- */
function lockLandscape() {
  try {
    if (screen.orientation && screen.orientation.lock) {
      const r = screen.orientation.lock('landscape');
      if (r && r.catch) r.catch(() => {});
    }
  } catch (e) {}
}
function goLandscape() {
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  if (req && !document.fullscreenElement && !document.webkitFullscreenElement) {
    try {
      const p = req.call(el, { navigationUI: 'hide' });
      if (p && p.then) p.then(lockLandscape).catch(() => { lockLandscape(); });
      else lockLandscape();
    } catch (e) { lockLandscape(); }
  } else {
    lockLandscape();
  }
}
window.goLandscape = goLandscape;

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

  // أول لمسة بتحاول تشغّل الوضع بالعرض
  const rotBtn = document.getElementById('rotate-go');
  if (rotBtn) rotBtn.addEventListener('click', (e) => { e.preventDefault(); goLandscape(); });
  let triedLandscape = false;
  const firstTouch = () => {
    if (typeof Sfx !== 'undefined') Sfx.resume();
    if (triedLandscape) return;
    triedLandscape = true;
    goLandscape();
  };
  document.addEventListener('pointerdown', firstTouch, { once: true });

  // منع تكبير الصفحة بالدبل تاتش على الموبايل
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());
});

/* المرحلة ٦: بناء الواجهة كاملة + الأنماط */
(function () {
  var CSS = `:root{
  --amber:#f5b53d;
  --amber-deep:#c9821b;
  --ink:#0d1b12;
  --panel:rgba(12,26,18,.82);
  --panel-line:rgba(245,181,61,.28);
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;height:100%;overflow:hidden;background:#0b1a12;color:#f3f7ef;
  font-family:system-ui,-apple-system,"Segoe UI",Tahoma,"Noto Naskh Arabic",sans-serif;}
#game{position:fixed;inset:0}
#game canvas{display:block;touch-action:none}

#hud{position:fixed;top:0;right:0;left:0;display:flex;align-items:center;justify-content:space-between;
  padding:calc(10px + env(safe-area-inset-top)) 14px 10px;pointer-events:none;z-index:5;
  background:linear-gradient(to bottom,rgba(6,16,10,.72),rgba(6,16,10,0));}
.brand{display:flex;align-items:center;gap:10px}
.logo{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-weight:800;font-size:20px;
  color:#20160a;background:linear-gradient(160deg,#ffd479,#e09a26);
  box-shadow:0 4px 14px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.65)}
.brand-text h1{margin:0;font-size:16px;letter-spacing:.2px;font-weight:800;text-shadow:0 2px 6px rgba(0,0,0,.6)}
.brand-text span{display:block;font-size:11px;color:#a9c3a8;margin-top:2px}
.chip{font-size:11px;padding:6px 12px;border-radius:999px;background:var(--panel);
  border:1px solid var(--panel-line);color:#ffd88a;backdrop-filter:blur(6px)}

.hint{position:fixed;top:calc(64px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);
  font-size:11.5px;color:#cfe3cb;background:rgba(8,20,13,.62);border:1px solid rgba(255,255,255,.08);
  padding:6px 12px;border-radius:999px;z-index:5;pointer-events:none;transition:opacity .5s;white-space:nowrap}

#buildbar{position:fixed;right:0;left:0;bottom:0;z-index:6;
  padding:10px 10px calc(10px + env(safe-area-inset-bottom));
  background:linear-gradient(to top,rgba(7,18,12,.95),rgba(7,18,12,.72) 60%,rgba(7,18,12,0));
  display:flex;flex-direction:column;gap:8px;align-items:center}
.bar-title{font-size:11px;color:#9fbaa0;letter-spacing:.6px}
.cards{display:flex;gap:8px;width:100%;max-width:560px;justify-content:center}
.card{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;
  padding:8px 4px 7px;border-radius:14px;cursor:pointer;
  background:linear-gradient(180deg,rgba(38,62,42,.95),rgba(22,38,27,.95));
  border:1px solid rgba(255,255,255,.1);
  box-shadow:0 6px 16px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.12);
  color:#e9f2e4;transition:transform .12s,border-color .2s,box-shadow .2s;font-family:inherit}
.card:active{transform:translateY(1px) scale(.985)}
.card.active{border-color:var(--amber);box-shadow:0 0 0 1px var(--amber),0 8px 22px rgba(245,181,61,.3),inset 0 1px 0 rgba(255,255,255,.2)}
.thumb{width:46px;height:46px;display:grid;place-items:center}
.thumb img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 4px 6px rgba(0,0,0,.55))}
.card-name{font-size:11.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.card-sub{font-size:10px;color:#9db69c}
.cancel{align-self:center;margin-top:2px;font-family:inherit;font-size:12px;padding:7px 20px;border-radius:999px;
  background:rgba(120,30,30,.85);border:1px solid rgba(255,120,120,.4);color:#ffdede;cursor:pointer}

.toast{position:fixed;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translate(-50%,10px);
  background:rgba(10,22,14,.94);border:1px solid var(--panel-line);color:#ffe3a8;font-size:12.5px;
  padding:9px 16px;border-radius:12px;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;z-index:7}
.toast.show{opacity:1;transform:translate(-50%,0)}

#loader{position:fixed;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;z-index:20;
  background:radial-gradient(circle at 50% 40%,#1d3f27,#0a1710 70%);transition:opacity .6s;font-size:13px;color:#bcd3b8}
#loader.hide{opacity:0;pointer-events:none}
.spinner{width:44px;height:44px;border-radius:50%;border:3px solid rgba(245,181,61,.25);border-top-color:var(--amber);
  animation:spin .9s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
@media (max-width:380px){.card-name{font-size:10.5px}.thumb{width:40px;height:40px}}

/* ================= المرحلة ٢: الخزنة ولوحة المبنى ================= */
.hud-right{display:flex;align-items:center;gap:8px}
.chest{display:flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;
  background:linear-gradient(180deg,rgba(58,42,14,.95),rgba(34,24,8,.95));
  border:1px solid rgba(245,181,61,.55);box-shadow:0 4px 14px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,220,150,.25);
  color:#ffe6a8;font-size:13px;font-weight:800;transition:transform .18s}
.chest.pop{transform:scale(1.12)}
.coin-ico{width:15px;height:15px;border-radius:50%;display:inline-block;
  background:radial-gradient(circle at 35% 30%,#fff3b8,#f5c542 45%,#b47a12);
  box-shadow:inset 0 0 0 1.5px rgba(120,80,10,.55),0 0 6px rgba(255,200,80,.55)}

#buildbar.hidden{display:none}

.panel{position:fixed;right:10px;left:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:7;
  max-width:520px;margin:0 auto;padding:12px 14px 14px;border-radius:18px;
  background:linear-gradient(180deg,rgba(30,48,34,.97),rgba(16,30,20,.97));
  border:1px solid rgba(245,181,61,.35);box-shadow:0 10px 30px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.1)}
.p-close{position:absolute;top:8px;left:10px;width:28px;height:28px;border-radius:50%;border:1px solid rgba(255,255,255,.18);
  background:rgba(0,0,0,.25);color:#ffd9d9;font-size:17px;line-height:1;cursor:pointer;font-family:inherit}
.p-head{display:flex;align-items:center;gap:8px;justify-content:center}
#p-name{font-size:15px;font-weight:800;color:#fff4d8}
.p-badge{font-size:11px;padding:3px 9px;border-radius:999px;background:rgba(245,181,61,.18);
  border:1px solid rgba(245,181,61,.45);color:#ffd88a}
.p-stats{text-align:center;font-size:11.5px;color:#a9c3a8;margin-top:4px}
.p-upgrade{margin-top:10px;width:100%;display:flex;align-items:center;justify-content:center;gap:10px;
  padding:11px;border-radius:12px;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;
  color:#241604;background:linear-gradient(180deg,#ffd479,#e09a26);border:none;
  box-shadow:0 6px 16px rgba(224,154,38,.35),inset 0 1px 0 rgba(255,255,255,.6)}
.p-upgrade:disabled{filter:grayscale(.65) brightness(.75);cursor:not-allowed;box-shadow:none}
.p-upgrade .cost{display:flex;align-items:center;gap:5px;font-size:13px}
.p-upgrade .cost .coin-ico{width:13px;height:13px}
.p-progress{margin-top:8px;text-align:center;font-size:11.5px;color:#ffd88a}
@media (max-width:420px){.chest{font-size:12px;padding:5px 10px}.chip{display:none}}


/* ================= المرحلة ٣: القتال ================= */
.attack{display:flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;cursor:pointer;
  font-family:inherit;font-size:13px;font-weight:800;color:#fff0ee;pointer-events:auto;
  background:linear-gradient(180deg,#d8503f,#8e2318);border:1px solid rgba(255,150,130,.55);
  box-shadow:0 4px 14px rgba(140,30,20,.45),inset 0 1px 0 rgba(255,200,190,.35);transition:transform .15s,filter .2s}
.attack:active{transform:scale(.96)}
.attack.busy{filter:grayscale(.5) brightness(.8);cursor:default}
.atk-ico{font-size:14px;line-height:1}

.wave{position:fixed;top:calc(64px + env(safe-area-inset-top));right:14px;z-index:6;
  display:flex;flex-direction:column;align-items:flex-end;gap:2px;
  padding:8px 14px;border-radius:14px;pointer-events:none;
  background:linear-gradient(180deg,rgba(70,20,16,.94),rgba(36,12,10,.94));
  border:1px solid rgba(255,140,110,.45);box-shadow:0 6px 18px rgba(0,0,0,.45)}
.wave .w-title{font-size:12.5px;font-weight:800;color:#ffd9c8}
.wave .w-sub{font-size:11px;color:#ffb59f}
.wave.cleared{background:linear-gradient(180deg,rgba(18,52,26,.94),rgba(10,28,16,.94));
  border-color:rgba(140,240,150,.45)}
.wave.cleared .w-title{color:#c8ffcf}
.wave.cleared .w-sub{color:#9fe3a8}

.cards{overflow-x:auto;scrollbar-width:none;justify-content:center;max-width:660px}
.cards::-webkit-scrollbar{display:none}
.card{flex:1 1 0;min-width:64px;max-width:96px}
@media (max-width:560px){.cards{justify-content:flex-start}.card{flex:0 0 auto;width:70px}
  .attack{padding:6px 10px;font-size:12px}.wave{padding:6px 10px}}
[hidden]{display:none!important}

/* ================= الوضع بالعرض ================= */
#rotate{display:none;position:fixed;inset:0;z-index:30;background:radial-gradient(circle at 50% 40%,#1d3f27,#08150e 72%);
  color:#e9f2e4;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px}
#rotate .rot-ico{font-size:52px;animation:tilt 2.4s ease-in-out infinite}
#rotate p{margin:0;font-size:14px;color:#cfe3cb}
#rotate button{font-family:inherit;font-size:14px;font-weight:800;padding:11px 26px;border-radius:999px;border:none;cursor:pointer;
  color:#241604;background:linear-gradient(180deg,#ffd479,#e09a26);box-shadow:0 8px 20px rgba(224,154,38,.35)}
@keyframes tilt{0%,45%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}
@media (orientation:portrait) and (max-width:900px){#rotate{display:flex}}


/* ================= المرحلة ٤: القائمة والملخص ================= */
.menu{position:fixed;inset:0;z-index:40;display:grid;place-items:center;overflow:hidden;
  background:radial-gradient(circle at 50% 22%,rgba(32,74,44,.82) 0%,rgba(10,26,17,.93) 52%,rgba(4,10,7,.97) 100%);
  backdrop-filter:blur(5px) saturate(1.15)}
.menu-bg{position:absolute;inset:-20%;opacity:.5;
  background:
    repeating-linear-gradient(45deg,rgba(255,220,140,.045) 0 2px,transparent 2px 26px),
    repeating-linear-gradient(-45deg,rgba(120,220,150,.05) 0 2px,transparent 2px 26px);
  animation:drift 26s linear infinite}
@keyframes drift{from{transform:translate3d(0,0,0)}to{transform:translate3d(-120px,-120px,0)}}
.menu-inner{position:relative;text-align:center;padding:30px 24px 24px;max-width:430px;width:100%;
  border-radius:26px;background:linear-gradient(180deg,rgba(18,38,26,.72),rgba(8,20,13,.78));
  border:1px solid rgba(245,181,61,.22);box-shadow:0 24px 70px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.07)}
.menu-crest{width:78px;height:78px;margin:0 auto 14px;border-radius:22px;display:grid;place-items:center;
  font-size:40px;font-weight:900;color:#231604;
  background:linear-gradient(160deg,#ffe6a0,#e09a26 70%,#a86a10);
  box-shadow:0 14px 34px rgba(0,0,0,.55),inset 0 2px 0 rgba(255,255,255,.7),0 0 0 4px rgba(255,214,120,.14);
  animation:crest 3.4s ease-in-out infinite}
@keyframes crest{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-6px) rotate(2deg)}}
.menu-title{margin:0;font-size:46px;font-weight:900;letter-spacing:.5px;
  background:linear-gradient(180deg,#fff6d8,#f3c14a 60%,#c98b1e);
  -webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 4px 12px rgba(0,0,0,.6))}
.menu-sub{margin:10px 0 24px;font-size:12.5px;color:#a9c3a8;letter-spacing:.3px}
.menu-buttons{display:flex;flex-direction:column;gap:10px;align-items:stretch}
.menu-btn{font-family:inherit;cursor:pointer;border:none;border-radius:14px;padding:14px 18px;
  font-size:16px;font-weight:800;display:flex;flex-direction:column;align-items:center;gap:2px;
  transition:transform .12s,filter .2s}
.menu-btn:active{transform:scale(.97)}
.menu-btn.primary{color:#241604;background:linear-gradient(180deg,#ffd479,#e09a26);
  box-shadow:0 10px 26px rgba(224,154,38,.38),inset 0 1px 0 rgba(255,255,255,.65)}
.menu-btn.ghost{color:#ffe6b0;background:rgba(24,44,30,.85);border:1px solid rgba(245,181,61,.4);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.08)}
.menu-btn.ghost small{font-size:11px;font-weight:600;color:#9fba9f}
.menu-foot{display:flex;justify-content:space-between;margin-top:22px;font-size:10.5px;color:#7f9a80}
.sound{position:absolute;top:16px;left:16px;width:42px;height:42px;border-radius:50%;cursor:pointer;
  font-size:18px;background:rgba(20,40,26,.9);border:1px solid rgba(245,181,61,.35);color:#ffe6b0}
.sound.off{opacity:.55}

.summary{position:fixed;inset:0;z-index:42;display:grid;place-items:center;padding:18px;
  background:rgba(4,10,7,.72);backdrop-filter:blur(5px);animation:fadeIn .25s ease}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
.sum-card{width:100%;max-width:360px;padding:22px 20px 18px;border-radius:22px;text-align:center;
  background:linear-gradient(180deg,rgba(32,52,36,.98),rgba(12,24,16,.98));
  border:1px solid rgba(245,181,61,.35);box-shadow:0 22px 60px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.1);
  animation:pop .32s cubic-bezier(.2,1.4,.4,1)}
@keyframes pop{from{transform:scale(.86);opacity:0}to{transform:scale(1);opacity:1}}
.sum-title{font-size:30px;font-weight:900;color:#ffe9b0;text-shadow:0 3px 14px rgba(0,0,0,.6)}
.summary.win .sum-title{color:#b6ffc4}
.summary.lose .sum-title{color:#ff9d8a}
.sum-sub{font-size:12px;color:#a9c3a8;margin-top:4px}
.sum-stars{margin:14px 0 6px;display:flex;justify-content:center;gap:10px}
.sum-stars .star{font-size:38px;color:#2c3b2f;text-shadow:0 2px 8px rgba(0,0,0,.5)}
.sum-stars .star.on{color:#ffd257;animation:starIn .5s cubic-bezier(.2,1.6,.4,1) both;
  filter:drop-shadow(0 0 12px rgba(255,200,70,.65))}
@keyframes starIn{from{transform:scale(0) rotate(-45deg);opacity:0}to{transform:scale(1) rotate(0);opacity:1}}
.sum-rows{margin:12px 0 16px;display:flex;flex-direction:column;gap:7px}
.sum-row{display:flex;justify-content:space-between;font-size:12.5px;color:#cfe3cb;
  padding:7px 12px;border-radius:10px;background:rgba(255,255,255,.04)}
.sum-row b{color:#ffe6a8}
.summary.lose .sum-row b{color:#ffb8a8}

/* ================= المرحلة ٥: التعويذات والبطل ================= */
#spellbar{position:fixed;left:12px;bottom:calc(118px + env(safe-area-inset-bottom));z-index:6;
  display:flex;flex-direction:column;align-items:center;gap:7px}
.spell-title{font-size:10px;color:#9fbaa0;letter-spacing:.5px}
.spell{position:relative;width:64px;height:64px;border-radius:17px;display:grid;place-items:center;
  gap:1px;padding:6px 2px 4px;cursor:pointer;font-family:inherit;color:#eef7ea;
  background:linear-gradient(180deg,rgba(40,64,44,.96),rgba(18,32,22,.97));
  border:1px solid rgba(255,255,255,.12);
  box-shadow:0 6px 16px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.12);
  transition:transform .12s,border-color .2s,box-shadow .2s,opacity .2s}
.spell:active{transform:translateY(1px) scale(.985)}
.spell .sp-ico{font-size:21px;line-height:1;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}
.spell .sp-name{font-size:10.5px;font-weight:700}
.spell .sp-cd{position:absolute;bottom:3px;font-size:9px;color:#ffd88a;font-weight:700}
.spell.aiming{border-color:var(--amber);box-shadow:0 0 0 2px rgba(245,181,61,.55),0 8px 22px rgba(245,181,61,.3)}
.spell.off{opacity:.48}
.spell::after{content:'';position:absolute;inset:0;border-radius:17px;pointer-events:none;
  background:conic-gradient(rgba(3,10,6,.66) calc(var(--cool,0) * 360deg), rgba(0,0,0,0) 0)}
.spell.aiming::after{background:none}

#hero-hud{position:fixed;top:calc(58px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);
  z-index:6;display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:16px;
  background:linear-gradient(180deg,rgba(32,50,36,.96),rgba(14,26,18,.96));
  border:1px solid rgba(245,181,61,.42);box-shadow:0 8px 24px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.1);
  width:min(400px,calc(100vw - 150px))}
#hero-hud[hidden]{display:none}
.hero-face{font-size:19px;line-height:1}
.hero-main{flex:1;min-width:0}
.hero-name{font-size:10.5px;color:#ffd88a;display:flex;justify-content:space-between;gap:8px;font-weight:700}
.hero-name span:last-child{color:#cfe3cb;font-weight:600}
.hero-bar{margin-top:4px;height:10px;border-radius:99px;background:rgba(0,0,0,.6);overflow:hidden;
  border:1px solid rgba(255,255,255,.14)}
.hero-fill{height:100%;width:100%;background:linear-gradient(180deg,#7ef08f,#2fa94a);transition:width .12s linear}
.hero-ability{display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 10px;border-radius:12px;
  cursor:pointer;font-family:inherit;color:#20160a;border:1px solid rgba(255,220,150,.7);
  background:linear-gradient(180deg,#ffd479,#e09a26);
  box-shadow:0 4px 12px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.5);transition:transform .12s,opacity .2s}
.hero-ability:active{transform:translateY(1px) scale(.98)}
.hero-ability .ha-ico{font-size:15px;line-height:1}
.hero-ability span:last-child{font-size:10.5px;font-weight:800}
.hero-ability.off{opacity:.55;filter:saturate(.5)}
.hero-ability[hidden]{display:none}
@media (max-width:520px){
  .spell{width:56px;height:56px}
  .spell .sp-ico{font-size:18px}
  .spell .sp-name{font-size:9.5px}
  #spellbar{bottom:calc(104px + env(safe-area-inset-bottom))}
}

/* أيقونات المرحلة ٥ (SVG بدل الإيموجي) */
.spell .sp-ico svg{width:23px;height:23px;display:block}
.hero-face svg{width:20px;height:20px;display:block}
.hero-ability .ha-ico svg{width:15px;height:15px;display:block}
.hero-bar{direction:ltr}
.hero-name #hero-hp-text{direction:ltr;unicode-bidi:isolate}

/* ================= المرحلة ٦: الحملة والتحدي ================= */
.hud-mid{display:flex;gap:8px;pointer-events:auto}
.hud-btn{font-family:inherit;font-size:11.5px;font-weight:700;padding:7px 12px;border-radius:999px;cursor:pointer;
  color:#ffe6a8;background:linear-gradient(180deg,rgba(58,42,14,.95),rgba(30,22,8,.95));
  border:1px solid rgba(245,181,61,.5);box-shadow:0 4px 12px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,220,150,.2)}
.hud-btn.on{color:#20160a;background:linear-gradient(180deg,#ffd479,#e09a26);border-color:#ffe9b0}
.survival-hud{position:fixed;top:calc(128px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);
  z-index:6;display:flex;gap:8px;align-items:center;padding:6px 14px;border-radius:999px;
  background:rgba(10,22,14,.86);border:1px solid rgba(245,181,61,.4);color:#ffe3a8;font-size:12px;font-weight:700}
.survival-hud[hidden]{display:none}
.sv-dot{opacity:.5}

.campaign{position:fixed;inset:0;z-index:12;display:flex;flex-direction:column;gap:10px;
  padding:calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom));
  background:radial-gradient(circle at 50% 20%,#1d3f27,#08150d 75%);overflow:auto}
.campaign[hidden]{display:none}
.camp-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.camp-head h2{margin:0;font-size:19px;color:#ffe9b0}
.camp-close{width:34px;height:34px;border-radius:12px;font-size:20px;line-height:1;cursor:pointer;
  color:#ffdede;background:rgba(120,30,30,.7);border:1px solid rgba(255,120,120,.4);font-family:inherit}
.camp-sub{margin:0;font-size:12px;color:#a9c3a8}
.camp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;max-width:820px;margin:0 auto;width:100%}
.camp-card{position:relative;display:flex;flex-direction:column;gap:4px;align-items:center;padding:14px 10px 12px;
  border-radius:16px;cursor:pointer;font-family:inherit;color:#eef7ea;
  background:linear-gradient(180deg,rgba(38,62,42,.96),rgba(18,32,22,.97));
  border:1px solid rgba(255,255,255,.12);box-shadow:0 8px 20px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.1)}
.camp-card.done{border-color:rgba(122,240,143,.55);background:linear-gradient(180deg,rgba(26,58,34,.96),rgba(14,32,20,.97))}
.camp-card.locked{opacity:.45;cursor:not-allowed}
.cc-num{position:absolute;top:8px;right:10px;font-size:11px;color:#9db69c}
.cc-name{font-size:13px;font-weight:800;text-align:center}
.cc-stars{color:#ffd77a;font-size:12px;letter-spacing:2px}
.cc-reward{display:flex;align-items:center;gap:5px;font-size:12px;color:#ffe3a8;font-weight:700}
.cc-state{font-size:11px;color:#9db69c}

.raidbar{position:fixed;left:0;right:0;bottom:0;z-index:8;display:flex;flex-direction:column;gap:8px;align-items:center;
  padding:10px 10px calc(10px + env(safe-area-inset-bottom));
  background:linear-gradient(to top,rgba(7,18,12,.96),rgba(7,18,12,.7) 65%,rgba(7,18,12,0))}
.raidbar[hidden]{display:none}
.raid-head{display:flex;align-items:center;gap:12px;font-size:12px;color:#ffd88a;font-weight:700}
.raid-flee{font-family:inherit;font-size:11px;padding:5px 14px;border-radius:999px;cursor:pointer;
  color:#ffdede;background:rgba(120,30,30,.85);border:1px solid rgba(255,120,120,.4)}
.raid-units{display:flex;gap:8px;width:100%;max-width:520px;justify-content:center}
.raid-unit{position:relative;flex:1 1 0;display:flex;flex-direction:column;align-items:center;gap:2px;padding:9px 6px;
  border-radius:14px;cursor:pointer;font-family:inherit;color:#eef7ea;
  background:linear-gradient(180deg,rgba(38,62,42,.95),rgba(20,36,26,.96));border:1px solid rgba(255,255,255,.12)}
.raid-unit.aiming{border-color:var(--amber);box-shadow:0 0 0 2px rgba(245,181,61,.45)}
.raid-unit.empty{opacity:.45}
.ru-name{font-size:11.5px;font-weight:700}
.ru-count{font-size:12px;font-weight:800;color:#ffd77a}
.sv-board{width:100%;max-width:320px;margin:6px auto 0;padding:8px 10px;border-radius:12px;
  background:rgba(8,20,13,.6);border:1px solid rgba(255,255,255,.08)}
.sv-title{font-size:10.5px;color:#9fbaa0;margin-bottom:4px}
.sv-list{display:flex;flex-direction:column;gap:2px}
.sv-row{display:flex;gap:8px;align-items:center;font-size:11.5px;color:#cfe3cb}
.sv-row b{color:#ffd77a}
`;
  var HUD = "\n  <div id=\"game\"></div>\n\n  <header id=\"hud\">\n    <div class=\"brand\">\n      <div class=\"logo\">A</div>\n      <div class=\"brand-text\">\n        <h1>\u0628\u0627\u0633\u062a\u064a\u0648\u0646</h1>\n        <span>\u0627\u0644\u0645\u0631\u062d\u0644\u0629 \u0665 \u00b7 \u0627\u0644\u0633\u062d\u0631 \u0648\u0627\u0644\u0623\u0628\u0637\u0627\u0644</span>\n      </div>\n    </div>\n    <div class=\"hud-mid\">\n      <button id=\"btn-campaign\" class=\"hud-btn\">\u062e\u0631\u064a\u0637\u0629 \u0627\u0644\u062d\u0645\u0644\u0629</button>\n      <button id=\"btn-survival\" class=\"hud-btn\">\u0648\u0636\u0639 \u0627\u0644\u062a\u062d\u062f\u064a</button>\n    </div>\n    <div class=\"hud-right\">\n      <button id=\"attack\" class=\"attack\"><span class=\"atk-ico\">\u2694</span><span>\u0647\u062c\u0648\u0645</span></button>\n      <div class=\"chest\" id=\"chest\"><span class=\"coin-ico\"></span><span id=\"coin-count\">0</span></div>\n      <div class=\"chip\" id=\"chip-mode\">\u0627\u0633\u062a\u0643\u0634\u0627\u0641</div>\n    </div>\n  </header>\n\n  <div id=\"survival-hud\" class=\"survival-hud\" hidden>\n    <span id=\"sv-wave\">\u0627\u0644\u0645\u0648\u062c\u0629 0</span>\n    <span class=\"sv-dot\">\u00b7</span>\n    <span id=\"sv-best\">\u0623\u0641\u0636\u0644 \u0645\u0648\u062c\u0629: 0</span>\n  </div>\n\n  <section id=\"campaign\" class=\"campaign\" hidden>\n    <div class=\"camp-head\">\n      <h2>\u062e\u0631\u064a\u0637\u0629 \u0627\u0644\u062d\u0645\u0644\u0629</h2>\n      <button id=\"camp-close\" class=\"camp-close\" aria-label=\"\u0625\u063a\u0644\u0627\u0642\">\u00d7</button>\n    </div>\n    <p class=\"camp-sub\">\u0661\u0660 \u0642\u0631\u0649 \u063a\u064a\u0644\u0627\u0646 \u2014 \u0643\u0644 \u0642\u0631\u064a\u0629 \u062a\u0635\u0645\u064a\u0645 \u062f\u0641\u0627\u0639\u064a \u0623\u0635\u0639\u0628 \u0648\u062c\u0627\u064a\u0632\u0629 \u0623\u0643\u0628\u0631</p>\n    <div id=\"camp-grid\" class=\"camp-grid\"></div>\n  </section>\n\n  <nav id=\"raidbar\" class=\"raidbar\" hidden>\n    <div class=\"raid-head\">\n      <span id=\"raid-title\">\u0642\u0631\u064a\u0629 \u0627\u0644\u063a\u064a\u0644\u0627\u0646</span>\n      <button id=\"raid-flee\" class=\"raid-flee\">\u0627\u0646\u0633\u062d\u0627\u0628</button>\n    </div>\n    <div class=\"raid-units\">\n      <button class=\"raid-unit\" data-unit=\"knight\"><span class=\"ru-name\">\u0641\u0627\u0631\u0633</span><span class=\"ru-count\">0</span></button>\n      <button class=\"raid-unit\" data-unit=\"giant\"><span class=\"ru-name\">\u0639\u0645\u0644\u0627\u0642</span><span class=\"ru-count\">0</span></button>\n      <button class=\"raid-unit\" data-unit=\"breaker\"><span class=\"ru-name\">\u0645\u0641\u062c\u0651\u0631</span><span class=\"ru-count\">0</span></button>\n      <button class=\"raid-unit\" data-unit=\"hero\"><span class=\"ru-name\">\u0627\u0644\u0628\u0637\u0644</span><span class=\"ru-count\">0</span></button>\n    </div>\n  </nav>\n\n  <div id=\"hint\" class=\"hint\">\u0627\u0633\u062d\u0628 \u0628\u0625\u0635\u0628\u0639\u0643 \u0644\u062a\u062d\u0631\u064a\u0643 \u0627\u0644\u0643\u0627\u0645\u064a\u0631\u0627 \u00b7 \u0642\u0631\u0651\u0628 \u0628\u0625\u0635\u0628\u0639\u064a\u0646 \u0623\u0648 \u0628\u0639\u062c\u0644\u0629 \u0627\u0644\u0645\u0627\u0648\u0633</div>\n\n  <div id=\"hero-hud\" hidden>\n    <div class=\"hero-face\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 8l4.2 3.2L12 5l4.8 6.2L21 8l-2 11H5L3 8z\" fill=\"#ffd77a\"/></svg></div>\n    <div class=\"hero-main\">\n      <div class=\"hero-name\"><span>\u0627\u0644\u0645\u0644\u0643 \u0627\u0644\u0628\u0631\u0628\u0631\u064a</span><span id=\"hero-hp-text\" dir=\"ltr\">1700 / 1700</span></div>\n      <div class=\"hero-bar\"><div id=\"hero-hp-fill\" class=\"hero-fill\"></div></div>\n    </div>\n    <button id=\"hero-ability\" class=\"hero-ability\"><span class=\"ha-ico\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 2l2.3 6.4 6.7.5-5.1 4.3 1.6 6.6L12 16.3 6.5 19.8 8.1 13.2 3 8.9l6.7-.5z\" fill=\"#20160a\"/></svg></span><span id=\"hero-ability-cd\">\u0635\u0631\u062e\u0629</span></button>\n  </div>\n\n  <nav id=\"spellbar\">\n    <div class=\"spell-title\">\u062a\u0639\u0648\u064a\u0630\u0627\u062a</div>\n    <button class=\"spell\" data-spell=\"lightning\">\n      <span class=\"sp-ico sp-lightning\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M13.5 2 4 14h5.5L8.5 22 20 9.5h-6L15 2z\" fill=\"#bfe4ff\" stroke=\"#5aa9ff\" stroke-width=\"0.8\"/></svg></span>\n      <span class=\"sp-name\">\u0635\u0627\u0639\u0642\u0629</span><span class=\"sp-cd\"></span>\n    </button>\n    <button class=\"spell\" data-spell=\"heal\">\n      <span class=\"sp-ico\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z\" fill=\"#9dfd9d\" stroke=\"#2fa94a\" stroke-width=\"0.8\"/></svg></span>\n      <span class=\"sp-name\">\u0634\u0641\u0627\u0621</span><span class=\"sp-cd\"></span>\n    </button>\n    <button class=\"spell\" data-spell=\"rage\">\n      <span class=\"sp-ico\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 2c3.4 4.2 6.5 6.6 6.5 10.4A6.5 6.5 0 0 1 12 19a6.5 6.5 0 0 1-6.5-6.6c0-2 .9-3.6 2.2-5.1.5 1.5 1.4 2.2 2.3 2.2.7-2.3.4-4.9 2-7.5z\" fill=\"#d8b6ff\" stroke=\"#8b5cf6\" stroke-width=\"0.8\"/></svg></span>\n      <span class=\"sp-name\">\u063a\u0636\u0628</span><span class=\"sp-cd\"></span>\n    </button>\n  </nav>\n\n  <nav id=\"buildbar\">\n    <div class=\"bar-title\">\u0627\u0628\u0646\u0650 \u0642\u0627\u0639\u062f\u062a\u0643</div>\n    <div class=\"cards\" id=\"cards\">\n      <button class=\"card\" data-type=\"townhall\">\n        <span class=\"thumb\" data-icon=\"townhall\"></span>\n        <span class=\"card-name\">\u0627\u0644\u0628\u064a\u062a \u0627\u0644\u0631\u0626\u064a\u0633\u064a</span>\n        <span class=\"card-sub\">\u0663\u00d7\u0663</span>\n      </button>\n      <button class=\"card\" data-type=\"mine\">\n        <span class=\"thumb\" data-icon=\"mine\"></span>\n        <span class=\"card-name\">\u0645\u0646\u062c\u0645 \u0627\u0644\u0630\u0647\u0628</span>\n        <span class=\"card-sub\">\u0662\u00d7\u0662</span>\n      </button>\n      <button class=\"card\" data-type=\"wall\">\n        <span class=\"thumb\" data-icon=\"wall\"></span>\n        <span class=\"card-name\">\u0633\u0648\u0631 \u062d\u062c\u0631\u064a</span>\n        <span class=\"card-sub\">\u0661\u00d7\u0661</span>\n      </button>\n      <button class=\"card\" data-type=\"cannon\">\n        <span class=\"thumb\" data-icon=\"cannon\"></span>\n        <span class=\"card-name\">\u0627\u0644\u0645\u062f\u0641\u0639 \u0627\u0644\u062b\u0642\u064a\u0644</span>\n        <span class=\"card-sub\">\u0662\u00d7\u0662</span>\n      </button>\n      <button class=\"card\" data-type=\"archer\">\n        <span class=\"thumb\" data-icon=\"archer\"></span>\n        <span class=\"card-name\">\u0628\u0631\u062c \u0627\u0644\u0631\u0645\u0627\u0629</span>\n        <span class=\"card-sub\">\u0662\u00d7\u0662</span>\n      </button>\n      <button class=\"card\" data-type=\"wizard\">\n        <span class=\"thumb\" data-icon=\"wizard\"></span>\n        <span class=\"card-name\">\u0628\u0631\u062c \u0627\u0644\u0633\u0627\u062d\u0631</span>\n        <span class=\"card-sub\">\u0662\u00d7\u0662</span>\n      </button>\n    </div>\n    <button id=\"cancel\" class=\"cancel\" hidden>\u0625\u0644\u063a\u0627\u0621</button>\n  </nav>\n\n  <section id=\"panel\" class=\"panel\" hidden>\n    <button id=\"p-close\" class=\"p-close\" aria-label=\"\u0625\u063a\u0644\u0627\u0642\">\u00d7</button>\n    <div class=\"p-head\">\n      <span id=\"p-name\">\u0645\u0628\u0646\u0649</span>\n      <span id=\"p-level\" class=\"p-badge\">\u0645\u0633\u062a\u0648\u0649 \u0661</span>\n    </div>\n    <div class=\"p-stats\"><span id=\"p-power\">\u0627\u0644\u0642\u0648\u0629 \u0660</span></div>\n    <button id=\"p-upgrade\" class=\"p-upgrade\">\n      <span>\u062a\u0631\u0642\u064a\u0629</span>\n      <span class=\"cost\"><i class=\"coin-ico\"></i><span id=\"p-cost\">0</span></span>\n    </button>\n    <div id=\"p-progress\" class=\"p-progress\" hidden>\u062c\u0627\u0631\u064a \u0627\u0644\u062a\u0631\u0642\u064a\u0629\u2026</div>\n  </section>\n\n  <div id=\"wave\" class=\"wave\" hidden>\n    <span class=\"w-title\" id=\"wave-title\">\u0627\u0644\u0645\u0648\u062c\u0629 \u0661</span>\n    <span class=\"w-sub\" id=\"wave-sub\">\u0660 \u0623\u0639\u062f\u0627\u0621</span>\n  </div>\n\n  <div id=\"toast\" class=\"toast\"></div>\n  <div id=\"menu\" class=\"menu\">\n    <div class=\"menu-bg\"></div>\n    <button id=\"btn-sound\" class=\"sound\" aria-label=\"\u0627\u0644\u0635\u0648\u062a\">\ud83d\udd0a</button>\n    <div class=\"menu-inner\">\n      <div class=\"menu-crest\">B</div>\n      <h1 class=\"menu-title\">\u0628\u0627\u0633\u062a\u064a\u0648\u0646</h1>\n      <p class=\"menu-sub\">BASTION \u00b7 \u0627\u0628\u0646\u0650 \u0642\u0644\u0639\u062a\u0643 \u0648\u0627\u0635\u062f\u0651 \u0627\u0644\u0645\u0648\u062c\u0627\u062a</p>\n      <div class=\"menu-buttons\">\n        <button id=\"btn-start\" class=\"menu-btn primary\">\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628</button>\n        <button id=\"btn-continue\" class=\"menu-btn ghost\" hidden>\n          <span>\u0627\u0633\u062a\u0643\u0645\u0627\u0644 \u0627\u0644\u0642\u0644\u0639\u0629</span>\n          <small id=\"continue-sub\">\u0660 \u0645\u0628\u0646\u0649</small>\n        </button>\n      </div>\n      <div class=\"sv-board\">\n        <div class=\"sv-title\">\u0644\u0648\u062d\u0629 \u0627\u0644\u0635\u062f\u0627\u0631\u0629 \u2014 \u0623\u0639\u0644\u0649 \u0645\u0648\u062c\u0629 \u0641\u064a \u0648\u0636\u0639 \u0627\u0644\u062a\u062d\u062f\u064a</div>\n        <div id=\"sv-list\" class=\"sv-list\"></div>\n      </div>\n      <div class=\"menu-foot\"><span id=\"menu-best\">\u0642\u0644\u0639\u0629 \u062c\u062f\u064a\u062f\u0629</span><span>\u0627\u0644\u0645\u0631\u062d\u0644\u0629 \u0665 \u00b7 \u0627\u0644\u0633\u062d\u0631 \u0648\u0627\u0644\u0623\u0628\u0637\u0627\u0644</span></div>\n    </div>\n  </div>\n\n  <section id=\"summary\" class=\"summary\" hidden>\n    <div class=\"sum-card\">\n      <div class=\"sum-title\" id=\"sum-title\">\u0627\u0646\u062a\u0635\u0627\u0631!</div>\n      <div class=\"sum-sub\" id=\"sum-sub\">\u0635\u062f\u0651\u064a\u062a \u0627\u0644\u0645\u0648\u062c\u0629</div>\n      <div class=\"sum-stars\" id=\"sum-stars\"></div>\n      <div class=\"sum-rows\">\n        <div class=\"sum-row\"><span>\u0623\u0639\u062f\u0627\u0621 \u0627\u062a\u0642\u062a\u0644\u0648\u0627</span><b id=\"sum-kills\">0</b></div>\n        <div class=\"sum-row\"><span>\u0645\u0628\u0627\u0646\u064a \u0627\u062a\u0647\u062f\u062a</span><b id=\"sum-lost\">0</b></div>\n        <div class=\"sum-row\"><span>\u0645\u0648\u0627\u0631\u062f \u0645\u0646\u0647\u0648\u0628\u0629</span><b id=\"sum-loot\">0</b></div>\n        <div class=\"sum-row\"><span>\u0627\u0644\u0645\u0648\u062c\u0629</span><b id=\"sum-wave\">1</b></div>\n      </div>\n      <button id=\"sum-btn\" class=\"menu-btn primary\">\u062a\u0645\u0627\u0645</button>\n    </div>\n  </section>\n\n  <div id=\"rotate\">\n    <div class=\"rot-ico\">\ud83d\udcf1</div>\n    <p>\u0644\u0641\u0651 \u0627\u0644\u0645\u0648\u0628\u0627\u064a\u0644 \u0628\u0627\u0644\u0639\u0631\u0636 \u0639\u0634\u0627\u0646 \u062a\u0644\u0639\u0628 \u0635\u062d</p>\n    <button id=\"rotate-go\">\u0634\u063a\u0651\u0644 \u0628\u0627\u0644\u0639\u0631\u0636</button>\n  </div>\n\n  <div id=\"loader\"><div class=\"spinner\"></div><p>\u0628\u0646\u062c\u0647\u0651\u0632 \u0627\u0644\u0623\u0631\u0636\u2026</p></div>\n\n";
  if (!document.getElementById('p6-style')) {
    var st = document.createElement('style');
    st.id = 'p6-style'; st.textContent = CSS; document.head.appendChild(st);
  }
  if (!document.getElementById('hud')) {
    var wrap = document.createElement('div');
    wrap.innerHTML = HUD;
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
  }
})();
