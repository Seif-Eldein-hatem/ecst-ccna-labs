// Digital clock, plus a countdown for the open room based on its time limit
(function () {
  const box = document.createElement('div');
  box.className = 'clock';
  box.innerHTML = '<time></time><span></span><button type="button" class="btn g s">Restart timer</button>';
  document.body.appendChild(box);
  const [time, left, btn] = box.children;
  const mem = {};
  function tick() {
    time.textContent = new Date().toLocaleTimeString('en-GB');
    const m = location.hash.match(/^#room-(\d+)$/);
    const r = m && S.me && S.rooms.find(x => x.id == m[1]);
    left.hidden = btn.hidden = !r || cleared(S.me.email, r);
    if (left.hidden) return;
    const key = `ecst_timer_${S.me.email}_${r.id}`;
    let end = mem[key];
    try { end = end || Number(localStorage.getItem(key)); } catch (err) {}
    if (!end) {
      end = Date.now() + r.min * 60000;
      try { localStorage.setItem(key, end); } catch (err) {}
    }
    mem[key] = end;
    const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    left.textContent = s ? `⏳ ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : 'Time’s up';
    left.className = s <= 60 ? 'low' : '';
    btn.onclick = () => {
      delete mem[key];
      try { localStorage.removeItem(key); } catch (err) {}
      tick();
    };
  }
  setInterval(tick, 1000);
  addEventListener('hashchange', tick);
  tick();
})();
