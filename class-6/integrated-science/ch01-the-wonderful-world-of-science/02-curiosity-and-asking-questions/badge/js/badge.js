BADGE.create({
  title: "QUESTION FINDER", class: 6, subject: 'Integrated science', chapter: 1, topic: 2, backLines: ["Look Closely,","Ask Boldly"],
  formula: "look · ask · test", particles: 'mixed',
  emblem(ctx, p, H) {
    const c = H.C;
    H.ball = (x, y, r, k) => { const b = k === 'pos' ? p.pos : k === 'neg' ? p.neg : p.line; if (p.color) { const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.3, b); g.addColorStop(1, k === 'pos' ? '#6e0a1e' : k === 'neg' ? '#0b3a7a' : '#a37406'); ctx.fillStyle = g; } else ctx.fillStyle = b; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    H.ring = (x, y, r, col, w) => { ctx.strokeStyle = col || p.line; ctx.lineWidth = w || 8; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };
    ctx.save(); ctx.translate(c, c - 55); ctx.scale(1.65, 1.65); ctx.translate(-c, 78 - c);
    H.ring(c - 20, c - 62, 46, p.line, 11); H.line([[c + 14, c - 28], [c + 62, c + 20]], p.line, 15); H.line([[c - 38, c - 74], [c - 34, c - 88], [c - 20, c - 94], [c - 5, c - 87], [c - 3, c - 73], [c - 19, c - 60], [c - 19, c - 51]], p.line, 8); H.ball(c - 19, c - 36, 6, 'neg'); H.ball(c + 58, c - 84, 9, 'pos'); H.ball(c - 86, c + 2, 9, 'pos');
    ctx.restore();
  }
});
