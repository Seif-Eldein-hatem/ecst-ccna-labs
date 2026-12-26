// Animated background: a live network with packets travelling between nodes
(function () {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.id = 'net'; c.setAttribute('aria-hidden', 'true'); document.body.prepend(c);
  let w, h, nodes, packets = [];
  function size() {
    w = c.width = innerWidth; h = c.height = innerHeight;
    nodes = Array.from({ length: Math.min(70, w / 20 | 0) }, () => ({ x: Math.random() * w, y: Math.random() * h, dx: Math.random() * .3 - .15, dy: Math.random() * .3 - .15 }));
    packets = [];
  }
  const dot = (a, b, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame() {
    x.clearRect(0, 0, w, h);
    nodes.forEach((n, i) => {
      n.x = (n.x + n.dx + w) % w; n.y = (n.y + n.dy + h) % h;
      nodes.slice(i + 1).forEach(m => {
        const d = Math.hypot(n.x - m.x, n.y - m.y);
        if (d > 150) return;
        x.strokeStyle = `rgba(255,90,95,${.25 * (1 - d / 150)})`;
        x.beginPath(); x.moveTo(n.x, n.y); x.lineTo(m.x, m.y); x.stroke();
        if (packets.length < 25 && Math.random() < .001) packets.push({ a: n, b: m, t: 0 });
      });
      dot(n.x, n.y, 2, '#ff6b6f88');
    });
    packets = packets.filter(p => (p.t += .012) < 1);
    packets.forEach(p => {
      const px = p.a.x + (p.b.x - p.a.x) * p.t, py = p.a.y + (p.b.y - p.a.y) * p.t;
      dot(px, py, 7, '#ff3b4533'); dot(px, py, 2.5, '#ffd0a0');
    });
    if (!still) requestAnimationFrame(frame);
  }
  addEventListener('resize', () => { size(); if (still) frame(); });
  size(); frame();
})();
