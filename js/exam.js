// Timed exam mode and scoring engine (Part B - Skeleton)

(function () {
  'use strict';

  // Named constants for exam rules, question types, IDs, CSS classes, and labels
  var QUESTION_COUNT = 30;
  var DURATION_MIN = 45;
  var PASS_PERCENT = 80;

  var TYPE_TEXT = 'text';
  var TYPE_MCQ = 'mcq';

  var ID_START_BTN = 'exam-start-btn';
  var CLASS_EXAM_CARD = 'card exam-card';
  var CLASS_EXAM_SUBTITLE = 'text-mut exam-subtitle';
  var CLASS_EXAM_STATS = 'exam-stats';
  var CLASS_EXAM_STAT = 'exam-stat';
  var CLASS_EXAM_STAT_LABEL = 'mono exam-stat-label';
  var CLASS_EXAM_STAT_VALUE = 'exam-stat-value';
  var CLASS_EXAM_RULES = 'exam-rules';
  var CLASS_EXAM_ACTIONS = 'exam-actions';
  var CLASS_EXAM_BTN = 'btn exam-start-btn';
  var CLASS_EXAM_STATUS = 'exam-status';

  var TITLE_START = 'CCNA Practice Exam';
  var SUBTITLE_START = 'Timed mixed-topic assessment drawn from all challenge rooms.';
  var RULE_NO_FEEDBACK = 'No instant feedback, no explanations during the exam.';
  var BTN_START_LABEL = 'Start exam';

  // Single plain exam state object extended by later parts (answers, flags, endTime)
  var examState = {
    started: false,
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

  // Checks whether a question is eligible for exam mode ('mcq' or 'text' only).
  // Receives: q (question object).
  // Returns: true if q is 'mcq' or 'text', otherwise false.
  function isAllowedQuestion(q) {
    if (!q || typeof q !== 'object') {
      return false;
    }

    var qType = TYPE_TEXT;
    if (q.type) {
      qType = q.type;
    }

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

  // Builds the placeholder HTML shown right after the exam starts.
  // Receives: pickedCount (number of picked questions).
  // Returns: placeholder HTML string.
  function buildStartedPlaceholderHtml(pickedCount) {
    var statusText = 'Exam started: ' + pickedCount + ' questions picked';
    return (
      '<section class="' + CLASS_EXAM_CARD + '">' +
        '<div class="mono">Exam In Progress</div>' +
        '<p class="' + CLASS_EXAM_STATUS + '">' + escapeHtml(statusText) + '</p>' +
      '</section>'
    );
  }

  // Starts a new exam session by picking questions into examState and re-rendering.
  // Receives: rootEl (DOM element hosting the exam view).
  // Returns: nothing.
  function startExam(rootEl) {
    examState.questions = pickQuestions(QUESTION_COUNT);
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

  // Renders the exam start screen or the started placeholder screen into rootEl.
  // Receives: rootEl (main container DOM element passed by the router).
  // Returns: nothing.
  function renderExam(rootEl) {
    if (!rootEl) {
      return;
    }

    if (examState.started) {
      rootEl.innerHTML = buildStartedPlaceholderHtml(examState.questions.length);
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
