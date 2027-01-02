BADGE.create({
  title: "WISDOM KEEPER", class: 6, subject: 'Integrated science', chapter: 11, topic: 4, backLines: ["Use With Care,","Leave Enough"],
  formula: "use with care", particles: 'mixed',
  emblem(ctx, p, H) {
    const c = H.C;
    H.ball = (x, y, r, k) => { const b = k === 'pos' ? p.pos : k === 'neg' ? p.neg : p.line; if (p.color) { const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.3, b); g.addColorStop(1, k === 'pos' ? '#6e0a1e' : k === 'neg' ? '#0b3a7a' : '#a37406'); ctx.fillStyle = g; } else ctx.fillStyle = b; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    H.ring = (x, y, r, col, w) => { ctx.strokeStyle = col || p.line; ctx.lineWidth = w || 8; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };
    ctx.save(); ctx.translate(c, c - 55); ctx.scale(1.65, 1.65); ctx.translate(-c, 78 - c);
    const a = p.color ? '#7fcbf5' : p.line, o = p.color ? '#e08a50' : p.line, g = p.color ? '#6fd07c' : p.line, drop = (x, y, k) => { ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(x, y - 20 * k); ctx.quadraticCurveTo(x + 15 * k, y, x + 11 * k, y + 9 * k); ctx.arc(x, y + 7 * k, 11 * k, .2, Math.PI - .2); ctx.quadraticCurveTo(x - 15 * k, y, x, y - 20 * k); ctx.fill(); }; H.line([[c - 84, c - 66], [c, c - 118], [c + 84, c - 66]], o, 13); drop(c - 34, c - 58, .8); drop(c, c - 64, 1.1); drop(c + 34, c - 58, .8); ctx.fillStyle = a; ctx.fillRect(c - 46, c - 8, 92, 28); H.line([[c - 52, c - 30], [c - 48, c + 22], [c + 48, c + 22], [c + 52, c - 30]], g, 10);
    ctx.restore();
  }
});
