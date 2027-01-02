BADGE.create({
  title: "GUESS TESTER", class: 6, subject: 'Integrated science', chapter: 1, topic: 3, backLines: ["Ask, Guess","and Test"],
  formula: "guess, test, learn", particles: 'mixed',
  emblem(ctx, p, H) {
    const c = H.C;
    H.ball = (x, y, r, k) => { const b = k === 'pos' ? p.pos : k === 'neg' ? p.neg : p.line; if (p.color) { const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.3, b); g.addColorStop(1, k === 'pos' ? '#6e0a1e' : k === 'neg' ? '#0b3a7a' : '#a37406'); ctx.fillStyle = g; } else ctx.fillStyle = b; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    H.ring = (x, y, r, col, w) => { ctx.strokeStyle = col || p.line; ctx.lineWidth = w || 8; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };
    ctx.save(); ctx.translate(c, c - 55); ctx.scale(1.65, 1.65); ctx.translate(-c, 78 - c);
    const col = p.color ? ['#48a8e0', '#62d08c', '#f2c02c', '#f08a3c', '#e05a6a'] : [p.line, p.line, p.line, p.line, p.line], R = 76, cy = c - 54; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4; ctx.strokeStyle = p.color ? '#f4ead0' : p.line; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(c, cy, R, a + .38, a + .9); ctx.stroke(); } for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4; ctx.fillStyle = col[i]; ctx.beginPath(); ctx.arc(c + R * Math.cos(a), cy + R * Math.sin(a), 21, 0, 7); ctx.fill(); } H.line([[c - 22, cy - 14], [c - 16, cy - 31], [c, cy - 38], [c + 17, cy - 30], [c + 19, cy - 12], [c + 3, cy + 3], [c, cy + 16]], p.color ? '#ffffff' : p.line, 11); ctx.fillStyle = p.color ? '#ffffff' : p.line; ctx.beginPath(); ctx.arc(c, cy + 35, 8, 0, 7); ctx.fill();
    ctx.restore();
  }
});
