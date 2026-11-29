// Custom question types and registry extensions (Part B)

(function () {
  'use strict';

  // Named constants for default points, ASCII codes, CSS classes, and messages
  var DEFAULT_POINTS = 10;
  var ASCII_CODE_A = 65;

  var CLASS_OPTIONS = 'mcq-options';
  var CLASS_OPTION_BTN = 'mcq-opt';
  var CLASS_OPTION_KEY = 'mcq-opt-key';
  var CLASS_OPTION_TEXT = 'mcq-opt-text';
  var CLASS_WRONG = 'is-wrong';
  var CLASS_CORRECT = 'is-correct';
  var CLASS_SOLVED = 'q-correct';
  var CLASS_FEEDBACK = 'mcq-feedback';

  var MSG_SOLVED = '✓ Correct';
  var MSG_WRONG = 'Incorrect — try another option.';
  var MSG_WRONG_TOAST = 'Incorrect — try again';

  // Escapes special HTML characters so user/data text cannot inject markup.
  // Receives: any value to convert to safe text.
  // Returns: an HTML-escaped string.
  function escapeHtml(value) {
    if (value === null || value === undefined) {
      return '';
    }

    var text = String(value);
    var result = '';

    // Check each character one by one using plain if/else
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === '&') {
        result += '&amp;';
      } else if (ch === '<') {
        result += '&lt;';
      } else if (ch === '>') {
        result += '&gt;';
      } else if (ch === '"') {
        result += '&quot;';
      } else if (ch === "'") {
        result += '&#39;';
      } else {
        result += ch;
      }
    }

    return result;
  }

  // Converts a 0-based option index into a capital letter (0 -> 'A', 1 -> 'B', ...).
  // Receives: index (number).
  // Returns: single-letter string.
  function getOptionLetter(index) {
    return String.fromCharCode(ASCII_CODE_A + index);
  }

  // Reads the point value for a question, falling back to DEFAULT_POINTS.
  // Receives: q (question object).
  // Returns: number of points.
  function getQuestionPoints(q) {
    if (typeof Store !== 'undefined' && typeof Store.pts === 'function') {
      return Store.pts(q);
    }
    if (q && q.pts !== undefined) {
      var parsed = Number(q.pts);
      if (!isNaN(parsed)) {
        return parsed;
      }
    }
    return DEFAULT_POINTS;
  }

  // Builds the HTML string for one multiple-choice button.
  // Receives: optionText (string), index (number), isSolved (boolean), isCorrectOption (boolean).
  // Returns: HTML button string.
  function buildOptionButtonHtml(optionText, index, isSolved, isCorrectOption) {
    var letter = getOptionLetter(index);
    var className = CLASS_OPTION_BTN;
    if (isSolved && isCorrectOption) {
      className += ' ' + CLASS_CORRECT;
    }

    var disabledAttr = '';
    if (isSolved) {
      disabledAttr = ' disabled';
    }

    return (
      '<button type="button" class="' + className + '" data-idx="' + index + '"' + disabledAttr + '>' +
        '<span class="' + CLASS_OPTION_KEY + '" aria-hidden="true">' + escapeHtml(letter) + '</span>' +
        '<span class="' + CLASS_OPTION_TEXT + '">' + escapeHtml(optionText) + '</span>' +
      '</button>'
    );
  }

  // Renders all MCQ option buttons and the status/feedback container.
  // Receives: q (question object), ctx (render context object).
  // Returns: complete HTML string for the MCQ block.
  function renderOptions(q, ctx) {
    var options = [];
    if (q && Array.isArray(q.options)) {
      options = q.options;
    }

    var isSolved = Boolean(ctx && ctx.solved);
    var correctIdx = -1;
    if (q && typeof q.correct === 'number') {
      correctIdx = q.correct;
    }

    // Build each option button with a plain for loop
    var buttonsHtml = '';
    for (var i = 0; i < options.length; i++) {
      var isCorrectOption = (i === correctIdx);
      buttonsHtml += buildOptionButtonHtml(options[i], i, isSolved, isCorrectOption);
    }

    // Show solved banner when done, or an empty live feedback area while active
    var statusHtml = '';
    if (isSolved) {
      statusHtml = '<div class="' + CLASS_SOLVED + '">' + MSG_SOLVED + '</div>';
    } else {
      statusHtml = '<div class="' + CLASS_FEEDBACK + '" aria-live="polite"></div>';
    }

    return '<div class="' + CLASS_OPTIONS + '" role="group" aria-label="Multiple choice options">' + buttonsHtml + '</div>' + statusHtml;
  }

  // Checks whether a submitted option index matches the question's correct index.
  // Receives: q (question object), answer (number or string index).
  // Returns: true if valid and correct, otherwise false.
  function checkAnswer(q, answer) {
    if (!q || !Array.isArray(q.options) || typeof q.correct !== 'number') {
      return false;
    }
    if (answer === null || answer === undefined) {
      return false;
    }

    // Reject empty or whitespace-only values before converting to Number
    var trimmed = String(answer).trim();
    if (!trimmed) {
      return false;
    }

    var idx = Number(trimmed);
    if (!Number.isInteger(idx)) {
      return false;
    }

    return idx === q.correct;
  }

  // Marks only the clicked wrong button red and updates feedback without redrawing the page.
  // Receives: btn (button DOM element), feedbackEl (feedback DOM element or null).
  // Returns: nothing.
  function showWrongState(btn, feedbackEl) {
    btn.classList.add(CLASS_WRONG);

    if (feedbackEl) {
      feedbackEl.textContent = MSG_WRONG;
    }
    if (typeof toast === 'function') {
      toast(MSG_WRONG_TOAST);
    }
  }

  // Grades one button click and either solves the question or marks the button wrong.
  // Receives: btn (button DOM element), q (question object), ctx (context), feedbackEl (DOM element).
  // Returns: nothing.
  function handleOptionClick(btn, q, ctx, feedbackEl) {
    var idx = btn.getAttribute('data-idx');

    if (checkAnswer(q, idx)) {
      btn.classList.remove(CLASS_WRONG);
      btn.classList.add(CLASS_CORRECT);

      if (ctx && typeof ctx.solve === 'function') {
        ctx.solve(getQuestionPoints(q));
      }
    } else {
      showWrongState(btn, feedbackEl);
    }
  }

  // Attaches click handlers to every option button inside a mounted question card.
  // Receives: root (question card DOM element), q (question object), ctx (context).
  // Returns: nothing.
  function attachOptionListeners(root, q, ctx) {
    if (!root || !ctx || ctx.solved) {
      return;
    }

    var groupEl = root.querySelector('.' + CLASS_OPTIONS);
    if (!groupEl) {
      return;
    }

    var feedbackEl = root.querySelector('.' + CLASS_FEEDBACK);
    var buttons = groupEl.querySelectorAll('.' + CLASS_OPTION_BTN);

    // Native <button type="button"> fires 'click' on mouse tap, Enter, and Space
    for (var i = 0; i < buttons.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          handleOptionClick(btn, q, ctx, feedbackEl);
        });
      })(buttons[i]);
    }
  }

  // Registers the 'mcq' question handler in the shared QuestionTypes registry.
  // Receives: nothing.
  // Returns: nothing.
  function registerMcqType() {
    if (typeof window === 'undefined' || !window.QuestionTypes || typeof window.QuestionTypes.register !== 'function') {
      return;
    }

    window.QuestionTypes.register('mcq', {
      render: renderOptions,
      mount: attachOptionListeners,
      check: checkAnswer
    });
  }

  // Initialize registration immediately when script loads
  registerMcqType();
})();
