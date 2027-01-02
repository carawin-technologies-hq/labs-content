BADGE.create({
  title: "FOREVER FINDER", class: 6, subject: 'Integrated science', chapter: 11, topic: 2, backLines: ["Take No More Than","Grows Back"],
  formula: "let it grow back", particles: 'mixed',
  emblem(ctx, p, H) {
    const c = H.C;
    H.ball = (x, y, r, k) => { const b = k === 'pos' ? p.pos : k === 'neg' ? p.neg : p.line; if (p.color) { const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.3, b); g.addColorStop(1, k === 'pos' ? '#6e0a1e' : k === 'neg' ? '#0b3a7a' : '#a37406'); ctx.fillStyle = g; } else ctx.fillStyle = b; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    H.ring = (x, y, r, col, w) => { ctx.strokeStyle = col || p.line; ctx.lineWidth = w || 8; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); };
    ctx.save(); ctx.translate(c, c - 55); ctx.scale(1.65, 1.65); ctx.translate(-c, 78 - c);
    const g = p.color ? '#6fd07c' : p.line, d = p.color ? '#c58a58' : p.line, a = p.color ? '#7fcbf5' : p.line, el = (x, y, q, e, co) => { ctx.fillStyle = co; ctx.beginPath(); ctx.ellipse(x, y, q, e, 0, 0, Math.PI * 2); ctx.fill(); }, m = c - 42, R = 66, arc = (s, t) => { const L = []; for (let i = 0; i <= 16; i++) { const w = s + (t - s) * i / 16; L.push([c + R * Math.cos(w), m + R * Math.sin(w)]); } H.line(L, a, 11); const w = t, x = c + R * Math.cos(w), y = m + R * Math.sin(w), ux = -Math.sin(w), uy = Math.cos(w), nx = Math.cos(w), ny = Math.sin(w); ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(x + ux * 24, y + uy * 24); ctx.lineTo(x + nx * 17, y + ny * 17); ctx.lineTo(x - nx * 17, y - ny * 17); ctx.closePath(); ctx.fill(); }; arc(-2.7, -.55); arc(.45, 2.6); H.line([[c, m + 36], [c, m]], d, 10); el(c, m - 20, 22, 20, g); el(c - 19, m, 18, 15, g); el(c + 19, m, 18, 15, g);
    ctx.restore();
  }
});
