// Study Space (40 chapters), CLI question type, and the new room order
(function () {
  const page = b => `<main id="main-content" tabindex="-1">${b}</main>`;
  window.study = n => {
    const c = STUDY[n - 1];
    if (!c) return page(`<h1 class="hero">Learn the<br><em>network.</em></h1><div class="grid">${STUDY.map(x =>
      `<a class="card study-card" href="#study-${x.n}"><div class="mono">Chapter ${x.n} · ${x.pages} pages</div><h3>${e(x.title)}</h3><p class="text-mut">${e(x.intro)}</p></a>`).join('')}</div>`);
    const file = `assets/chapters/${c.n}.pdf`;
    return page(`<a class="back-link mono" href="#study">← All chapters</a><h1>${c.n}. ${e(c.title)}</h1><p>${e(c.intro)}</p>
      <p class="study-links"><a class="btn" href="#room-${100 + c.n}">Practice this chapter</a><a class="btn g" href="${file}" target="_blank">Open full screen</a></p>
      <iframe class="book" src="${file}" title="${e(c.title)}"></iframe>`);
  };
  QuestionTypes.register('cli', {
    render: (q, ctx) => ctx.solved ? '<div class="q-correct">✓ Correct</div>' :
      `<div class="term-container"><div class="term-body term-input-row"><span class="term-prompt-label">Device#</span><input class="term-input" id="a${ctx.qIndex}" aria-label="Command" autocomplete="off" spellcheck="false" onkeydown="if(event.key=='Enter')ans(${ctx.roomIndex},${ctx.qIndex})"></div></div><button class="btn btn-submit" onclick="ans(${ctx.roomIndex},${ctx.qIndex})">Run</button>`,
    check: (q, a) => QuestionTypes.get('text').check(q, a)
  });
  // Drop the old built-in rooms and follow the Easy → Expert order; admin-made rooms stay
  const order = SEED.map(r => r.id);
  const rank = r => { const i = order.indexOf(r.id); return i < 0 ? order.length : i; };
  S.rooms = S.rooms.filter(r => !(r.id <= 30 || r.id === 90)).sort((a, b) => rank(a) - rank(b));
  Store.save();
})();
