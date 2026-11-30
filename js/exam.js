// Timed exam mode and scoring engine (Part B - Question Screen & Palette)

(function () {
  'use strict';

  // Named constants for exam rules, question types, ASCII codes, IDs, CSS classes, and labels
  var QUESTION_COUNT = 30;
  var DURATION_MIN = 45;
  var PASS_PERCENT = 80;
  var ASCII_CODE_A = 65;

  var TYPE_TEXT = 'text';
  var TYPE_MCQ = 'mcq';

  var ID_START_BTN = 'exam-start-btn';
  var ID_PREV_BTN = 'exam-prev-btn';
  var ID_NEXT_BTN = 'exam-next-btn';
  var ID_FLAG_BTN = 'exam-flag-btn';
  var ID_TEXT_INPUT = 'exam-text-input';

  var CLASS_EXAM_CARD = 'card exam-card';
  var CLASS_EXAM_SUBTITLE = 'text-mut exam-subtitle';
  var CLASS_EXAM_STATS = 'exam-stats';
  var CLASS_EXAM_STAT = 'exam-stat';
  var CLASS_EXAM_STAT_LABEL = 'mono exam-stat-label';
  var CLASS_EXAM_STAT_VALUE = 'exam-stat-value';
  var CLASS_EXAM_RULES = 'exam-rules';
  var CLASS_EXAM_ACTIONS = 'exam-actions';
  var CLASS_EXAM_BTN = 'btn exam-start-btn';
  var CLASS_EXAM_TOP = 'exam-top';
  var CLASS_EXAM_PROGRESS = 'mono exam-progress';
  var CLASS_EXAM_FLAG_BTN = 'exam-flag-btn';
  var CLASS_EXAM_QUESTION = 'exam-question-text';
  var CLASS_EXAM_INPUT = 'exam-input';
  var CLASS_EXAM_NAV = 'exam-nav';
  var CLASS_EXAM_PALETTE_WRAP = 'exam-palette-wrap';
  var CLASS_EXAM_PALETTE = 'exam-palette';
  var CLASS_EXAM_PALETTE_BTN = 'exam-palette-btn';
  var CLASS_EXAM_LEGEND = 'exam-legend';
  var CLASS_MCQ_OPTIONS = 'mcq-options';
  var CLASS_MCQ_OPT = 'mcq-opt';
  var CLASS_MCQ_KEY = 'mcq-opt-key';
  var CLASS_MCQ_TEXT = 'mcq-opt-text';
  var CLASS_EXHIBIT = 'exhibit mono';
  var CLASS_SELECTED = 'is-selected';
  var CLASS_CURRENT = 'is-current';
  var CLASS_ANSWERED = 'is-answered';
  var CLASS_FLAGGED = 'is-flagged';

  var TITLE_START = 'CCNA Practice Exam';
  var SUBTITLE_START = 'Timed mixed-topic assessment drawn from all challenge rooms.';
  var RULE_NO_FEEDBACK = 'No instant feedback, no explanations during the exam.';
  var BTN_START_LABEL = 'Start exam';
  var BTN_PREV_LABEL = 'Previous';
  var BTN_NEXT_LABEL = 'Next';
  var BTN_FLAG_LABEL = 'Flag';
  var BTN_FLAGGED_LABEL = 'Flagged';
  var EMPTY_POOL_MSG = 'No eligible questions found for the exam.';

  // Single plain exam state object extended by later parts (answers, flags, endTime)
  var examState = {
    started: false,
    currentIndex: 0,
    questions: [],
    answers: {},
    flags: {},
    endTime: null
  };

  // Escapes special HTML characters so user/data text cannot inject markup.
  // Receives: value (any value to convert to safe text).
  // Returns: HTML-escaped string.
  function escapeHtml(value) {
    if (value === null || value === undefined) {
      return '';
    }

    var text = String(value);
    var result = '';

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

  // Reads the full list of rooms from Store, falling back to global S or SEED.
  // Receives: nothing.
  // Returns: array of room objects.
  function getAllRooms() {
    if (typeof window !== 'undefined') {
      if (window.Store && typeof window.Store.get === 'function') {
        var state = window.Store.get();
        if (state && Array.isArray(state.rooms)) {
          return state.rooms;
        }
      }
      if (window.S && Array.isArray(window.S.rooms)) {
        return window.S.rooms;
      }
      if (Array.isArray(window.SEED)) {
        return window.SEED;
      }
    }
    return [];
  }

  // Resolves a question's normalized type string ('mcq' or 'text').
  // Receives: q (question object).
  // Returns: type string.
  function getQuestionType(q) {
    if (q && q.type) {
      return q.type;
    }
    return TYPE_TEXT;
  }

  // Checks whether a question is eligible for exam mode ('mcq' or 'text' only).
  // Receives: q (question object).
  // Returns: true if q is 'mcq' or 'text', otherwise false.
  function isAllowedQuestion(q) {
    if (!q || typeof q !== 'object') {
      return false;
    }

    var qType = getQuestionType(q);
    return qType === TYPE_MCQ || qType === TYPE_TEXT;
  }

  // Collects all eligible 'mcq' and 'text' questions across all rooms.
  // Receives: nothing.
  // Returns: flat array of eligible question objects.
  function collectEligibleQuestions() {
    var rooms = getAllRooms();
    var pool = [];

    for (var i = 0; i < rooms.length; i++) {
      var room = rooms[i];
      if (room && Array.isArray(room.qs)) {
        for (var j = 0; j < room.qs.length; j++) {
          var q = room.qs[j];
          if (isAllowedQuestion(q)) {
            pool.push(q);
          }
        }
      }
    }

    return pool;
  }

  // Shuffles an array in place using Fisher-Yates with a plain for loop.
  // Receives: items (array to shuffle).
  // Returns: the shuffled array.
  function shuffleArray(items) {
    for (var i = items.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = items[i];
      items[i] = items[j];
      items[j] = temp;
    }
    return items;
  }

  // Picks up to count unique random 'mcq' and 'text' questions across all rooms.
  // Receives: count (optional number, defaults to QUESTION_COUNT).
  // Returns: array of selected question objects without duplicates.
  function pickQuestions(count) {
    var targetCount = QUESTION_COUNT;
    if (typeof count === 'number' && count >= 0) {
      targetCount = count;
    }

    var pool = collectEligibleQuestions();
    shuffleArray(pool);

    var limit = targetCount;
    if (pool.length < limit) {
      limit = pool.length;
    }

    var picked = [];
    for (var i = 0; i < limit; i++) {
      picked.push(pool[i]);
    }

    return picked;
  }

  // Converts a 0-based option index into a capital letter (0 -> 'A', 1 -> 'B', ...).
  // Receives: index (number).
  // Returns: single-letter string.
  function getOptionLetter(index) {
    return String.fromCharCode(ASCII_CODE_A + index);
  }

  // Checks whether the question at index currently has a non-empty saved answer.
  // Receives: index (0-based question index).
  // Returns: true if answered, otherwise false.
  function isQuestionAnswered(index) {
    var answer = examState.answers[index];
    if (typeof answer === 'number') {
      return answer >= 0;
    }
    if (typeof answer === 'string') {
      return answer.trim().length > 0;
    }
    return false;
  }

  // Checks whether the question at index is currently flagged for review.
  // Receives: index (0-based question index).
  // Returns: true if flagged, otherwise false.
  function isQuestionFlagged(index) {
    return Boolean(examState.flags[index]);
  }

  // Builds the HTML for one summary stat box on the exam start screen.
  // Receives: label (string), value (string).
  // Returns: HTML string for the stat box.
  function buildStatBoxHtml(label, value) {
    return (
      '<div class="' + CLASS_EXAM_STAT + '">' +
        '<div class="' + CLASS_EXAM_STAT_LABEL + '">' + escapeHtml(label) + '</div>' +
        '<div class="' + CLASS_EXAM_STAT_VALUE + '">' + escapeHtml(value) + '</div>' +
      '</div>'
    );
  }

  // Builds the HTML for the exam start screen with rules and Start button.
  // Receives: nothing.
  // Returns: complete start screen HTML string.
  function buildStartScreenHtml() {
    var statsHtml =
      buildStatBoxHtml('Questions', QUESTION_COUNT + ' questions') +
      buildStatBoxHtml('Duration', DURATION_MIN + ' minutes') +
      buildStatBoxHtml('Pass mark', PASS_PERCENT + '%');

    var rulesHtml =
      '<ul class="' + CLASS_EXAM_RULES + '">' +
        '<li>' + escapeHtml(QUESTION_COUNT + ' randomly selected multiple-choice and text questions.') + '</li>' +
        '<li>' + escapeHtml(DURATION_MIN + ' minutes total time limit.') + '</li>' +
        '<li>' + escapeHtml(PASS_PERCENT + '% required to pass.') + '</li>' +
        '<li>' + escapeHtml(RULE_NO_FEEDBACK) + '</li>' +
      '</ul>';

    return (
      '<section class="' + CLASS_EXAM_CARD + '">' +
        '<div class="mono">Exam Mode</div>' +
        '<h2>' + escapeHtml(TITLE_START) + '</h2>' +
        '<p class="' + CLASS_EXAM_SUBTITLE + '">' + escapeHtml(SUBTITLE_START) + '</p>' +
        '<div class="' + CLASS_EXAM_STATS + '">' + statsHtml + '</div>' +
        rulesHtml +
        '<div class="' + CLASS_EXAM_ACTIONS + '">' +
          '<button type="button" class="' + CLASS_EXAM_BTN + '" id="' + ID_START_BTN + '">' + escapeHtml(BTN_START_LABEL) + '</button>' +
        '</div>' +
      '</section>'
    );
  }

  // Builds the dark monospace exhibit block HTML when q.exhibit is provided.
  // Receives: q (question object).
  // Returns: exhibit HTML string or empty string.
  function buildExhibitHtml(q) {
    if (!q || !q.exhibit) {
      return '';
    }
    return '<pre class="' + CLASS_EXHIBIT + '">' + escapeHtml(q.exhibit) + '</pre>';
  }

  // Builds the HTML for one selectable A/B/C/D option button in exam MCQ view.
  // Receives: optionText (string), optIndex (number), selectedIndex (number or undefined).
  // Returns: HTML button string.
  function buildMcqChoiceHtml(optionText, optIndex, selectedIndex) {
    var letter = getOptionLetter(optIndex);
    var isSelected = (selectedIndex === optIndex);
    var className = CLASS_MCQ_OPT;
    var pressed = 'false';

    if (isSelected) {
      className += ' ' + CLASS_SELECTED;
      pressed = 'true';
    }

    return (
      '<button type="button" class="' + className + '" data-opt="' + optIndex + '" aria-pressed="' + pressed + '">' +
        '<span class="' + CLASS_MCQ_KEY + '" aria-hidden="true">' + escapeHtml(letter) + '</span>' +
        '<span class="' + CLASS_MCQ_TEXT + '">' + escapeHtml(optionText) + '</span>' +
      '</button>'
    );
  }

  // Builds the selectable MCQ option list HTML without any grading feedback.
  // Receives: q (question object), qIndex (0-based question index).
  // Returns: HTML string for all option buttons.
  function buildMcqAreaHtml(q, qIndex) {
    var options = [];
    if (q && Array.isArray(q.options)) {
      options = q.options;
    }

    var selectedIndex = examState.answers[qIndex];
    var buttonsHtml = '';

    for (var i = 0; i < options.length; i++) {
      buttonsHtml += buildMcqChoiceHtml(options[i], i, selectedIndex);
    }

    return '<div class="' + CLASS_MCQ_OPTIONS + '" role="group" aria-label="Answer choices">' + buttonsHtml + '</div>';
  }

  // Builds the text answer input HTML pre-filled with any saved draft answer.
  // Receives: qIndex (0-based question index).
  // Returns: HTML string for the text input.
  function buildTextAreaHtml(qIndex) {
    var saved = '';
    if (typeof examState.answers[qIndex] === 'string') {
      saved = examState.answers[qIndex];
    }

    return (
      '<input type="text" id="' + ID_TEXT_INPUT + '" class="' + CLASS_EXAM_INPUT + '" ' +
      'placeholder="Type your answer" aria-label="Your answer" value="' + escapeHtml(saved) + '">'
    );
  }

  // Builds the answer input area HTML for either an 'mcq' or 'text' question.
  // Receives: q (question object), qIndex (0-based question index).
  // Returns: HTML string for the question's input area.
  function buildAnswerAreaHtml(q, qIndex) {
    if (getQuestionType(q) === TYPE_MCQ) {
      return buildMcqAreaHtml(q, qIndex);
    }
    return buildTextAreaHtml(qIndex);
  }

  // Builds one numbered question button for the navigation palette.
  // Receives: index (0-based question index), currentIndex (0-based active index).
  // Returns: HTML button string.
  function buildPaletteButtonHtml(index, currentIndex) {
    var className = CLASS_EXAM_PALETTE_BTN;
    var ariaCurrent = '';

    if (index === currentIndex) {
      className += ' ' + CLASS_CURRENT;
      ariaCurrent = ' aria-current="step"';
    }
    if (isQuestionAnswered(index)) {
      className += ' ' + CLASS_ANSWERED;
    }
    if (isQuestionFlagged(index)) {
      className += ' ' + CLASS_FLAGGED;
    }

    var label = 'Question ' + (index + 1);
    return (
      '<button type="button" class="' + className + '" data-q-index="' + index + '" aria-label="' + escapeHtml(label) + '"' + ariaCurrent + '>' +
        (index + 1) +
      '</button>'
    );
  }

  // Builds the numbered question palette and its compact state legend.
  // Receives: total (number of questions), currentIndex (0-based active index).
  // Returns: HTML string for the palette section.
  function buildPaletteHtml(total, currentIndex) {
    var buttonsHtml = '';
    for (var i = 0; i < total; i++) {
      buttonsHtml += buildPaletteButtonHtml(i, currentIndex);
    }

    var legendHtml =
      '<div class="' + CLASS_EXAM_LEGEND + '">' +
        '<span class="exam-legend-item"><span class="exam-dot is-current"></span>Current</span>' +
        '<span class="exam-legend-item"><span class="exam-dot is-answered"></span>Answered</span>' +
        '<span class="exam-legend-item"><span class="exam-dot is-flagged"></span>Flagged</span>' +
        '<span class="exam-legend-item"><span class="exam-dot"></span>Empty</span>' +
      '</div>';

    return (
      '<div class="' + CLASS_EXAM_PALETTE_WRAP + '">' +
        '<div class="mono">Question Navigator</div>' +
        '<div class="' + CLASS_EXAM_PALETTE + '" role="navigation" aria-label="Question navigator">' + buttonsHtml + '</div>' +
        legendHtml +
      '</div>'
    );
  }

  // Builds the full HTML for the active single-question exam screen.
  // Receives: nothing (reads examState).
  // Returns: complete HTML string for the current question and palette.
  function buildQuestionScreenHtml() {
    var total = examState.questions.length;
    if (total === 0) {
      return '<section class="' + CLASS_EXAM_CARD + '"><p>' + escapeHtml(EMPTY_POOL_MSG) + '</p></section>';
    }

    var index = examState.currentIndex;
    var q = examState.questions[index];
    var isFlagged = isQuestionFlagged(index);

    var flagClass = CLASS_EXAM_FLAG_BTN;
    var flagLabel = BTN_FLAG_LABEL;
    var flagPressed = 'false';
    if (isFlagged) {
      flagClass += ' ' + CLASS_FLAGGED;
      flagLabel = BTN_FLAGGED_LABEL;
      flagPressed = 'true';
    }

    var prevDisabled = '';
    if (index <= 0) {
      prevDisabled = ' disabled';
    }

    var nextDisabled = '';
    if (index >= total - 1) {
      nextDisabled = ' disabled';
    }

    var progressText = 'Question ' + (index + 1) + ' of ' + total;

    return (
      '<section class="' + CLASS_EXAM_CARD + '">' +
        '<div class="' + CLASS_EXAM_TOP + '">' +
          '<div class="' + CLASS_EXAM_PROGRESS + '">' + escapeHtml(progressText) + '</div>' +
          '<button type="button" id="' + ID_FLAG_BTN + '" class="' + flagClass + '" aria-pressed="' + flagPressed + '">' +
            escapeHtml(flagLabel) +
          '</button>' +
        '</div>' +
        buildExhibitHtml(q) +
        '<div class="' + CLASS_EXAM_QUESTION + '">' + escapeHtml(q.q) + '</div>' +
        buildAnswerAreaHtml(q, index) +
        '<div class="' + CLASS_EXAM_NAV + '">' +
          '<button type="button" id="' + ID_PREV_BTN + '" class="btn g"' + prevDisabled + '>' + escapeHtml(BTN_PREV_LABEL) + '</button>' +
          '<button type="button" id="' + ID_NEXT_BTN + '" class="btn"' + nextDisabled + '>' + escapeHtml(BTN_NEXT_LABEL) + '</button>' +
        '</div>' +
        buildPaletteHtml(total, index) +
      '</section>'
    );
  }

  // Updates the answered and flagged classes on one palette button without re-rendering.
  // Receives: rootEl (exam container), index (0-based question index).
  // Returns: nothing.
  function updatePaletteButtonState(rootEl, index) {
    if (!rootEl) {
      return;
    }

    var paletteBtn = rootEl.querySelector('.' + CLASS_EXAM_PALETTE_BTN + '[data-q-index="' + index + '"]');
    if (!paletteBtn) {
      return;
    }

    if (isQuestionAnswered(index)) {
      paletteBtn.classList.add(CLASS_ANSWERED);
    } else {
      paletteBtn.classList.remove(CLASS_ANSWERED);
    }

    if (isQuestionFlagged(index)) {
      paletteBtn.classList.add(CLASS_FLAGGED);
    } else {
      paletteBtn.classList.remove(CLASS_FLAGGED);
    }
  }

  // Saves the selected MCQ option index into examState.answers and updates selection UI.
  // Receives: rootEl (exam container), clickedBtn (button element).
  // Returns: nothing.
  function handleMcqSelect(rootEl, clickedBtn) {
    var rawOpt = clickedBtn.getAttribute('data-opt');
    var optIndex = Number(rawOpt);
    if (!Number.isInteger(optIndex) || optIndex < 0) {
      return;
    }

    var qIndex = examState.currentIndex;
    examState.answers[qIndex] = optIndex;

    var allButtons = rootEl.querySelectorAll('.' + CLASS_MCQ_OPT);
    for (var i = 0; i < allButtons.length; i++) {
      var btn = allButtons[i];
      if (btn === clickedBtn) {
        btn.classList.add(CLASS_SELECTED);
        btn.setAttribute('aria-pressed', 'true');
      } else {
        btn.classList.remove(CLASS_SELECTED);
        btn.setAttribute('aria-pressed', 'false');
      }
    }

    updatePaletteButtonState(rootEl, qIndex);
  }

  // Saves the typed text answer into examState.answers and updates palette state.
  // Receives: rootEl (exam container), inputEl (text input element).
  // Returns: nothing.
  function handleTextInput(rootEl, inputEl) {
    var qIndex = examState.currentIndex;
    examState.answers[qIndex] = inputEl.value;
    updatePaletteButtonState(rootEl, qIndex);
  }

  // Toggles the flagged state for the current question in examState.flags.
  // Receives: rootEl (exam container), flagBtn (flag toggle button element).
  // Returns: nothing.
  function handleFlagToggle(rootEl, flagBtn) {
    var qIndex = examState.currentIndex;
    var nextFlagged = !isQuestionFlagged(qIndex);
    examState.flags[qIndex] = nextFlagged;

    if (nextFlagged) {
      flagBtn.classList.add(CLASS_FLAGGED);
      flagBtn.setAttribute('aria-pressed', 'true');
      flagBtn.textContent = BTN_FLAGGED_LABEL;
    } else {
      flagBtn.classList.remove(CLASS_FLAGGED);
      flagBtn.setAttribute('aria-pressed', 'false');
      flagBtn.textContent = BTN_FLAG_LABEL;
    }

    updatePaletteButtonState(rootEl, qIndex);
  }

  // Navigates to a valid question index and re-renders the question screen.
  // Receives: rootEl (exam container), targetIndex (0-based question index).
  // Returns: nothing.
  function goToQuestion(rootEl, targetIndex) {
    if (targetIndex < 0 || targetIndex >= examState.questions.length) {
      return;
    }

    examState.currentIndex = targetIndex;
    renderExam(rootEl);
  }

  // Attaches listeners for MCQ choices, text input, Flag, Prev/Next, and palette buttons.
  // Receives: rootEl (exam container).
  // Returns: nothing.
  function attachQuestionHandlers(rootEl) {
    if (!rootEl) {
      return;
    }

    var flagBtn = rootEl.querySelector('#' + ID_FLAG_BTN);
    if (flagBtn) {
      flagBtn.addEventListener('click', function () {
        handleFlagToggle(rootEl, flagBtn);
      });
    }

    var textInput = rootEl.querySelector('#' + ID_TEXT_INPUT);
    if (textInput) {
      textInput.addEventListener('input', function () {
        handleTextInput(rootEl, textInput);
      });
    }

    var mcqButtons = rootEl.querySelectorAll('.' + CLASS_MCQ_OPT);
    for (var i = 0; i < mcqButtons.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          handleMcqSelect(rootEl, btn);
        });
      })(mcqButtons[i]);
    }

    var prevBtn = rootEl.querySelector('#' + ID_PREV_BTN);
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        goToQuestion(rootEl, examState.currentIndex - 1);
      });
    }

    var nextBtn = rootEl.querySelector('#' + ID_NEXT_BTN);
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        goToQuestion(rootEl, examState.currentIndex + 1);
      });
    }

    var paletteButtons = rootEl.querySelectorAll('.' + CLASS_EXAM_PALETTE_BTN);
    for (var j = 0; j < paletteButtons.length; j++) {
      (function (pBtn) {
        pBtn.addEventListener('click', function () {
          var idx = Number(pBtn.getAttribute('data-q-index'));
          if (Number.isInteger(idx)) {
            goToQuestion(rootEl, idx);
          }
        });
      })(paletteButtons[j]);
    }
  }

  // Starts a new exam session by picking questions into examState and re-rendering.
  // Receives: rootEl (DOM element hosting the exam view).
  // Returns: nothing.
  function startExam(rootEl) {
    examState.questions = pickQuestions(QUESTION_COUNT);
    examState.currentIndex = 0;
    examState.answers = {};
    examState.flags = {};
    examState.endTime = null;
    examState.started = true;

    renderExam(rootEl);
  }

  // Attaches the click listener to the Start exam button inside rootEl.
  // Receives: rootEl (DOM element hosting the exam view).
  // Returns: nothing.
  function attachStartHandler(rootEl) {
    if (!rootEl) {
      return;
    }

    var startBtn = rootEl.querySelector('#' + ID_START_BTN);
    if (!startBtn) {
      return;
    }

    startBtn.addEventListener('click', function () {
      startExam(rootEl);
    });
  }

  // Renders the exam start screen or the active question screen into rootEl.
  // Receives: rootEl (main container DOM element passed by the router).
  // Returns: nothing.
  function renderExam(rootEl) {
    if (!rootEl) {
      return;
    }

    if (examState.started) {
      rootEl.innerHTML = buildQuestionScreenHtml();
      attachQuestionHandlers(rootEl);
      return;
    }

    rootEl.innerHTML = buildStartScreenHtml();
    attachStartHandler(rootEl);
  }

  // Expose public Exam API for the router and console testing
  if (typeof window !== 'undefined') {
    window.Exam = {
      render: renderExam,
      pickQuestions: pickQuestions
    };
  }
})();
