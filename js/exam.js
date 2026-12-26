// Timed exam mode and scoring engine (Part B - Timer, Draft Save & Submit)

(function () {
  'use strict';

  // Named constants for exam rules, timing, storage, question types, IDs, CSS classes, and labels
  var QUESTION_COUNT = 30;
  var DURATION_MIN = 45;
  var PASS_PERCENT = 80;
  var ASCII_CODE_A = 65;

  var MS_PER_SECOND = 1000;
  var SECONDS_PER_MINUTE = 60;
  var LOW_TIME_SECONDS = 60;
  var TIMER_INTERVAL_MS = 1000;

  var DRAFT_KEY_PREFIX = 'ecst_exam_draft_';
  var DEFAULT_USER_KEY = 'guest';
  var EXAM_ROUTE = 'exam';

  var TYPE_TEXT = 'text';
  var TYPE_MCQ = 'mcq';

  var ID_START_BTN = 'exam-start-btn';
  var ID_PREV_BTN = 'exam-prev-btn';
  var ID_NEXT_BTN = 'exam-next-btn';
  var ID_FLAG_BTN = 'exam-flag-btn';
  var ID_SUBMIT_BTN = 'exam-submit-btn';
  var ID_TIMER = 'exam-timer';
  var ID_TEXT_INPUT = 'exam-text-input';
  var ID_EXAM_ROOT = 'exam-root';
  var ID_AGAIN_BTN = 'exam-again-btn';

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
  var CLASS_EXAM_TOP_RIGHT = 'exam-top-right';
  var CLASS_EXAM_PROGRESS = 'mono exam-progress';
  var CLASS_EXAM_TIMER = 'mono exam-timer';
  var CLASS_EXAM_FLAG_BTN = 'exam-flag-btn';
  var CLASS_EXAM_QUESTION = 'exam-question-text';
  var CLASS_EXAM_INPUT = 'exam-input';
  var CLASS_EXAM_NAV = 'exam-nav';
  var CLASS_EXAM_NAV_STEP = 'exam-nav-step';
  var CLASS_EXAM_SUBMIT_BTN = 'btn exam-submit-btn';
  var CLASS_EXAM_PALETTE_WRAP = 'exam-palette-wrap';
  var CLASS_EXAM_PALETTE = 'exam-palette';
  var CLASS_EXAM_PALETTE_BTN = 'exam-palette-btn';
  var CLASS_EXAM_LEGEND = 'exam-legend';
  var CLASS_EXAM_STATUS = 'exam-status';
  var CLASS_MCQ_OPTIONS = 'mcq-options';
  var CLASS_MCQ_OPT = 'mcq-opt';
  var CLASS_MCQ_KEY = 'mcq-opt-key';
  var CLASS_MCQ_TEXT = 'mcq-opt-text';
  var CLASS_EXHIBIT = 'exhibit mono';
  var CLASS_SELECTED = 'is-selected';
  var CLASS_CURRENT = 'is-current';
  var CLASS_ANSWERED = 'is-answered';
  var CLASS_FLAGGED = 'is-flagged';
  var CLASS_LOW_TIME = 'is-low';
  var CLASS_VERDICT = 'exam-verdict';
  var CLASS_VERDICT_PASS = 'exam-pass';
  var CLASS_VERDICT_FAIL = 'exam-fail';
  var CLASS_REVIEW = 'exam-review';
  var CLASS_REVIEW_ITEM = 'exam-review-item';
  var CLASS_REVIEW_RIGHT = 'exam-review-right';
  var CLASS_REVIEW_MISS = 'exam-review-miss';
  var CLASS_REVIEW_HEAD = 'mono exam-review-head';
  var CLASS_REVIEW_LINE = 'exam-review-line';
  var CLASS_REVIEW_LABEL = 'exam-review-label';
  var CLASS_REVIEW_EXPLAIN = 'exam-review-explain';

  var TITLE_START = 'CCNA Practice Exam';
  var SUBTITLE_START = 'Timed mixed-topic assessment drawn from all challenge rooms.';
  var RULE_NO_FEEDBACK = 'No instant feedback, no explanations during the exam.';
  var BTN_START_LABEL = 'Start exam';
  var BTN_PREV_LABEL = 'Previous';
  var BTN_NEXT_LABEL = 'Next';
  var BTN_FLAG_LABEL = 'Flag';
  var BTN_FLAGGED_LABEL = 'Flagged';
  var BTN_SUBMIT_LABEL = 'Submit exam';
  var EMPTY_POOL_MSG = 'No eligible questions found for the exam.';
  var TITLE_RESULT = 'Exam result';
  var BTN_AGAIN_LABEL = 'Take another exam';
  var VERDICT_PASS = 'PASS';
  var VERDICT_FAIL = 'FAIL';
  var STATUS_RIGHT = 'Correct';
  var STATUS_WRONG = 'Wrong';
  var STATUS_EMPTY = 'Not answered';
  var NO_ANSWER_TEXT = 'No answer';

  // Single plain exam state object extended across parts
  var examState = {
    started: false,
    ownerEmail: '',
    currentIndex: 0,
    questions: [],
    answers: {},
    flags: {},
    endTime: null
  };

  var timerId = null;
  var hashListenerAttached = false;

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

  // Reads the active user's email for scoping the separate draft localStorage key.
  // Receives: nothing.
  // Returns: lowercase email string or DEFAULT_USER_KEY.
  function getCurrentUserEmail() {
    var me = null;

    if (typeof window !== 'undefined') {
      if (window.Store && typeof window.Store.get === 'function') {
        var state = window.Store.get();
        if (state && state.me) {
          me = state.me;
        }
      }
      if (!me && window.S && window.S.me) {
        me = window.S.me;
      }
    }

    if (typeof me === 'string' && me.trim()) {
      return me.trim().toLowerCase();
    }
    if (me && typeof me.email === 'string' && me.email.trim()) {
      return me.email.trim().toLowerCase();
    }
    return DEFAULT_USER_KEY;
  }

  // Builds the separate per-user localStorage key used for saving exam drafts.
  // Receives: nothing.
  // Returns: localStorage key string.
  function getDraftKey() {
    return DRAFT_KEY_PREFIX + getCurrentUserEmail();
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

  // Finds the { roomId, qId } reference for a given question object in the rooms list.
  // Receives: targetQ (question object).
  // Returns: { roomId, qId } object or null if not found.
  function getQuestionRef(targetQ) {
    var rooms = getAllRooms();

    for (var i = 0; i < rooms.length; i++) {
      var room = rooms[i];
      if (room && Array.isArray(room.qs)) {
        for (var j = 0; j < room.qs.length; j++) {
          if (room.qs[j] === targetQ) {
            var qId = j;
            if (targetQ.id !== undefined) {
              qId = targetQ.id;
            }
            return { roomId: room.id, qId: qId };
          }
        }
      }
    }

    return null;
  }

  // Looks up an eligible question object matching a saved { roomId, qId } reference.
  // Receives: ref ({ roomId, qId } object).
  // Returns: matching question object or null.
  function findQuestionByRef(ref) {
    if (!ref || ref.roomId === undefined || ref.qId === undefined) {
      return null;
    }

    var rooms = getAllRooms();
    for (var i = 0; i < rooms.length; i++) {
      var room = rooms[i];
      if (room && room.id === ref.roomId && Array.isArray(room.qs)) {
        for (var j = 0; j < room.qs.length; j++) {
          var q = room.qs[j];
          var qId = j;
          if (q && q.id !== undefined) {
            qId = q.id;
          }
          if (qId === ref.qId && isAllowedQuestion(q)) {
            return q;
          }
        }
      }
    }

    return null;
  }

  // Converts the active examState.questions array into serializable { roomId, qId } refs.
  // Receives: questions (array of question objects).
  // Returns: array of { roomId, qId } objects.
  function buildDraftRefs(questions) {
    var refs = [];
    for (var i = 0; i < questions.length; i++) {
      var ref = getQuestionRef(questions[i]);
      if (ref) {
        refs.push(ref);
      }
    }
    return refs;
  }

  // Restores an array of question objects from saved { roomId, qId } references.
  // Receives: refs (array of { roomId, qId } objects).
  // Returns: array of question objects, or null if invalid/incomplete.
  function restoreQuestionsFromRefs(refs) {
    if (!Array.isArray(refs) || refs.length === 0) {
      return null;
    }

    var questions = [];
    for (var i = 0; i < refs.length; i++) {
      var q = findQuestionByRef(refs[i]);
      if (!q) {
        return null;
      }
      questions.push(q);
    }

    return questions;
  }

  // Saves the current in-progress exam draft to localStorage under a per-user key.
  // Receives: nothing.
  // Returns: nothing.
  function saveDraft() {
    if (typeof localStorage === 'undefined' || !examState.started) {
      return;
    }

    var payload = {
      questionRefs: buildDraftRefs(examState.questions),
      currentIndex: examState.currentIndex,
      answers: examState.answers,
      flags: examState.flags,
      endTime: examState.endTime
    };

    try {
      localStorage.setItem(getDraftKey(), JSON.stringify(payload));
    } catch (e) {}
  }

  // Removes the saved in-progress exam draft for the active user from localStorage.
  // Receives: nothing.
  // Returns: nothing.
  function clearDraft() {
    if (typeof localStorage === 'undefined') {
      return;
    }

    try {
      localStorage.removeItem(getDraftKey());
    } catch (e) {}
  }

  // Loads and validates a saved exam draft for the active user from localStorage.
  // Receives: nothing.
  // Returns: restored draft object or null if none exists or data is invalid.
  function loadDraft() {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    var raw = null;
    try {
      raw = localStorage.getItem(getDraftKey());
    } catch (e) {
      return null;
    }

    if (!raw) {
      return null;
    }

    var parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return null;
    }

    if (!parsed || typeof parsed.endTime !== 'number') {
      return null;
    }

    var questions = restoreQuestionsFromRefs(parsed.questionRefs);
    if (!questions) {
      return null;
    }

    var safeIndex = 0;
    if (typeof parsed.currentIndex === 'number' && parsed.currentIndex >= 0 && parsed.currentIndex < questions.length) {
      safeIndex = parsed.currentIndex;
    }

    var safeAnswers = {};
    if (parsed.answers && typeof parsed.answers === 'object') {
      safeAnswers = parsed.answers;
    }

    var safeFlags = {};
    if (parsed.flags && typeof parsed.flags === 'object') {
      safeFlags = parsed.flags;
    }

    return {
      questions: questions,
      currentIndex: safeIndex,
      answers: safeAnswers,
      flags: safeFlags,
      endTime: parsed.endTime
    };
  }

  // Resets the in-memory examState object back to an idle state.
  // Receives: nothing.
  // Returns: nothing.
  function resetExamState() {
    examState.started = false;
    examState.ownerEmail = '';
    examState.currentIndex = 0;
    examState.questions = [];
    examState.answers = {};
    examState.flags = {};
    examState.endTime = null;
  }

  // Restores a saved draft from localStorage into examState when available.
  // Receives: nothing.
  // Returns: true if a draft was restored, otherwise false.
  function restoreDraftIntoState() {
    var draft = loadDraft();
    if (!draft) {
      return false;
    }

    examState.started = true;
    examState.ownerEmail = getCurrentUserEmail();
    examState.questions = draft.questions;
    examState.currentIndex = draft.currentIndex;
    examState.answers = draft.answers;
    examState.flags = draft.flags;
    examState.endTime = draft.endTime;
    return true;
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

  // Counts how many questions in the active exam currently have no answer.
  // Receives: nothing.
  // Returns: number of unanswered questions.
  function countUnansweredQuestions() {
    var unanswered = 0;
    for (var i = 0; i < examState.questions.length; i++) {
      if (!isQuestionAnswered(i)) {
        unanswered += 1;
      }
    }
    return unanswered;
  }

  // Computes whole remaining seconds until examState.endTime.
  // Receives: nothing.
  // Returns: non-negative integer number of seconds remaining.
  function getRemainingSeconds() {
    if (typeof examState.endTime !== 'number') {
      return 0;
    }

    var remainingMs = examState.endTime - Date.now();
    if (remainingMs <= 0) {
      return 0;
    }

    return Math.ceil(remainingMs / MS_PER_SECOND);
  }

  // Formats a non-negative integer into two digits with a leading zero when needed.
  // Receives: num (number).
  // Returns: two-character string.
  function padTwoDigits(num) {
    if (num < 10) {
      return '0' + num;
    }
    return String(num);
  }

  // Formats a count of seconds as 'mm:ss'.
  // Receives: totalSeconds (non-negative integer).
  // Returns: formatted timer string.
  function formatTime(totalSeconds) {
    var safeSeconds = totalSeconds;
    if (safeSeconds < 0) {
      safeSeconds = 0;
    }

    var mins = Math.floor(safeSeconds / SECONDS_PER_MINUTE);
    var secs = safeSeconds % SECONDS_PER_MINUTE;
    return padTwoDigits(mins) + ':' + padTwoDigits(secs);
  }

  // Checks whether the browser URL hash currently points to the exam route.
  // Receives: nothing.
  // Returns: true if on #exam (or when location is unavailable in unit tests), else false.
  function isExamRouteActive() {
    if (typeof window === 'undefined' || !window.location) {
      return true;
    }
    var hash = window.location.hash;
    if (!hash) {
      return true;
    }
    return hash.slice(1) === EXAM_ROUTE;
  }

  // Stops the active countdown interval if one is running.
  // Receives: nothing.
  // Returns: nothing.
  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  // Ensures leaving #exam clears the active interval so no stray timer keeps running.
  // Receives: nothing.
  // Returns: nothing.
  function ensureHashStopListener() {
    if (hashListenerAttached || typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
      return;
    }

    hashListenerAttached = true;
    window.addEventListener('hashchange', function () {
      if (!isExamRouteActive()) {
        stopTimer();
      }
    });
  }

  // Updates the visible countdown timer and triggers auto-submit when time reaches 0.
  // Receives: rootEl (exam container DOM element).
  // Returns: nothing.
  function updateTimerDisplay(rootEl) {
    var remaining = getRemainingSeconds();

    if (rootEl) {
      var timerEl = rootEl.querySelector('#' + ID_TIMER);
      if (timerEl) {
        timerEl.textContent = formatTime(remaining);
        if (remaining <= LOW_TIME_SECONDS) {
          timerEl.classList.add(CLASS_LOW_TIME);
        } else {
          timerEl.classList.remove(CLASS_LOW_TIME);
        }
      }
    }

    if (remaining <= 0) {
      stopTimer();
      submitExam(rootEl);
    }
  }

  // Starts a single 1-second countdown interval tied to rootEl and the #exam route.
  // Receives: rootEl (exam container DOM element).
  // Returns: nothing.
  function startTimer(rootEl) {
    stopTimer();
    ensureHashStopListener();
    updateTimerDisplay(rootEl);

    if (!examState.started) {
      return;
    }

    timerId = setInterval(function () {
      if (!examState.started || !isExamRouteActive()) {
        stopTimer();
        return;
      }
      if (rootEl && rootEl.isConnected === false) {
        stopTimer();
        return;
      }
      updateTimerDisplay(rootEl);
    }, TIMER_INTERVAL_MS);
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

  // Builds the full HTML for the active single-question exam screen with timer and Submit button.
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
    var remainingSeconds = getRemainingSeconds();

    var timerClass = CLASS_EXAM_TIMER;
    if (remainingSeconds <= LOW_TIME_SECONDS) {
      timerClass += ' ' + CLASS_LOW_TIME;
    }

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
          '<div class="' + CLASS_EXAM_TOP_RIGHT + '">' +
            '<span id="' + ID_TIMER + '" class="' + timerClass + '" aria-label="Time remaining">' + escapeHtml(formatTime(remainingSeconds)) + '</span>' +
            '<button type="button" id="' + ID_FLAG_BTN + '" class="' + flagClass + '" aria-pressed="' + flagPressed + '">' +
              escapeHtml(flagLabel) +
            '</button>' +
          '</div>' +
        '</div>' +
        buildExhibitHtml(q) +
        '<div class="' + CLASS_EXAM_QUESTION + '">' + escapeHtml(q.q) + '</div>' +
        buildAnswerAreaHtml(q, index) +
        '<div class="' + CLASS_EXAM_NAV + '">' +
          '<div class="' + CLASS_EXAM_NAV_STEP + '">' +
            '<button type="button" id="' + ID_PREV_BTN + '" class="btn g"' + prevDisabled + '>' + escapeHtml(BTN_PREV_LABEL) + '</button>' +
            '<button type="button" id="' + ID_NEXT_BTN + '" class="btn g"' + nextDisabled + '>' + escapeHtml(BTN_NEXT_LABEL) + '</button>' +
          '</div>' +
          '<button type="button" id="' + ID_SUBMIT_BTN + '" class="' + CLASS_EXAM_SUBMIT_BTN + '">' + escapeHtml(BTN_SUBMIT_LABEL) + '</button>' +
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

  // Saves the selected MCQ option index into examState.answers, persists draft, and updates UI.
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
    saveDraft();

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

  // Saves the typed text answer into examState.answers, persists draft, and updates palette state.
  // Receives: rootEl (exam container), inputEl (text input element).
  // Returns: nothing.
  function handleTextInput(rootEl, inputEl) {
    var qIndex = examState.currentIndex;
    examState.answers[qIndex] = inputEl.value;
    saveDraft();
    updatePaletteButtonState(rootEl, qIndex);
  }

  // Toggles the flagged state for the current question and persists the draft.
  // Receives: rootEl (exam container), flagBtn (flag toggle button element).
  // Returns: nothing.
  function handleFlagToggle(rootEl, flagBtn) {
    var qIndex = examState.currentIndex;
    var nextFlagged = !isQuestionFlagged(qIndex);
    examState.flags[qIndex] = nextFlagged;
    saveDraft();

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

  // Navigates to a valid question index, persists the draft, and re-renders the screen.
  // Receives: rootEl (exam container), targetIndex (0-based question index).
  // Returns: nothing.
  function goToQuestion(rootEl, targetIndex) {
    if (targetIndex < 0 || targetIndex >= examState.questions.length) {
      return;
    }

    examState.currentIndex = targetIndex;
    saveDraft();
    renderExam(rootEl);
  }

  // Asks the student to confirm manual submission, showing the number of unanswered questions.
  // Receives: nothing.
  // Returns: true if confirmed, otherwise false.
  function confirmSubmit() {
    var unanswered = countUnansweredQuestions();
    var message = '';

    if (unanswered === 0) {
      message = 'All questions are answered. Submit exam now?';
    } else if (unanswered === 1) {
      message = 'You have 1 unanswered question. Submit exam now?';
    } else {
      message = 'You have ' + unanswered + ' unanswered questions. Submit exam now?';
    }

    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      return window.confirm(message);
    }
    return true;
  }

  // Builds the current date and time as 'YYYY-MM-DD HH:mm' for the saved attempt.
  // Receives: nothing.
  // Returns: date string.
  function formatNow() {
    var d = new Date();
    return (
      d.getFullYear() + '-' + padTwoDigits(d.getMonth() + 1) + '-' + padTwoDigits(d.getDate()) +
      ' ' + padTwoDigits(d.getHours()) + ':' + padTwoDigits(d.getMinutes())
    );
  }

  // Reads the logged-in user's email exactly as the Store keeps it (no lowercase).
  // Receives: nothing.
  // Returns: email string used as the key inside S.exams.
  function getStoreEmail() {
    var state = null;
    if (window.Store && typeof window.Store.get === 'function') {
      state = window.Store.get();
    }

    var me = null;
    if (state) {
      me = state.me;
    }

    if (typeof me === 'string' && me) {
      return me;
    }
    if (me && typeof me.email === 'string' && me.email) {
      return me.email;
    }
    return getCurrentUserEmail();
  }

  // Counts how many seconds the student used (never below 0).
  // Receives: nothing.
  // Returns: whole seconds used.
  function getSecondsUsed() {
    var allowed = DURATION_MIN * SECONDS_PER_MINUTE;
    var used = allowed - getRemainingSeconds();
    if (used < 0) {
      used = 0;
    }
    return used;
  }

  // Grades ONE answered question with the same check function the rooms use.
  // Receives: q (question object), answer (option index for mcq, text for text).
  // Returns: true if the answer is correct, otherwise false.
  function isAnswerCorrect(q, answer) {
    var handler = null;
    if (window.QuestionTypes && typeof window.QuestionTypes.get === 'function') {
      handler = window.QuestionTypes.get(getQuestionType(q));
    }

    if (handler && typeof handler.check === 'function') {
      return Boolean(handler.check(q, answer));
    }

    if (getQuestionType(q) === TYPE_MCQ) {
      return answer === q.correct;
    }
    return false;
  }

  // Grades the whole exam. Gives NO room points and does not change the rooms.
  // Receives: nothing (reads examState).
  // Returns: result object { correct, total, percent, passed, secs, items }.
  function gradeExam() {
    var items = [];
    var correct = 0;
    var total = examState.questions.length;

    for (var i = 0; i < total; i++) {
      var q = examState.questions[i];
      var answered = isQuestionAnswered(i);
      var ok = false;

      if (answered) {
        ok = isAnswerCorrect(q, examState.answers[i]);
      }
      if (ok) {
        correct += 1;
      }

      items.push({ q: q, answer: examState.answers[i], answered: answered, ok: ok });
    }

    var percent = 0;
    if (total > 0) {
      percent = Math.round(correct * 100 / total);
    }

    var passed = false;
    if (total > 0 && correct * 100 >= PASS_PERCENT * total) {
      passed = true;
    }

    return {
      correct: correct,
      total: total,
      percent: percent,
      passed: passed,
      secs: getSecondsUsed(),
      items: items
    };
  }

  // Saves the attempt in S.exams[email] as { date, correct, total, secs } (see CONTRACT.md).
  // Receives: result (object returned by gradeExam).
  // Returns: nothing.
  function saveAttempt(result) {
    if (result.total === 0) {
      return;
    }
    if (!window.Store || typeof window.Store.get !== 'function') {
      return;
    }

    var state = window.Store.get();
    if (!state) {
      return;
    }

    if (!state.exams) {
      state.exams = {};
    }

    var email = getStoreEmail();
    if (!state.exams[email]) {
      state.exams[email] = [];
    }

    state.exams[email].push({
      date: formatNow(),
      correct: result.correct,
      total: result.total,
      secs: result.secs
    });
    window.Store.save();
  }

  // Builds 'B. option text' for one option of an mcq question.
  // Receives: q (question object), index (0-based option index).
  // Returns: label string, or '' if the index is not valid.
  function getOptionLabel(q, index) {
    if (typeof index !== 'number') {
      return '';
    }

    var text = '';
    if (q && Array.isArray(q.options) && q.options[index] !== undefined) {
      text = q.options[index];
    }
    return getOptionLetter(index) + '. ' + text;
  }

  // Builds the text that shows what the student answered.
  // Receives: q (question object), answer (saved answer), answered (true/false).
  // Returns: display string.
  function getAnswerText(q, answer, answered) {
    if (!answered) {
      return NO_ANSWER_TEXT;
    }
    if (getQuestionType(q) === TYPE_MCQ) {
      return getOptionLabel(q, answer);
    }
    return String(answer);
  }

  // Builds the text that shows the right answer(s) of a question.
  // Receives: q (question object).
  // Returns: display string (text answers are joined with ' / ').
  function getCorrectText(q) {
    if (getQuestionType(q) === TYPE_MCQ) {
      return getOptionLabel(q, q.correct);
    }

    var raw = '';
    if (q && q.a !== undefined && q.a !== null) {
      raw = String(q.a);
    }

    var parts = raw.split(';');
    var clean = [];
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].trim();
      if (part) {
        clean.push(part);
      }
    }
    return clean.join(' / ');
  }

  // Builds one labeled line (label above, text below) inside a review item.
  // Receives: label (string), text (string).
  // Returns: HTML string.
  function buildReviewLineHtml(label, text) {
    return (
      '<div class="' + CLASS_REVIEW_LINE + '">' +
        '<span class="' + CLASS_REVIEW_LABEL + '">' + escapeHtml(label) + '</span>' +
        escapeHtml(text) +
      '</div>'
    );
  }

  // Builds the review block for one question: your answer, the right answer, the explanation.
  // Receives: item ({ q, answer, answered, ok }), index (0-based question index).
  // Returns: HTML string.
  function buildReviewItemHtml(item, index) {
    var q = item.q;
    var className = CLASS_REVIEW_ITEM;
    var status = STATUS_WRONG;

    if (item.ok) {
      className += ' ' + CLASS_REVIEW_RIGHT;
      status = STATUS_RIGHT;
    } else {
      className += ' ' + CLASS_REVIEW_MISS;
      if (!item.answered) {
        status = STATUS_EMPTY;
      }
    }

    var html =
      '<article class="' + className + '">' +
        '<div class="' + CLASS_REVIEW_HEAD + '">' + escapeHtml('Question ' + (index + 1) + ' - ' + status) + '</div>' +
        buildExhibitHtml(q) +
        '<div class="' + CLASS_EXAM_QUESTION + '">' + escapeHtml(q.q) + '</div>' +
        buildReviewLineHtml('Your answer', getAnswerText(q, item.answer, item.answered));

    if (!item.ok) {
      html += buildReviewLineHtml('Correct answer', getCorrectText(q));
    }
    if (q.explain) {
      html += '<div class="' + CLASS_REVIEW_EXPLAIN + '">' + escapeHtml(q.explain) + '</div>';
    }

    return html + '</article>';
  }

  // Builds the review list for all questions of the exam.
  // Receives: items (array of graded items).
  // Returns: HTML string.
  function buildReviewListHtml(items) {
    var html = '';
    for (var i = 0; i < items.length; i++) {
      html += buildReviewItemHtml(items[i], i);
    }
    return '<div class="' + CLASS_REVIEW + '">' + html + '</div>';
  }

  // Builds the result screen: PASS/FAIL, score, percent, time used, button, and the review.
  // Receives: result (object returned by gradeExam).
  // Returns: HTML string.
  function buildResultScreenHtml(result) {
    var verdict = VERDICT_FAIL;
    var verdictClass = CLASS_VERDICT + ' ' + CLASS_VERDICT_FAIL;
    if (result.passed) {
      verdict = VERDICT_PASS;
      verdictClass = CLASS_VERDICT + ' ' + CLASS_VERDICT_PASS;
    }

    var statsHtml =
      buildStatBoxHtml('Score', result.correct + ' / ' + result.total) +
      buildStatBoxHtml('Percent', result.percent + '%') +
      buildStatBoxHtml('Time used', formatTime(result.secs));

    return (
      '<section class="' + CLASS_EXAM_CARD + '">' +
        '<div class="mono">' + escapeHtml(TITLE_RESULT) + '</div>' +
        '<h2 class="' + verdictClass + '">' + escapeHtml(verdict) + '</h2>' +
        '<p class="' + CLASS_EXAM_SUBTITLE + '">' + escapeHtml('Pass mark: ' + PASS_PERCENT + '%') + '</p>' +
        '<div class="' + CLASS_EXAM_STATS + '">' + statsHtml + '</div>' +
        '<div class="' + CLASS_EXAM_ACTIONS + '">' +
          '<button type="button" class="' + CLASS_EXAM_BTN + '" id="' + ID_AGAIN_BTN + '">' + escapeHtml(BTN_AGAIN_LABEL) + '</button>' +
        '</div>' +
        buildReviewListHtml(result.items) +
      '</section>'
    );
  }

  // Attaches the 'Take another exam' button, which goes back to the start screen.
  // Receives: rootEl (exam container).
  // Returns: nothing.
  function attachResultHandlers(rootEl) {
    var againBtn = rootEl.querySelector('#' + ID_AGAIN_BTN);
    if (!againBtn) {
      return;
    }

    againBtn.addEventListener('click', function () {
      renderExam(rootEl);
    });
  }

  // Shows the result screen and scrolls to the top of the page.
  // Receives: rootEl (exam container), result (object returned by gradeExam).
  // Returns: nothing.
  function showResult(rootEl, result) {
    rootEl.innerHTML = buildResultScreenHtml(result);
    attachResultHandlers(rootEl);

    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  }

  // Grades the exam, saves the attempt, clears the draft, and shows the result screen.
  // Receives: rootEl (optional exam container DOM element).
  // Returns: nothing.
  function submitExam(rootEl) {
    stopTimer();

    if (!examState.started) {
      return;
    }

    var result = gradeExam();
    saveAttempt(result);
    clearDraft();
    resetExamState();

    var targetEl = rootEl;
    if (!targetEl && typeof document !== 'undefined') {
      targetEl = document.getElementById(ID_EXAM_ROOT);
    }
    if (targetEl) {
      showResult(targetEl, result);
    }
  }

  // Attaches listeners for MCQ choices, text input, Flag, Prev/Next, Submit, and palette buttons.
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

    var submitBtn = rootEl.querySelector('#' + ID_SUBMIT_BTN);
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        if (confirmSubmit()) {
          submitExam(rootEl);
        }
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

  // Starts a new exam session with an end timestamp, saves the initial draft, and renders.
  // Receives: rootEl (DOM element hosting the exam view).
  // Returns: nothing.
  function startExam(rootEl) {
    examState.questions = pickQuestions(QUESTION_COUNT);
    examState.ownerEmail = getCurrentUserEmail();
    examState.currentIndex = 0;
    examState.answers = {};
    examState.flags = {};
    examState.endTime = Date.now() + DURATION_MIN * SECONDS_PER_MINUTE * MS_PER_SECOND;
    examState.started = true;

    saveDraft();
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

  // Renders the start screen, restored/active question screen, or auto-submits expired drafts.
  // Receives: rootEl (main container DOM element passed by the router).
  // Returns: nothing.
  function renderExam(rootEl) {
    if (!rootEl) {
      return;
    }

    var activeUser = getCurrentUserEmail();
    if (examState.started && examState.ownerEmail !== activeUser) {
      stopTimer();
      resetExamState();
    }

    if (!examState.started) {
      restoreDraftIntoState();
    }

    if (examState.started) {
      if (getRemainingSeconds() <= 0) {
        submitExam(rootEl);
        return;
      }

      rootEl.innerHTML = buildQuestionScreenHtml();
      attachQuestionHandlers(rootEl);
      startTimer(rootEl);
      return;
    }

    stopTimer();
    rootEl.innerHTML = buildStartScreenHtml();
    attachStartHandler(rootEl);
  }

  // Expose public Exam API for the router and console testing
  if (typeof window !== 'undefined') {
    window.Exam = {
      render: renderExam,
      pickQuestions: pickQuestions,
      submitExam: submitExam
    };
  }
})();
