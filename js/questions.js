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

  var TRAILING_PUNCTUATION = '.,!?;';

  // Cisco IOS abbreviation expansions (longest multi-word phrases first)
  var IOS_ABBREVIATIONS = [
    { from: ['conf', 't'], to: ['configure', 'terminal'] },
    { from: ['config', 't'], to: ['configure', 'terminal'] },
    { from: ['no', 'sh'], to: ['no', 'shutdown'] },
    { from: ['ip', 'add'], to: ['ip', 'address'] },
    { from: ['write', 'mem'], to: ['write', 'memory'] },
    { from: ['wr', 'mem'], to: ['write', 'memory'] },
    { from: ['sh'], to: ['show'] },
    { from: ['int'], to: ['interface'] },
    { from: ['en'], to: ['enable'] },
    { from: ['wr'], to: ['write', 'memory'] }
  ];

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

  var INTERFACE_PREFIXES = [
    { prefix: 'gigabitethernet', canonical: 'gigabitethernet' },
    { prefix: 'gi', canonical: 'gigabitethernet' },
    { prefix: 'g', canonical: 'gigabitethernet' },
    { prefix: 'fastethernet', canonical: 'fastethernet' },
    { prefix: 'fa', canonical: 'fastethernet' },
    { prefix: 'f', canonical: 'fastethernet' }
  ];

  // Checks whether a single character is whitespace.
  // Receives: ch (single-character string).
  // Returns: true if ch is a space, tab, or newline; otherwise false.
  function isWhitespaceChar(ch) {
    return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r';
  }

  // Checks whether a single character is trailing punctuation to strip.
  // Receives: ch (single-character string).
  // Returns: true if ch is in TRAILING_PUNCTUATION; otherwise false.
  function isTrailingPunctuation(ch) {
    return TRAILING_PUNCTUATION.indexOf(ch) !== -1;
  }

  // Collapses repeated whitespace and removes extra spaces around commas.
  // Receives: text (string).
  // Returns: space-normalized string.
  function collapseSpaces(text) {
    var result = '';

    for (var i = 0; i < text.length; i++) {
      var ch = text[i];

      if (isWhitespaceChar(ch)) {
        if (result.length > 0) {
          var prev = result[result.length - 1];
          if (prev !== ' ' && prev !== ',') {
            result += ' ';
          }
        }
      } else if (ch === ',') {
        if (result.length > 0 && result[result.length - 1] === ' ') {
          result = result.slice(0, result.length - 1);
        }
        result += ',';
      } else {
        result += ch;
      }
    }

    return result;
  }

  // Removes trailing punctuation and trailing spaces from the end of a string.
  // Receives: text (string).
  // Returns: trimmed string without trailing sentence punctuation.
  function stripTrailingPunctuation(text) {
    var end = text.length;

    for (var i = text.length - 1; i >= 0; i--) {
      var ch = text[i];
      if (isTrailingPunctuation(ch) || isWhitespaceChar(ch)) {
        end = i;
      } else {
        break;
      }
    }

    return text.slice(0, end);
  }

  // Normalizes plain text: lowercase, trim, collapse spaces, and strip trailing punctuation.
  // Receives: raw (any input value).
  // Returns: normalized lowercase string.
  function normalizeText(raw) {
    if (raw === null || raw === undefined) {
      return '';
    }

    var lowered = String(raw).toLowerCase();
    var collapsed = collapseSpaces(lowered);
    return stripTrailingPunctuation(collapsed);
  }

  // Checks whether a string looks like an interface slot/port suffix such as '0/0' or '1/0/1'.
  // Receives: text (string).
  // Returns: true if text contains digits and at least one '/', otherwise false.
  function isPortSuffix(text) {
    if (!text || text.length < 3) {
      return false;
    }

    var hasSlash = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      var isDigit = (ch >= '0' && ch <= '9');

      if (ch === '/') {
        if (i === 0 || i === text.length - 1 || text[i - 1] === '/') {
          return false;
        }
        hasSlash = true;
      } else if (!isDigit) {
        return false;
      }
    }

    return hasSlash;
  }

  // Checks whether a token exactly matches a known short or long interface prefix.
  // Receives: token (lowercase word string).
  // Returns: true if token is an interface prefix word, otherwise false.
  function isInterfacePrefixWord(token) {
    for (var i = 0; i < INTERFACE_PREFIXES.length; i++) {
      if (token === INTERFACE_PREFIXES[i].prefix) {
        return true;
      }
    }
    return false;
  }

  // Converts short and long Ethernet interface names to a single canonical form.
  // Receives: token (lowercase token string).
  // Returns: canonical interface token or the original token.
  function normalizeInterfaceToken(token) {
    for (var i = 0; i < INTERFACE_PREFIXES.length; i++) {
      var entry = INTERFACE_PREFIXES[i];
      if (token.indexOf(entry.prefix) === 0) {
        var rest = token.slice(entry.prefix.length);
        if (isPortSuffix(rest)) {
          return entry.canonical + rest;
        }
      }
    }
    return token;
  }

  // Finds an abbreviation rule in IOS_ABBREVIATIONS matching tokens starting at index.
  // Receives: tokens (array of strings), index (number).
  // Returns: matching rule object or null.
  function matchAbbreviationAt(tokens, index) {
    for (var i = 0; i < IOS_ABBREVIATIONS.length; i++) {
      var entry = IOS_ABBREVIATIONS[i];
      var len = entry.from.length;

      if (index + len <= tokens.length) {
        var matched = true;
        for (var j = 0; j < len; j++) {
          if (tokens[index + j] !== entry.from[j]) {
            matched = false;
            break;
          }
        }
        if (matched) {
          return entry;
        }
      }
    }

    return null;
  }

  // Expands Cisco IOS abbreviations and interface names across an array of tokens.
  // Receives: tokens (array of normalized word strings).
  // Returns: new array of expanded tokens.
  function expandIosTokens(tokens) {
    var expanded = [];

    for (var i = 0; i < tokens.length; i++) {
      var abbr = matchAbbreviationAt(tokens, i);
      if (abbr) {
        for (var j = 0; j < abbr.to.length; j++) {
          expanded.push(abbr.to[j]);
        }
        i += abbr.from.length - 1;
      } else if (isInterfacePrefixWord(tokens[i]) && i + 1 < tokens.length && isPortSuffix(tokens[i + 1])) {
        expanded.push(normalizeInterfaceToken(tokens[i] + tokens[i + 1]));
        i += 1;
      } else {
        expanded.push(normalizeInterfaceToken(tokens[i]));
      }
    }

    return expanded;
  }

  // Normalizes a Cisco IOS command string by cleaning text and expanding IOS abbreviations.
  // Receives: raw (any input value).
  // Returns: normalized IOS command string.
  function normalizeIos(raw) {
    var base = normalizeText(raw);
    if (!base) {
      return '';
    }

    var tokens = base.split(' ');
    var expanded = expandIosTokens(tokens);
    return expanded.join(' ');
  }

  // Grades a text-type question by normalizing both the student answer and accepted answers.
  // Receives: q (question object), answer (student input string).
  // Returns: true if the normalized answer matches any accepted candidate, otherwise false.
  function checkTextAnswer(q, answer) {
    if (!q || typeof q.a !== 'string' || answer === null || answer === undefined) {
      return false;
    }

    var normalizeFn;
    if (q.norm === 'ios') {
      normalizeFn = normalizeIos;
    } else {
      normalizeFn = normalizeText;
    }

    var normalizedInput = normalizeFn(answer);
    if (!normalizedInput) {
      return false;
    }

    var candidates = q.a.split(';');
    for (var i = 0; i < candidates.length; i++) {
      var normalizedCandidate = normalizeFn(candidates[i]);
      if (normalizedCandidate && normalizedCandidate === normalizedInput) {
        return true;
      }
    }

    return false;
  }

  // Wraps a QuestionTypes 'text' handler so its check uses checkTextAnswer while keeping render.
  // Receives: handler (question type handler object).
  // Returns: wrapped handler object.
  function wrapTextHandler(handler) {
    var wrapped = {};
    for (var key in handler) {
      if (Object.prototype.hasOwnProperty.call(handler, key)) {
        wrapped[key] = handler[key];
      }
    }
    wrapped.check = checkTextAnswer;
    return wrapped;
  }

  // Hooks QuestionTypes.register so the default 'text' type uses improved normalization.
  // Receives: nothing.
  // Returns: nothing.
  function hookTextQuestionType() {
    if (typeof window === 'undefined' || !window.QuestionTypes || typeof window.QuestionTypes.register !== 'function') {
      return;
    }

    if (typeof window.QuestionTypes.get === 'function') {
      var existingText = window.QuestionTypes.get('text');
      if (existingText) {
        window.QuestionTypes.register('text', wrapTextHandler(existingText));
      }
    }

    var originalRegister = window.QuestionTypes.register;
    window.QuestionTypes.register = function (type, handler) {
      if (type === 'text' && handler) {
        handler = wrapTextHandler(handler);
      }
      return originalRegister.call(this, type, handler);
    };
  }

  // Exposes window.Norm.ios for shared Cisco IOS normalization across modules.
  // Receives: nothing.
  // Returns: nothing.
  function exportNormApi() {
    if (typeof window === 'undefined') {
      return;
    }
    window.Norm = window.Norm || {};
    window.Norm.ios = normalizeIos;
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

  // Initialize shared normalizer, text-type check hook, and MCQ registration on load
  exportNormApi();
  hookTextQuestionType();
  registerMcqType();
})();
