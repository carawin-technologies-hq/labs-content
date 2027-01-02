BADGE.create({
  title: "TREASURE FINDER", class: 6, subject: 'Integrated science', chapter: 11, topic: 1, backLines: ["Use It Well,","Share It"],
  formula: "seven treasures", particles: 'mixed',
  emblem(ctx, p, H) {
    const c = H.C;
    H.ball = (x, y, r, k) => { const b = k === 'pos' ? p.pos : k === 'neg' ? p.neg : p.line; if (p.color) { const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.3, b); g.addColorStop(1, k === 'pos' ? '#6e0a1e' : k === 'neg' ? '#0b3a7a' : '#a37406'); ctx.fillStyle = g; } else ctx.fillStyle = b; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    H.ring = (x, y, r, col, w) => { ctx.strokeStyle = col || p.line; ctx.lineWidth = w || 8; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };
    ctx.save(); ctx.translate(c, c - 55); ctx.scale(1.65, 1.65); ctx.translate(-c, 78 - c);
    const q = p.color, L = p.line, s = q ? '#e8a81c' : L, g = q ? '#58a838' : L, b = q ? '#2f86d0' : L, e = q ? '#8a5a30' : L; ctx.fillStyle = s; ctx.beginPath(); ctx.arc(c - 62, c - 104, 21, 0, 7); ctx.fill(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; H.line([[c - 62 + 28 * Math.cos(a), c - 104 + 28 * Math.sin(a)], [c - 62 + 40 * Math.cos(a), c - 104 + 40 * Math.sin(a)]], s, 6); } ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c + 50, c - 92, 30, 0, 7); ctx.arc(c + 28, c - 68, 22, 0, 7); ctx.arc(c + 74, c - 68, 22, 0, 7); ctx.fill(); H.line([[c + 50, c - 66], [c + 50, c - 22]], e, 10); ctx.fillStyle = e; ctx.beginPath(); ctx.moveTo(c - 112, c - 22); ctx.lineTo(c + 112, c - 22); ctx.lineTo(c + 96, c + 2); ctx.lineTo(c - 96, c + 2); ctx.fill(); for (const k of [0, 1]) H.line([-3, -2, -1, 0, 1, 2, 3].map(i => [c + i * 26, c + 13 + k * 13 + (i % 2 ? 4 : -4)]), b, 6);
    ctx.restore();
  }
});
