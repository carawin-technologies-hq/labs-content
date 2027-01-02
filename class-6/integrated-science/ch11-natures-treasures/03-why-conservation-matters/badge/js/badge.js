BADGE.create({
  title: "DROP SAVER", class: 6, subject: 'Integrated science', chapter: 11, topic: 3, backLines: ["Save Soil,","Save Water"],
  formula: "measure + mend", particles: 'mixed',
  emblem(ctx, p, H) {
    const c = H.C;
    H.ball = (x, y, r, k) => { const b = k === 'pos' ? p.pos : k === 'neg' ? p.neg : p.line; if (p.color) { const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.3, b); g.addColorStop(1, k === 'pos' ? '#6e0a1e' : k === 'neg' ? '#0b3a7a' : '#a37406'); ctx.fillStyle = g; } else ctx.fillStyle = b; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    H.ring = (x, y, r, col, w) => { ctx.strokeStyle = col || p.line; ctx.lineWidth = w || 8; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };
    ctx.save(); ctx.translate(c, c - 55); ctx.scale(1.65, 1.65); ctx.translate(-c, 78 - c);
    const w = p.color ? '#2f8fe0' : p.line, g = p.color ? '#3f9a4a' : p.line, b = p.color ? '#8a5430' : p.line; ctx.fillStyle = w; ctx.beginPath(); ctx.moveTo(c, c - 122); ctx.bezierCurveTo(c + 10, c - 96, c + 34, c - 78, c + 34, c - 54); ctx.bezierCurveTo(c + 34, c - 32, c + 18, c - 20, c, c - 20); ctx.bezierCurveTo(c - 18, c - 20, c - 34, c - 32, c - 34, c - 54); ctx.bezierCurveTo(c - 34, c - 78, c - 10, c - 96, c, c - 122); ctx.fill(); H.line([[c - 84, c - 6], [c + 84, c + 22]], b, 12); for (const [x, y] of [[-66, -6], [62, 14]]) { H.line([[c + x, c + y], [c + x - 14, c + y - 34]], g, 7); H.line([[c + x, c + y], [c + x, c + y - 42]], g, 7); H.line([[c + x, c + y], [c + x + 14, c + y - 34]], g, 7); }
    ctx.restore();
  }
});
