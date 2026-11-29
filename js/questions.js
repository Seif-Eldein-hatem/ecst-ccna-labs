// Custom question types and registry extensions (Part B)

(function () {
  'use strict';

  // Escape HTML special characters before interpolating data into markup
  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[c];
    });
  }

  var mcqHandler = {
    render: function (q, ctx) {
      var options = Array.isArray(q && q.options) ? q.options : [];
      var solved = Boolean(ctx && ctx.solved);
      var correctIdx = typeof (q && q.correct) === 'number' ? q.correct : -1;

      var buttonsHtml = options.map(function (opt, idx) {
        var letter = String.fromCharCode(65 + idx);
        var stateClass = solved && idx === correctIdx ? ' is-correct' : '';
        var disabledAttr = solved ? ' disabled' : '';

        return (
          '<button type="button" class="mcq-opt' + stateClass + '" data-idx="' + idx + '"' + disabledAttr + '>' +
            '<span class="mcq-opt-key" aria-hidden="true">' + escapeHtml(letter) + '</span>' +
            '<span class="mcq-opt-text">' + escapeHtml(opt) + '</span>' +
          '</button>'
        );
      }).join('');

      var statusHtml = solved
        ? '<div class="q-correct">✓ Correct</div>'
        : '<div class="mcq-feedback" aria-live="polite"></div>';

      return '<div class="mcq-options" role="group" aria-label="Multiple choice options">' + buttonsHtml + '</div>' + statusHtml;
    },

    mount: function (root, q, ctx) {
      if (!root || !ctx || ctx.solved) return;

      var groupEl = root.querySelector('.mcq-options');
      var feedbackEl = root.querySelector('.mcq-feedback');
      if (!groupEl) return;

      var buttons = groupEl.querySelectorAll('.mcq-opt');
      buttons.forEach(function (btn) {
        // Native <button type="button"> triggers click on mouse tap, Enter, and Space
        btn.addEventListener('click', function () {
          var idx = btn.getAttribute('data-idx');
          if (mcqHandler.check(q, idx)) {
            btn.classList.remove('is-wrong');
            btn.classList.add('is-correct');
            if (typeof ctx.solve === 'function') {
              var pts = (typeof Store !== 'undefined' && typeof Store.pts === 'function')
                ? Store.pts(q)
                : (q && q.pts !== undefined ? Number(q.pts) || 0 : 10);
              ctx.solve(pts);
            }
          } else {
            btn.classList.add('is-wrong');
            if (feedbackEl) {
              feedbackEl.textContent = 'Incorrect — try another option.';
            }
            if (typeof toast === 'function') {
              toast('Incorrect — try again');
            }
          }
        });
      });
    },

    check: function (q, answer) {
      if (!q || !Array.isArray(q.options) || typeof q.correct !== 'number') return false;
      if (answer === null || answer === undefined) return false;
      var trimmed = String(answer).trim();
      if (!trimmed) return false;
      var idx = Number(trimmed);
      if (!Number.isInteger(idx)) return false;
      return idx === q.correct;
    }
  };

  if (typeof window !== 'undefined' && window.QuestionTypes && typeof window.QuestionTypes.register === 'function') {
    window.QuestionTypes.register('mcq', mcqHandler);
  }
})();
