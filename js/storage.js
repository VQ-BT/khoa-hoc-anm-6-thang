/* =========================================================
   localStorage Persistence Helper
   Stores completed lessons, quiz answers, lab checklist,
   personal notes, theme preference, and last visited lesson.
   ========================================================= */

(function (global) {
  'use strict';

  var KEYS = {
    theme: 'anm6m_theme',
    completed: 'anm6m_completed_lessons',
    quiz: 'anm6m_quiz_answers',
    labSteps: 'anm6m_lab_steps',
    notes: 'anm6m_lesson_notes',
    questions: 'anm6m_lesson_questions',
    lastLesson: 'anm6m_last_lesson',
    expandedWeeks: 'anm6m_expanded_weeks'
  };

  function safeRead(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  var Storage = {
    getTheme: function () {
      try {
        return localStorage.getItem(KEYS.theme) || null;
      } catch (e) {
        return null;
      }
    },

    setTheme: function (theme) {
      try {
        localStorage.setItem(KEYS.theme, theme);
      } catch (e) { /* ignore quota errors */ }
    },

    getCompletedMap: function () {
      return safeRead(KEYS.completed, {});
    },

    isLessonCompleted: function (lessonId) {
      var map = this.getCompletedMap();
      return Boolean(map[lessonId]);
    },

    setLessonCompleted: function (lessonId, done) {
      var map = this.getCompletedMap();
      if (done) {
        map[lessonId] = new Date().toISOString();
      } else {
        delete map[lessonId];
      }
      safeWrite(KEYS.completed, map);
      return map;
    },

    getQuizAnswers: function (lessonId) {
      var all = safeRead(KEYS.quiz, {});
      return all[lessonId] || {};
    },

    saveQuizAnswer: function (lessonId, questionIndex, optionKey) {
      var all = safeRead(KEYS.quiz, {});
      if (!all[lessonId]) all[lessonId] = {};
      all[lessonId][questionIndex] = optionKey;
      safeWrite(KEYS.quiz, all);
      return all[lessonId];
    },

    resetQuizAnswers: function (lessonId) {
      var all = safeRead(KEYS.quiz, {});
      delete all[lessonId];
      safeWrite(KEYS.quiz, all);
    },

    getLabSteps: function (lessonId) {
      var all = safeRead(KEYS.labSteps, {});
      return all[lessonId] || {};
    },

    setLabStep: function (lessonId, stepId, checked) {
      var all = safeRead(KEYS.labSteps, {});
      if (!all[lessonId]) all[lessonId] = {};
      if (checked) {
        all[lessonId][stepId] = true;
      } else {
        delete all[lessonId][stepId];
      }
      safeWrite(KEYS.labSteps, all);
      return all[lessonId];
    },

    getNote: function (lessonId) {
      var all = safeRead(KEYS.notes, {});
      var entry = all[lessonId];
      if (!entry) return { text: '', updatedAt: null };
      if (typeof entry === 'string') return { text: entry, updatedAt: null };
      return entry;
    },

    saveNote: function (lessonId, text) {
      var all = safeRead(KEYS.notes, {});
      var updatedAt = new Date().toISOString();
      all[lessonId] = { text: text, updatedAt: updatedAt };
      safeWrite(KEYS.notes, all);
      return all[lessonId];
    },

    getQuestionDraft: function (lessonId) {
      var all = safeRead(KEYS.questions, {});
      return all[lessonId] || '';
    },

    saveQuestionDraft: function (lessonId, text) {
      var all = safeRead(KEYS.questions, {});
      if (text) {
        all[lessonId] = text;
      } else {
        delete all[lessonId];
      }
      safeWrite(KEYS.questions, all);
    },

    getLastLessonId: function () {
      return safeRead(KEYS.lastLesson, null);
    },

    setLastLessonId: function (lessonId) {
      safeWrite(KEYS.lastLesson, lessonId);
    },

    getExpandedWeeks: function () {
      return safeRead(KEYS.expandedWeeks, { 'week-01': true });
    },

    setExpandedWeeks: function (map) {
      safeWrite(KEYS.expandedWeeks, map);
    },

    getNotesCount: function () {
      var all = safeRead(KEYS.notes, {});
      return Object.keys(all).filter(function (k) {
        var entry = all[k];
        var txt = typeof entry === 'string' ? entry : (entry && entry.text) || '';
        return txt.trim().length > 0;
      }).length;
    }
  };

  global.CourseStorage = Storage;
})(window);
