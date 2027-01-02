BADGE.create({
  title: "WONDER SCOUT", class: 6, subject: 'Integrated science', chapter: 1, topic: 1, backLines: ["Ask, Look,","Ask Again"],
  formula: "look · ask · try", particles: 'mixed',
  emblem(ctx, p, H) {
    const c = H.C;
    H.ball = (x, y, r, k) => { const b = k === 'pos' ? p.pos : k === 'neg' ? p.neg : p.line; if (p.color) { const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.3, b); g.addColorStop(1, k === 'pos' ? '#6e0a1e' : k === 'neg' ? '#0b3a7a' : '#a37406'); ctx.fillStyle = g; } else ctx.fillStyle = b; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    H.ring = (x, y, r, col, w) => { ctx.strokeStyle = col || p.line; ctx.lineWidth = w || 8; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };
    ctx.save(); ctx.translate(c, c - 55); ctx.scale(1.65, 1.65); ctx.translate(-c, 78 - c);
    H.ring(c - 18, c - 62, 46, p.line, 11); H.line([[c + 15, c - 29], [c + 58, c + 12]], p.line, 15); [[-34, -72], [-6, -84], [-14, -48]].forEach(q => H.ball(c + q[0], c + q[1], 7, 'pos')); [[62, -96], [84, -52], [-88, -14]].forEach(q => { H.line([[c + q[0] - 11, c + q[1]], [c + q[0] + 11, c + q[1]]], p.line, 5); H.line([[c + q[0], c + q[1] - 11], [c + q[0], c + q[1] + 11]], p.line, 5); });
    ctx.restore();
  }
});
