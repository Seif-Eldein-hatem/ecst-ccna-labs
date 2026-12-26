// Application router, header navigation, toast notifications, and UI initializer

const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

const $ = id => document.getElementById(id);

function toast(t) {
  const d = document.createElement('div');
  d.className = 'toast';
  d.setAttribute('role', 'status');
  d.textContent = t;
  ($('toast-container') || document.body).appendChild(d);
  setTimeout(() => d.remove(), 1800);
}

function header(h) {
  const a = S.me && S.me.role === 'admin';
  return `<header><img src="${LOGO}" alt="ECST"><span class="mono">CCNA Challenge Labs</span><nav>
<a href="#study" class="${h.startsWith('study') ? 'on' : ''}">Study Space</a><a href="#path" class="${h === 'path' || h.startsWith('room') ? 'on' : ''}">Rooms</a><a href="#board" class="${h === 'board' ? 'on' : ''}">Leaderboard</a>${!a ? `<a href="#exam" class="${h === 'exam' ? 'on' : ''}">Exam</a>` : ''}${a ? `<a href="#admin" class="${h === 'admin' ? 'on' : ''}">Admin</a>` : ''}
<span class="header-user"><div class="user-name">${e(S.me.name)}</div><div class="mono user-role">${a ? 'Supervisor' : 'Student'}</div></span><button type="button" class="nav-link-btn" onclick="out()">Log out</button></nav></header>`;
}

function draw(opts) {
  const preserve = (opts === true) || (opts && opts.keepScroll);
  const scrollX = window.scrollX || window.pageXOffset || 0;
  const scrollY = window.scrollY || window.pageYOffset || 0;
  const activeId = document.activeElement ? document.activeElement.id : null;
  const targetFocusId = (opts && opts.focusId) || activeId;

  const h = location.hash.slice(1) || 'study';
  const a = $('app');
  if (!a) return;

  if (!S || !S.me) {
    a.innerHTML = auth();
    return;
  }

  let content = '';
  if (h === 'study' || h.startsWith('study-')) {
    content = study(Number(h.slice(6)));
  } else if (h === 'board') {
    content = board();
  } else if (h === 'admin') {
    content = admin();
  } else if (h === 'exam') {
    content = '<main id="exam-root" tabindex="-1"><div class="card"><h2>Exam Mode</h2><p class="text-mut mt-8">Exam mode is coming soon</p></div></main>';
  } else if (h.startsWith('room-')) {
    content = room(h.slice(5));
  } else {
    content = path();
  }

  a.innerHTML = header(h) + content;

  if (h === 'exam' && window.Exam && typeof window.Exam.render === 'function') {
    const examRoot = $('exam-root') || a.querySelector('main');
    if (examRoot) {
      window.Exam.render(examRoot);
    }
  }

  // Mount any QuestionTypes that define a mount hook
  if (h.startsWith('room-')) {
    const roomId = h.slice(5);
    const currRoom = S.rooms.find(r => r.id == roomId);
    if (currRoom && currRoom.qs) {
      currRoom.qs.forEach((q, k) => {
        const handler = QuestionTypes.get(q.type || 'text');
        if (handler && typeof handler.mount === 'function') {
          const qId = q.id !== undefined ? q.id : k;
          const qEl = $(`q-${currRoom.id}-${qId}`);
          if (qEl) {
            const em = S.me ? S.me.email : '';
            handler.mount(qEl, q, {
              room: currRoom,
              roomIndex: S.rooms.indexOf(currRoom),
              qIndex: k,
              qId: qId,
              email: em,
              solved: Store.isSolved(em, currRoom.id, qId),
              solve: () => {
                Store.markSolved(em, currRoom.id, qId);
                toast(`Correct! +${Store.pts(q)}`);
                draw({ keepScroll: true, focusId: 'a' + (k + 1) });
              }
            });
          }
        }
      });
    }
  }

  // Apply progress bar widths from data attributes without template inline styles
  document.querySelectorAll('[data-progress]').forEach(el => {
    el.style.width = el.getAttribute('data-progress') + '%';
  });

  if (preserve) {
    window.scrollTo(scrollX, scrollY);
    if (targetFocusId && $(targetFocusId)) {
      $(targetFocusId).focus();
    } else if (activeId && $(activeId)) {
      $(activeId).focus();
    }
  } else {
    window.scrollTo(0, 0);
  }
}

window.addEventListener('hashchange', draw);
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', draw);
} else {
  draw();
}
