/* =========================================================
   Main Application Logic
   Reads roadmap and lessons dynamically from /content/.
   No lesson content is hardcoded in JavaScript.
   ========================================================= */

(function () {
  'use strict';

  var Storage = window.CourseStorage;
  var Md = window.MarkdownRenderer;
  var Parser = window.LessonParser;

  var state = {
    roadmap: null,
    flatLessons: [],
    lessonMap: {},
    markdownCache: {},
    activeView: 'dashboard', // 'dashboard' | 'lesson'
    activeLessonId: null,
    activeTab: 'lecture', // 'lecture' | 'quiz' | 'lab'
    selectedMonthFilter: 'all',
    searchQuery: '',
    notesOpen: true,
    expandedWeeks: Storage.getExpandedWeeks()
  };

  var els = {};

  var QUICK_QUESTIONS = [
    'Giải thích lại bài này bằng một ví dụ đời thường thật dễ hiểu.',
    'Tóm tắt 3 ý quan trọng nhất tôi cần nhớ sau bài học này.',
    'Cho tôi 1 tình huống thực tế khi đi làm SOC / IT gặp kiến thức này.',
    'Hỏi lại tôi 3 câu hỏi ngắn để kiểm tra xem tôi đã hiểu bản chất chưa.'
  ];

  function cacheElements() {
    els.sidebar = document.getElementById('sidebar');
    els.sidebarBackdrop = document.getElementById('sidebar-backdrop');
    els.sidebarCloseBtn = document.getElementById('sidebar-close-btn');
    els.menuToggleBtn = document.getElementById('menu-toggle-btn');
    els.sidebarTitle = document.getElementById('sidebar-course-title');
    els.sidebarProgressPct = document.getElementById('sidebar-progress-pct');
    els.sidebarProgressFill = document.getElementById('sidebar-progress-fill');
    els.sidebarProgressWrap = document.getElementById('sidebar-progress-bar-wrap');
    els.sidebarProgressSub = document.getElementById('sidebar-progress-sub');
    els.navDashboardBtn = document.getElementById('nav-dashboard-btn');
    els.sidebarSearch = document.getElementById('sidebar-search');
    els.sidebarTree = document.getElementById('sidebar-tree');
    els.topbarBreadcrumb = document.getElementById('topbar-breadcrumb');
    els.notesToggleBtn = document.getElementById('notes-toggle-btn');
    els.themeToggleBtn = document.getElementById('theme-toggle-btn');
    els.contentRoot = document.getElementById('content-root');
    els.toastContainer = document.getElementById('toast-container');
  }

  /* ---------- Utilities ---------- */
  function normalizeVi(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  function showToast(message, type) {
    var toast = document.createElement('div');
    toast.className = 'toast' + (type === 'success' ? ' toast-success' : '');
    toast.textContent = message;
    els.toastContainer.appendChild(toast);
    requestAnimationFrame(function () {
      toast.classList.add('is-visible');
    });
    setTimeout(function () {
      toast.classList.remove('is-visible');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 240);
    }, 2400);
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error('copy_failed'));
      } catch (err) {
        reject(err);
      }
    });
  }

  function formatTimeVi(isoString) {
    if (!isoString) return '';
    try {
      var d = new Date(isoString);
      return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  }

  function checkIconSvg(size) {
    var s = size || 12;
    return (
      '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<polyline points="20 6 9 17 4 12"></polyline>' +
      '</svg>'
    );
  }

  function chevronIconSvg() {
    return (
      '<svg class="chevron-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<polyline points="9 18 15 12 9 6"></polyline>' +
      '</svg>'
    );
  }

  /* ---------- Data Helpers ---------- */
  function indexRoadmap(roadmap) {
    var flat = [];
    var map = {};
    roadmap.months.forEach(function (month) {
      month.weeks.forEach(function (week) {
        week.lessons.forEach(function (lesson) {
          var enriched = {
            id: lesson.id,
            day: lesson.day,
            title: lesson.title,
            duration: lesson.duration || '45 phút',
            file: lesson.file || '',
            status: lesson.status || 'upcoming',
            weekId: week.id,
            weekNumber: week.number,
            weekTitle: week.title,
            monthId: month.id,
            monthNumber: month.number,
            monthTitle: month.title
          };
          flat.push(enriched);
          map[enriched.id] = enriched;
        });
      });
    });
    state.flatLessons = flat;
    state.lessonMap = map;
  }

  function computeStats() {
    var completedMap = Storage.getCompletedMap();
    var total = state.flatLessons.length;
    var readyLessons = state.flatLessons.filter(function (l) { return l.status === 'ready'; });
    var completedCount = state.flatLessons.filter(function (l) { return Boolean(completedMap[l.id]); }).length;
    var completedReadyCount = readyLessons.filter(function (l) { return Boolean(completedMap[l.id]); }).length;
    var pct = total > 0 ? Math.round((completedCount / total) * 100) : 0;
    var readyPct = readyLessons.length > 0 ? Math.round((completedReadyCount / readyLessons.length) * 100) : 0;

    var nextLesson = readyLessons.find(function (l) { return !completedMap[l.id]; }) || readyLessons[0] || state.flatLessons[0] || null;
    var lastId = Storage.getLastLessonId();
    var continueLesson = (lastId && state.lessonMap[lastId] && state.lessonMap[lastId].status === 'ready' && !completedMap[lastId])
      ? state.lessonMap[lastId]
      : nextLesson;

    return {
      total: total,
      readyCount: readyLessons.length,
      completedCount: completedCount,
      completedReadyCount: completedReadyCount,
      pct: pct,
      readyPct: readyPct,
      notesCount: Storage.getNotesCount(),
      nextLesson: continueLesson
    };
  }

  function getAdjacentLessons(lessonId) {
    var idx = state.flatLessons.findIndex(function (l) { return l.id === lessonId; });
    return {
      prev: idx > 0 ? state.flatLessons[idx - 1] : null,
      next: idx >= 0 && idx < state.flatLessons.length - 1 ? state.flatLessons[idx + 1] : null
    };
  }

  /* ---------- Sidebar Drawer Control (iPad / Mobile) ---------- */
  function openSidebar() {
    els.sidebar.classList.add('is-open');
    els.sidebarBackdrop.classList.add('is-visible');
    els.menuToggleBtn.setAttribute('aria-expanded', 'true');
  }

  function closeSidebar() {
    els.sidebar.classList.remove('is-open');
    els.sidebarBackdrop.classList.remove('is-visible');
    els.menuToggleBtn.setAttribute('aria-expanded', 'false');
  }

  /* ---------- Theme Toggle ---------- */
  function toggleTheme() {
    var current = document.documentElement.getAttribute('data-theme') || 'light';
    var next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    Storage.setTheme(next);
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', next === 'dark' ? '#11161D' : '#0D7A72');
  }

  /* ---------- Sidebar Rendering ---------- */
  function renderSidebarProgress() {
    var stats = computeStats();
    els.sidebarProgressPct.textContent = stats.pct + '%';
    els.sidebarProgressFill.style.width = stats.pct + '%';
    els.sidebarProgressFill.classList.toggle('is-complete', stats.pct === 100 && stats.total > 0);
    els.sidebarProgressWrap.setAttribute('aria-valuenow', String(stats.pct));
    els.sidebarProgressSub.textContent = stats.completedCount + '/' + stats.total + ' bài hoàn thành (' + stats.readyCount + ' bài sẵn sàng)';
  }

  function renderSidebarTree() {
    var completedMap = Storage.getCompletedMap();
    var q = normalizeVi(state.searchQuery.trim());
    var html = [];
    var hasMatches = false;

    els.navDashboardBtn.classList.toggle('is-active', state.activeView === 'dashboard');

    state.roadmap.months.forEach(function (month) {
      var monthWeeksHtml = [];
      month.weeks.forEach(function (week) {
        var weekText = normalizeVi('tuần ' + week.number + ' ' + week.title + ' ' + (week.goal || ''));
        var matchingLessons = week.lessons.filter(function (lesson) {
          if (!q) return true;
          var lessonText = normalizeVi('ngày ' + lesson.day + ' ' + lesson.title);
          return weekText.includes(q) || lessonText.includes(q);
        });

        if (q && matchingLessons.length === 0) return;

        hasMatches = true;
        var doneInWeek = week.lessons.filter(function (l) { return Boolean(completedMap[l.id]); }).length;
        var isOpen = Boolean(q) || Boolean(state.expandedWeeks[week.id]);

        var lessonsHtml = matchingLessons.map(function (lesson) {
          var isDone = Boolean(completedMap[lesson.id]);
          var isActive = state.activeView === 'lesson' && state.activeLessonId === lesson.id;
          var isUpcoming = lesson.status !== 'ready';
          var dotClass = 'lesson-status-dot' + (isDone ? ' is-done' : (isUpcoming ? ' is-upcoming' : ''));

          return (
            '<a href="#/lesson/' + encodeURIComponent(lesson.id) + '" class="sidebar-lesson-link' +
              (isActive ? ' is-active' : '') + (isUpcoming ? ' is-upcoming' : '') +
              '" data-lesson-id="' + Md.escapeHtml(lesson.id) + '">' +
              '<span class="' + dotClass + '" aria-label="' + (isDone ? 'Đã hoàn thành' : 'Chưa hoàn thành') + '">' +
                (isDone ? checkIconSvg(11) : '') +
              '</span>' +
              '<span class="sidebar-lesson-text">' +
                '<span class="sidebar-lesson-day">Ngày ' + lesson.day + (isUpcoming ? ' · Sắp có' : ' · ' + Md.escapeHtml(lesson.duration || '45 phút')) + '</span>' +
                Md.escapeHtml(lesson.title) +
              '</span>' +
            '</a>'
          );
        }).join('');

        monthWeeksHtml.push(
          '<div class="sidebar-week' + (isOpen ? ' is-open' : '') + '" data-week-id="' + Md.escapeHtml(week.id) + '">' +
            '<button type="button" class="sidebar-week-btn" data-toggle-week="' + Md.escapeHtml(week.id) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
              '<span class="sidebar-week-title">' +
                chevronIconSvg() +
                '<span>Tuần ' + week.number + ': ' + Md.escapeHtml(week.title) + '</span>' +
              '</span>' +
              '<span class="sidebar-week-meta">' + doneInWeek + '/' + week.lessons.length + '</span>' +
            '</button>' +
            '<div class="sidebar-lessons">' + lessonsHtml + '</div>' +
          '</div>'
        );
      });

      if (monthWeeksHtml.length > 0) {
        html.push(
          '<div class="sidebar-month-group">' +
            '<div class="sidebar-month-label">Tháng ' + month.number + ' · ' + Md.escapeHtml(month.title) + '</div>' +
            monthWeeksHtml.join('') +
          '</div>'
        );
      }
    });

    if (!hasMatches) {
      els.sidebarTree.innerHTML = '<div class="sidebar-empty-search">Không tìm thấy bài học phù hợp với "' + Md.escapeHtml(state.searchQuery) + '".</div>';
    } else {
      els.sidebarTree.innerHTML = html.join('');
    }
  }

  function refreshSidebar() {
    renderSidebarProgress();
    renderSidebarTree();
  }

  /* ---------- Topbar Rendering ---------- */
  function renderTopbar() {
    if (state.activeView === 'dashboard') {
      els.topbarBreadcrumb.innerHTML = '<span class="breadcrumb-current">Tổng quan lộ trình</span>';
      els.notesToggleBtn.hidden = true;
      return;
    }

    var lesson = state.lessonMap[state.activeLessonId];
    if (!lesson) {
      els.topbarBreadcrumb.innerHTML = '<a href="#/">Tổng quan</a> <span>/</span> <span class="breadcrumb-current">Bài học</span>';
      els.notesToggleBtn.hidden = true;
      return;
    }

    els.topbarBreadcrumb.innerHTML =
      '<a href="#/">Tổng quan</a>' +
      ' <span aria-hidden="true">/</span> ' +
      '<span class="breadcrumb-current">Tuần ' + lesson.weekNumber + ' · Ngày ' + lesson.day + ' — ' + Md.escapeHtml(lesson.title) + '</span>';

    els.notesToggleBtn.hidden = lesson.status !== 'ready';
    els.notesToggleBtn.classList.toggle('is-active', state.notesOpen);
  }

  /* ---------- Dashboard View ---------- */
  function renderDashboard() {
    state.activeView = 'dashboard';
    state.activeLessonId = null;
    refreshSidebar();
    renderTopbar();

    var stats = computeStats();
    var completedMap = Storage.getCompletedMap();
    var nextLesson = stats.nextLesson;

    var monthTabsHtml =
      '<button type="button" class="month-tab-btn' + (state.selectedMonthFilter === 'all' ? ' is-active' : '') + '" data-month-filter="all">Tất cả 6 tháng</button>' +
      state.roadmap.months.map(function (m) {
        return '<button type="button" class="month-tab-btn' + (state.selectedMonthFilter === m.id ? ' is-active' : '') + '" data-month-filter="' + Md.escapeHtml(m.id) + '">Tháng ' + m.number + '</button>';
      }).join('');

    var monthsToShow = state.selectedMonthFilter === 'all'
      ? state.roadmap.months
      : state.roadmap.months.filter(function (m) { return m.id === state.selectedMonthFilter; });

    var roadmapHtml = monthsToShow.map(function (month) {
      var weeksHtml = month.weeks.map(function (week) {
        var doneCount = week.lessons.filter(function (l) { return Boolean(completedMap[l.id]); }).length;
        var allDone = doneCount === week.lessons.length && week.lessons.length > 0;

        var lessonsListHtml = week.lessons.map(function (lesson) {
          var isDone = Boolean(completedMap[lesson.id]);
          var isUpcoming = lesson.status !== 'ready';
          var dotClass = 'lesson-status-dot' + (isDone ? ' is-done' : (isUpcoming ? ' is-upcoming' : ''));
          return (
            '<li>' +
              '<a href="#/lesson/' + encodeURIComponent(lesson.id) + '" class="week-lesson-row' + (isUpcoming ? ' is-upcoming' : '') + '">' +
                '<span class="week-lesson-row-left">' +
                  '<span class="' + dotClass + '">' + (isDone ? checkIconSvg(11) : '') + '</span>' +
                  '<span class="week-lesson-row-title">Ngày ' + lesson.day + ': ' + Md.escapeHtml(lesson.title) + '</span>' +
                '</span>' +
                '<span class="week-lesson-row-meta">' +
                  (isUpcoming ? '<span class="status-tag-upcoming">Đang soạn</span>' : Md.escapeHtml(lesson.duration || '45 phút')) +
                '</span>' +
              '</a>' +
            '</li>'
          );
        }).join('');

        return (
          '<article class="week-card">' +
            '<div class="week-card-head">' +
              '<div>' +
                '<span class="week-number-tag">Tuần ' + week.number + '</span>' +
                '<h3 class="week-card-title">' + Md.escapeHtml(week.title) + '</h3>' +
              '</div>' +
              '<span class="week-count-badge' + (allDone ? ' is-done' : '') + '">' + doneCount + '/' + week.lessons.length + ' bài</span>' +
            '</div>' +
            '<p class="week-card-goal">' + Md.escapeHtml(week.goal || '') + '</p>' +
            '<ul class="week-lessons-list">' + lessonsListHtml + '</ul>' +
          '</article>'
        );
      }).join('');

      return (
        '<section class="month-block">' +
          '<div class="month-block-head">' +
            '<h3 class="month-block-title">Tháng ' + month.number + ': ' + Md.escapeHtml(month.title) + '</h3>' +
            '<p class="month-block-summary">' + Md.escapeHtml(month.summary || '') + '</p>' +
          '</div>' +
          '<div class="weeks-grid">' + weeksHtml + '</div>' +
        '</section>'
      );
    }).join('');

    var nextCardHtml = '';
    if (nextLesson) {
      var firstLesson = state.flatLessons[0];
      var isFirstLesson = firstLesson && nextLesson.id === firstLesson.id;
      var btnLabel = (stats.completedCount === 0 && isFirstLesson) ? 'Bắt đầu bài đầu tiên' : 'Tiếp tục học ngay';
      if (stats.completedReadyCount === stats.readyCount && stats.readyCount > 0) {
        btnLabel = 'Xem lại bài học';
      }
      nextCardHtml =
        '<div class="next-lesson-card">' +
          '<span class="next-lesson-kicker">Bài học gợi ý tiếp theo</span>' +
          '<div class="next-lesson-title">Ngày ' + nextLesson.day + ': ' + Md.escapeHtml(nextLesson.title) + '</div>' +
          '<div class="next-lesson-meta">Tuần ' + nextLesson.weekNumber + ' · ' + Md.escapeHtml(nextLesson.duration) + '</div>' +
          '<a href="#/lesson/' + encodeURIComponent(nextLesson.id) + '" class="btn btn-primary">' + btnLabel + '</a>' +
        '</div>';
    }

    els.contentRoot.innerHTML =
      '<div class="dashboard-wrap">' +
        '<section class="hero-panel">' +
          '<div>' +
            '<p class="hero-eyebrow">Lộ trình cá nhân · ' + state.roadmap.totalMonths + ' tháng / ' + state.roadmap.totalWeeks + ' tuần</p>' +
            '<h1 class="hero-title">' + Md.escapeHtml(state.roadmap.courseTitle) + '</h1>' +
            '<p class="hero-subtitle">' + Md.escapeHtml(state.roadmap.courseSubtitle) + '</p>' +
            '<div class="hero-stats-row">' +
              '<div class="hero-stat"><strong>' + stats.completedCount + '/' + stats.total + '</strong><span>Bài đã hoàn thành</span></div>' +
              '<div class="hero-stat"><strong>' + stats.readyCount + '</strong><span>Bài học sẵn sàng</span></div>' +
              '<div class="hero-stat"><strong>' + stats.notesCount + '</strong><span>Bài đã ghi chú</span></div>' +
            '</div>' +
            '<div class="hero-progress-wrap">' +
              '<div class="hero-progress-label"><span>Tiến độ hoàn thành toàn lộ trình</span><strong>' + stats.pct + '%</strong></div>' +
              '<div class="progress-track progress-lg" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + stats.pct + '">' +
                '<div class="progress-fill' + (stats.pct === 100 && stats.total > 0 ? ' is-complete' : '') + '" style="width:' + stats.pct + '%"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          nextCardHtml +
        '</section>' +
        '<section class="roadmap-section">' +
          '<div class="section-header-row">' +
            '<h2>Danh sách 6 tháng & 24 tuần học</h2>' +
            '<div class="month-tabs" role="tablist" aria-label="Lọc theo tháng">' + monthTabsHtml + '</div>' +
          '</div>' +
          roadmapHtml +
        '</section>' +
      '</div>';
  }

  /* ---------- Lesson Loading & Rendering ---------- */
  function fetchLessonMarkdown(lesson) {
    if (state.markdownCache[lesson.file]) {
      return Promise.resolve(state.markdownCache[lesson.file]);
    }
    return fetch(lesson.file, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then(function (text) {
        state.markdownCache[lesson.file] = text;
        return text;
      });
  }

  function renderUpcomingLesson(lesson) {
    var adj = getAdjacentLessons(lesson.id);
    els.contentRoot.innerHTML =
      '<div class="upcoming-card">' +
        '<span class="lesson-badge">Tuần ' + lesson.weekNumber + ' · Ngày ' + lesson.day + ' · Đang biên soạn</span>' +
        '<h1>' + Md.escapeHtml(lesson.title) + '</h1>' +
        '<p>Bài học này đã nằm trong lộ trình <strong>' + Md.escapeHtml(lesson.weekTitle) + '</strong>, hiện chưa có nội dung Markdown.</p>' +
        '<p>Để bổ sung bài học mà không cần sửa code giao diện, hãy tạo tệp Markdown đúng cấu trúc 5 phần tại đường dẫn:</p>' +
        '<p><code class="inline-code">' + Md.escapeHtml(lesson.file) + '</code></p>' +
        '<p>Sau đó đổi trạng thái bài học trong <code class="inline-code">content/roadmap.json</code> từ <code class="inline-code">"upcoming"</code> thành <code class="inline-code">"ready"</code>.</p>' +
        '<div class="upcoming-card-actions">' +
          '<a href="#/" class="btn btn-secondary">Về tổng quan</a>' +
          (adj.prev ? '<a href="#/lesson/' + encodeURIComponent(adj.prev.id) + '" class="btn btn-primary">← Bài trước: Ngày ' + adj.prev.day + '</a>' : '') +
        '</div>' +
      '</div>';
  }

  function buildPromptText(lesson, question) {
    var q = (question || '').trim() || 'Hãy giải thích lại những điểm quan trọng nhất của bài học này.';
    return (
      'Tôi đang tự học khóa "Tự học An ninh mạng 6 tháng".\n' +
      'Bài học: ' + lesson.title + ' (Tuần ' + lesson.weekNumber + ' - Ngày ' + lesson.day + ').\n' +
      'Câu hỏi của tôi: ' + q + '\n' +
      'Hãy trả lời bằng tiếng Việt dễ hiểu cho người mới bắt đầu, kèm ví dụ thực tế nếu phù hợp.'
    );
  }

  function renderLectureTab(parsed) {
    if (!parsed.lectureSections.length) {
      return '<div class="lecture-section"><p class="md-p">Chưa có nội dung bài giảng trong tệp Markdown này.</p></div>';
    }
    return parsed.lectureSections.map(function (sec) {
      var kindClass = sec.kind === 'objective' ? ' kind-objective' : (sec.kind === 'analogy' ? ' kind-analogy' : '');
      return (
        '<section class="lecture-section' + kindClass + '">' +
          '<h2 class="lecture-section-title">' + Md.escapeHtml(sec.title) + '</h2>' +
          '<div class="md-body">' + Md.render(sec.body) + '</div>' +
        '</section>'
      );
    }).join('');
  }

  function renderQuizTab(lesson, parsed) {
    if (!parsed.quiz) {
      return '<div class="lecture-section"><p class="md-p">Bài học này chưa có mục Bài tập trắc nghiệm.</p></div>';
    }

    var qData = parsed.quiz.parsed;
    if (!qData.questions.length) {
      return (
        '<section class="lecture-section">' +
          '<h2 class="lecture-section-title">' + Md.escapeHtml(parsed.quiz.title) + '</h2>' +
          '<div class="md-body">' + Md.render(qData.rawBody) + '</div>' +
        '</section>'
      );
    }

    var answers = Storage.getQuizAnswers(lesson.id);
    var total = qData.questions.length;
    var answeredCount = 0;
    var correctCount = 0;

    qData.questions.forEach(function (q) {
      var picked = answers[q.index];
      if (!picked) return;
      answeredCount++;
      var opt = q.options.find(function (o) { return o.key === picked; });
      if (opt && opt.isCorrect) correctCount++;
    });

    var scorePct = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    var cardsHtml = qData.questions.map(function (q) {
      var picked = answers[q.index];
      var isAnswered = Boolean(picked);
      var pickedOpt = isAnswered ? q.options.find(function (o) { return o.key === picked; }) : null;
      var isRight = pickedOpt && pickedOpt.isCorrect;
      var cardState = isAnswered ? (isRight ? ' is-correct' : ' is-wrong') : '';

      var optsHtml = q.options.map(function (opt) {
        var optClass = 'quiz-option-btn';
        var statusText = '';
        if (isAnswered) {
          if (opt.key === picked && opt.isCorrect) {
            optClass += ' is-correct';
            statusText = 'Chính xác ✓';
          } else if (opt.key === picked && !opt.isCorrect) {
            optClass += ' is-wrong';
            statusText = 'Chưa đúng';
          } else if (opt.isCorrect) {
            optClass += ' is-reveal-correct';
            statusText = 'Đáp án đúng';
          }
        }
        return (
          '<button type="button" class="' + optClass + '" data-quiz-q="' + q.index + '" data-quiz-opt="' + Md.escapeHtml(opt.key) + '"' + (isAnswered ? ' disabled' : '') + '>' +
            '<span class="quiz-option-key">' + Md.escapeHtml(opt.key) + '</span>' +
            '<span>' + Md.renderInline(opt.text) + '</span>' +
            (statusText ? '<span class="quiz-option-status">' + statusText + '</span>' : '') +
          '</button>'
        );
      }).join('');

      var explanationHtml = isAnswered && q.explanation
        ? '<div class="quiz-explanation"><strong>Giải thích:</strong> ' + Md.renderInline(q.explanation) + '</div>'
        : '';

      return (
        '<article class="quiz-card' + cardState + '">' +
          '<div class="quiz-question-head">' +
            '<span class="quiz-num-badge">' + q.number + '</span>' +
            '<div class="quiz-question-text">' + Md.renderInline(q.question) + '</div>' +
          '</div>' +
          '<div class="quiz-options">' + optsHtml + '</div>' +
          explanationHtml +
        '</article>'
      );
    }).join('');

    return (
      '<div class="quiz-summary-bar">' +
        '<div class="quiz-score-text">' +
          '<strong>Kết quả: ' + correctCount + '/' + total + ' câu đúng (' + scorePct + '%)</strong>' +
          '<div class="quiz-score-sub">Đã trả lời ' + answeredCount + '/' + total + ' câu · Đáp án tự động lưu trên trình duyệt</div>' +
        '</div>' +
        (answeredCount > 0 ? '<button type="button" class="btn btn-subtle btn-sm" id="reset-quiz-btn">Làm lại bài tập</button>' : '') +
      '</div>' +
      (qData.intro ? '<div class="md-body" style="margin-bottom:14px;">' + Md.render(qData.intro) + '</div>' : '') +
      cardsHtml
    );
  }

  function renderLabTab(lesson, parsed) {
    if (!parsed.lab) {
      return '<div class="lecture-section"><p class="md-p">Bài học này chưa có hướng dẫn thực hành Lab.</p></div>';
    }

    var lData = parsed.lab.parsed;
    if (!lData.steps.length) {
      return (
        '<section class="lecture-section">' +
          '<h2 class="lecture-section-title">' + Md.escapeHtml(parsed.lab.title) + '</h2>' +
          '<div class="md-body">' + Md.render(lData.rawBody) + '</div>' +
        '</section>'
      );
    }

    var stepChecks = Storage.getLabSteps(lesson.id);
    var totalSteps = lData.steps.length;
    var doneSteps = lData.steps.filter(function (s) { return Boolean(stepChecks[s.id]); }).length;
    var pct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

    var stepsHtml = lData.steps.map(function (step) {
      var checked = Boolean(stepChecks[step.id]);
      var inputId = 'lab-check-' + lesson.id + '-' + step.id;
      return (
        '<article class="lab-step-card' + (checked ? ' is-checked' : '') + '">' +
          '<div class="lab-step-header">' +
            '<input type="checkbox" class="lab-step-check" id="' + Md.escapeHtml(inputId) + '" data-lab-step="' + Md.escapeHtml(step.id) + '"' + (checked ? ' checked' : '') + ' />' +
            '<label class="lab-step-label" for="' + Md.escapeHtml(inputId) + '">' + Md.renderInline(step.title) + '</label>' +
          '</div>' +
          '<div class="md-body">' + Md.render(step.body) + '</div>' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="lab-intro-card">' +
        '<div class="lab-progress-row">' +
          '<strong>Tiến độ thực hành Lab: ' + doneSteps + '/' + totalSteps + ' bước</strong>' +
          '<span>' + pct + '%</span>' +
        '</div>' +
        '<div class="progress-track">' +
          '<div class="progress-fill' + (pct === 100 ? ' is-complete' : '') + '" style="width:' + pct + '%"></div>' +
        '</div>' +
        (lData.intro ? '<div class="md-body" style="margin-top:12px;">' + Md.render(lData.intro) + '</div>' : '') +
      '</div>' +
      stepsHtml
    );
  }

  function renderNotesPanelHtml(lesson) {
    var noteObj = Storage.getNote(lesson.id);
    var savedLabel = noteObj.updatedAt ? 'Đã lưu lúc ' + formatTimeVi(noteObj.updatedAt) : 'Tự động lưu trên máy';
    var questionDraft = Storage.getQuestionDraft(lesson.id);
    var chipsHtml = QUICK_QUESTIONS.map(function (q, idx) {
      var shortLabels = ['Ví dụ đời thường', 'Tóm tắt 3 ý', 'Tình huống SOC', 'Tự kiểm tra'];
      return '<button type="button" class="chip-btn" data-chip-idx="' + idx + '">' + shortLabels[idx] + '</button>';
    }).join('');

    return (
      '<aside class="notes-panel" id="notes-panel" aria-label="Ghi chú cá nhân và hỏi sâu">' +
        '<div class="notes-panel-header">' +
          '<h3>Ghi chú & Hỏi sâu</h3>' +
          '<button type="button" class="icon-btn" id="close-notes-btn" aria-label="Ẩn khung ghi chú" title="Ẩn ghi chú">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>' +
          '</button>' +
        '</div>' +

        '<div class="notes-group">' +
          '<div class="notes-label-row">' +
            '<label for="lesson-note-input">Ghi chú bài học này</label>' +
            '<span class="notes-save-status" id="notes-save-status">' + savedLabel + '</span>' +
          '</div>' +
          '<textarea id="lesson-note-input" class="notes-textarea" placeholder="Ghi lại ý hiểu bằng lời của bạn, lệnh hay dùng, hoặc điểm cần xem lại...">' +
            Md.escapeHtml(noteObj.text) +
          '</textarea>' +
        '</div>' +

        '<hr class="notes-divider" />' +

        '<div class="gemini-helper-card">' +
          '<div class="notes-label-row">' +
            '<label for="gemini-question-input">Hỏi sâu với Gemini Notebook</label>' +
          '</div>' +
          '<p class="gemini-helper-desc">Nhập câu hỏi hoặc chọn gợi ý bên dưới, hệ thống sẽ tự ghép tên bài học để bạn dán nhanh sang Gemini Notebook.</p>' +
          '<div class="quick-chips">' + chipsHtml + '</div>' +
          '<textarea id="gemini-question-input" class="notes-textarea gemini-textarea" placeholder="Ví dụ: Sự khác nhau giữa Integrity và Confidentiality khi thanh toán online là gì?">' +
            Md.escapeHtml(questionDraft) +
          '</textarea>' +
          '<div class="prompt-preview" id="gemini-prompt-preview">' + Md.escapeHtml(buildPromptText(lesson, questionDraft)) + '</div>' +
          '<button type="button" class="btn btn-primary" id="copy-gemini-prompt-btn">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect>' +
              '<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>' +
            '</svg>' +
            '<span>Copy câu hỏi hỏi sâu</span>' +
          '</button>' +
        '</div>' +
      '</aside>'
    );
  }

  function renderLessonContent(lesson, parsed) {
    Md.resetCodeStore();
    var isDone = Storage.isLessonCompleted(lesson.id);
    var adj = getAdjacentLessons(lesson.id);

    var quizCount = parsed.quiz && parsed.quiz.parsed.questions.length ? parsed.quiz.parsed.questions.length : 0;
    var labCount = parsed.lab && parsed.lab.parsed.steps.length ? parsed.lab.parsed.steps.length : 0;

    var tabBodyHtml = '';
    if (state.activeTab === 'quiz') {
      tabBodyHtml = renderQuizTab(lesson, parsed);
    } else if (state.activeTab === 'lab') {
      tabBodyHtml = renderLabTab(lesson, parsed);
    } else {
      tabBodyHtml = renderLectureTab(parsed);
    }

    var completeBarHtml =
      '<div class="lesson-complete-bar">' +
        '<div class="lesson-complete-copy">' +
          '<strong>' + (isDone ? 'Bạn đã hoàn thành bài học này' : 'Đã đọc xong bài giảng và làm Lab?') + '</strong>' +
          '<span>' + (isDone ? 'Tiến độ đã được lưu vào trình duyệt. Bạn có thể xem lại bất cứ lúc nào.' : 'Đánh dấu hoàn thành để cập nhật phần trăm tiến độ lộ trình.') + '</span>' +
        '</div>' +
        '<button type="button" class="btn ' + (isDone ? 'btn-success' : 'btn-primary') + '" id="toggle-complete-btn">' +
          checkIconSvg(16) +
          '<span>' + (isDone ? 'Đã hoàn thành' : 'Đánh dấu đã hoàn thành') + '</span>' +
        '</button>' +
      '</div>';

    var prevNextHtml =
      '<nav class="lesson-prev-next" aria-label="Điều hướng bài học">' +
        (adj.prev
          ? '<a href="#/lesson/' + encodeURIComponent(adj.prev.id) + '" class="prev-next-card">' +
              '<span class="prev-next-kicker">← Bài trước</span>' +
              '<span class="prev-next-title">Ngày ' + adj.prev.day + ': ' + Md.escapeHtml(adj.prev.title) + '</span>' +
            '</a>'
          : '<div class="prev-next-card is-empty" aria-hidden="true"></div>') +
        (adj.next
          ? '<a href="#/lesson/' + encodeURIComponent(adj.next.id) + '" class="prev-next-card is-next">' +
              '<span class="prev-next-kicker">Bài tiếp theo →</span>' +
              '<span class="prev-next-title">Ngày ' + adj.next.day + ': ' + Md.escapeHtml(adj.next.title) + '</span>' +
            '</a>'
          : '<div class="prev-next-card is-empty" aria-hidden="true"></div>') +
      '</nav>';

    els.contentRoot.innerHTML =
      '<div class="lesson-layout' + (state.notesOpen ? '' : ' notes-collapsed') + '" id="lesson-layout">' +
        '<article class="lesson-main">' +
          '<header class="lesson-header">' +
            '<div class="lesson-meta-bar">' +
              '<span class="lesson-badge' + (isDone ? ' is-done' : '') + '">Tuần ' + lesson.weekNumber + ' · Ngày ' + lesson.day + (isDone ? ' · Đã xong' : '') + '</span>' +
              '<span>Tháng ' + lesson.monthNumber + '</span>' +
              '<span>·</span>' +
              '<span>' + Md.escapeHtml(lesson.duration) + '</span>' +
            '</div>' +
            '<h1 class="lesson-title">' + Md.escapeHtml(parsed.title || lesson.title) + '</h1>' +
          '</header>' +

          '<div class="lesson-tabs" role="tablist" aria-label="Các phần của bài học">' +
            '<button type="button" role="tab" aria-selected="' + (state.activeTab === 'lecture') + '" class="lesson-tab-btn' + (state.activeTab === 'lecture' ? ' is-active' : '') + '" data-lesson-tab="lecture">' +
              '<span>Bài giảng</span>' +
            '</button>' +
            '<button type="button" role="tab" aria-selected="' + (state.activeTab === 'quiz') + '" class="lesson-tab-btn' + (state.activeTab === 'quiz' ? ' is-active' : '') + '" data-lesson-tab="quiz">' +
              '<span>Bài tập</span>' +
              (quizCount ? '<span class="tab-count-pill">' + quizCount + '</span>' : '') +
            '</button>' +
            '<button type="button" role="tab" aria-selected="' + (state.activeTab === 'lab') + '" class="lesson-tab-btn' + (state.activeTab === 'lab' ? ' is-active' : '') + '" data-lesson-tab="lab">' +
              '<span>Thực hành Lab</span>' +
              (labCount ? '<span class="tab-count-pill">' + labCount + '</span>' : '') +
            '</button>' +
          '</div>' +

          '<div class="lesson-tab-panel" id="lesson-tab-panel">' + tabBodyHtml + '</div>' +
          completeBarHtml +
          prevNextHtml +
        '</article>' +
        renderNotesPanelHtml(lesson) +
      '</div>';

    bindNotesEvents(lesson);
  }

  function openLesson(lessonId, options) {
    var lesson = state.lessonMap[lessonId];
    if (!lesson) {
      renderDashboard();
      return;
    }

    state.activeView = 'lesson';
    state.activeLessonId = lesson.id;
    state.expandedWeeks[lesson.weekId] = true;
    Storage.setExpandedWeeks(state.expandedWeeks);

    if (!options || !options.keepTab) {
      state.activeTab = 'lecture';
    }

    refreshSidebar();
    renderTopbar();

    if (lesson.status !== 'ready') {
      renderUpcomingLesson(lesson);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    els.contentRoot.innerHTML =
      '<div class="loading-state">' +
        '<div class="spinner" aria-hidden="true"></div>' +
        '<p>Đang đọc nội dung bài học từ <code>' + Md.escapeHtml(lesson.file) + '</code>...</p>' +
      '</div>';

    fetchLessonMarkdown(lesson)
      .then(function (markdown) {
        if (state.activeLessonId !== lesson.id) return;
        Storage.setLastLessonId(lesson.id);
        var parsed = Parser.parse(markdown);
        state.activeParsed = parsed;
        renderLessonContent(lesson, parsed);
        window.scrollTo({ top: 0, behavior: 'auto' });
      })
      .catch(function (err) {
        if (state.activeLessonId !== lesson.id) return;
        els.notesToggleBtn.hidden = true;
        els.contentRoot.innerHTML =
          '<div class="error-state">' +
            '<h2>Không tải được tệp bài học</h2>' +
            '<p>Không thể đọc <code class="inline-code">' + Md.escapeHtml(lesson.file) + '</code> (' + Md.escapeHtml(err.message) + ').</p>' +
            '<a href="#/" class="btn btn-secondary" style="margin-top:16px;">Quay về trang tổng quan</a>' +
          '</div>';
      });
  }

  function flushActiveNote() {
    if (state.noteSaveTimer) {
      clearTimeout(state.noteSaveTimer);
      state.noteSaveTimer = null;
    }
    var noteInput = document.getElementById('lesson-note-input');
    if (noteInput && state.activeView === 'lesson' && state.activeLessonId) {
      var existing = Storage.getNote(state.activeLessonId);
      if (noteInput.value !== existing.text) {
        Storage.saveNote(state.activeLessonId, noteInput.value);
      }
    }
  }

  function bindNotesEvents(lesson) {
    var noteInput = document.getElementById('lesson-note-input');
    var saveStatus = document.getElementById('notes-save-status');
    var questionInput = document.getElementById('gemini-question-input');
    var previewEl = document.getElementById('gemini-prompt-preview');
    var copyBtn = document.getElementById('copy-gemini-prompt-btn');
    var closeNotesBtn = document.getElementById('close-notes-btn');

    if (noteInput) {
      noteInput.addEventListener('input', function () {
        if (saveStatus) saveStatus.textContent = 'Đang lưu...';
        clearTimeout(state.noteSaveTimer);
        state.noteSaveTimer = setTimeout(function () {
          var saved = Storage.saveNote(lesson.id, noteInput.value);
          state.noteSaveTimer = null;
          if (saveStatus) saveStatus.textContent = 'Đã lưu lúc ' + formatTimeVi(saved.updatedAt);
        }, 300);
      });
    }

    if (questionInput && previewEl) {
      questionInput.addEventListener('input', function () {
        Storage.saveQuestionDraft(lesson.id, questionInput.value);
        previewEl.textContent = buildPromptText(lesson, questionInput.value);
      });
    }

    if (copyBtn && questionInput) {
      copyBtn.addEventListener('click', function () {
        var text = buildPromptText(lesson, questionInput.value);
        copyTextToClipboard(text).then(function () {
          showToast('Đã copy câu hỏi — dán vào Gemini Notebook nhé!', 'success');
        }).catch(function () {
          showToast('Không thể sao chép tự động, bạn hãy bôi đen và copy thủ công.');
        });
      });
    }

    if (closeNotesBtn) {
      closeNotesBtn.addEventListener('click', function () {
        state.notesOpen = false;
        var layout = document.getElementById('lesson-layout');
        if (layout) layout.classList.add('notes-collapsed');
        renderTopbar();
      });
    }
  }

  /* ---------- Routing ---------- */
  function handleRoute() {
    var hash = window.location.hash || '#/';
    var match = hash.match(/^#\/lesson\/([^/?#]+)/);
    closeSidebar();

    if (match) {
      var lessonId = decodeURIComponent(match[1]);
      openLesson(lessonId);
    } else {
      renderDashboard();
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  /* ---------- Global Delegated Events ---------- */
  function bindEvents() {
    els.menuToggleBtn.addEventListener('click', openSidebar);
    els.sidebarCloseBtn.addEventListener('click', closeSidebar);
    els.sidebarBackdrop.addEventListener('click', closeSidebar);
    els.themeToggleBtn.addEventListener('click', toggleTheme);

    els.navDashboardBtn.addEventListener('click', function () {
      window.location.hash = '#/';
      closeSidebar();
    });

    els.notesToggleBtn.addEventListener('click', function () {
      state.notesOpen = !state.notesOpen;
      var layout = document.getElementById('lesson-layout');
      if (layout) layout.classList.toggle('notes-collapsed', !state.notesOpen);
      renderTopbar();
      if (state.notesOpen && window.innerWidth < 1280) {
        var panel = document.getElementById('notes-panel');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    els.sidebarSearch.addEventListener('input', function () {
      state.searchQuery = els.sidebarSearch.value;
      renderSidebarTree();
    });

    els.sidebarTree.addEventListener('click', function (e) {
      var weekBtn = e.target.closest('[data-toggle-week]');
      if (weekBtn) {
        var weekId = weekBtn.getAttribute('data-toggle-week');
        state.expandedWeeks[weekId] = !state.expandedWeeks[weekId];
        Storage.setExpandedWeeks(state.expandedWeeks);
        var weekEl = weekBtn.closest('.sidebar-week');
        if (weekEl) {
          var isOpen = Boolean(state.expandedWeeks[weekId]);
          weekEl.classList.toggle('is-open', isOpen);
          weekBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        }
      }
    });

    els.contentRoot.addEventListener('click', function (e) {
      // Copy code button
      var copyCodeBtn = e.target.closest('[data-copy-id]');
      if (copyCodeBtn) {
        var codeId = Number(copyCodeBtn.getAttribute('data-copy-id'));
        var code = Md.getCodeById(codeId);
        copyTextToClipboard(code).then(function () {
          var span = copyCodeBtn.querySelector('span');
          copyCodeBtn.classList.add('is-copied');
          if (span) span.textContent = 'Đã copy ✓';
          showToast('Đã sao chép câu lệnh!', 'success');
          setTimeout(function () {
            copyCodeBtn.classList.remove('is-copied');
            if (span) span.textContent = 'Copy';
          }, 1800);
        }).catch(function () {
          showToast('Trình duyệt không cho phép sao chép tự động.');
        });
        return;
      }

      // Month filter tabs on Dashboard
      var monthBtn = e.target.closest('[data-month-filter]');
      if (monthBtn) {
        state.selectedMonthFilter = monthBtn.getAttribute('data-month-filter');
        renderDashboard();
        return;
      }

      // Lesson 3-tab switching
      var tabBtn = e.target.closest('[data-lesson-tab]');
      if (tabBtn && state.activeView === 'lesson' && state.activeParsed) {
        var tab = tabBtn.getAttribute('data-lesson-tab');
        if (tab === state.activeTab) return;
        flushActiveNote();
        state.activeTab = tab;
        var lesson = state.lessonMap[state.activeLessonId];
        renderLessonContent(lesson, state.activeParsed);
        return;
      }

      // Quiz answer selection
      var quizOptBtn = e.target.closest('[data-quiz-q]');
      if (quizOptBtn && state.activeView === 'lesson' && state.activeParsed) {
        var qIdx = Number(quizOptBtn.getAttribute('data-quiz-q'));
        var optKey = quizOptBtn.getAttribute('data-quiz-opt');
        var curLesson = state.lessonMap[state.activeLessonId];
        Storage.saveQuizAnswer(curLesson.id, qIdx, optKey);
        var panel = document.getElementById('lesson-tab-panel');
        if (panel) panel.innerHTML = renderQuizTab(curLesson, state.activeParsed);
        return;
      }

      // Reset quiz
      if (e.target.closest('#reset-quiz-btn') && state.activeView === 'lesson' && state.activeParsed) {
        var resetLesson = state.lessonMap[state.activeLessonId];
        Storage.resetQuizAnswers(resetLesson.id);
        var quizPanel = document.getElementById('lesson-tab-panel');
        if (quizPanel) quizPanel.innerHTML = renderQuizTab(resetLesson, state.activeParsed);
        showToast('Đã đặt lại bài tập để bạn làm lại.');
        return;
      }

      // Mark lesson complete toggle
      if (e.target.closest('#toggle-complete-btn') && state.activeView === 'lesson' && state.activeParsed) {
        flushActiveNote();
        var activeLesson = state.lessonMap[state.activeLessonId];
        var nextDone = !Storage.isLessonCompleted(activeLesson.id);
        Storage.setLessonCompleted(activeLesson.id, nextDone);
        refreshSidebar();
        renderLessonContent(activeLesson, state.activeParsed);
        showToast(nextDone ? 'Tuyệt vời! Đã đánh dấu hoàn thành bài học.' : 'Đã bỏ đánh dấu hoàn thành.', nextDone ? 'success' : '');
        return;
      }

      // Quick Gemini question chips
      var chipBtn = e.target.closest('[data-chip-idx]');
      if (chipBtn && state.activeView === 'lesson') {
        var idx = Number(chipBtn.getAttribute('data-chip-idx'));
        var qInput = document.getElementById('gemini-question-input');
        var preview = document.getElementById('gemini-prompt-preview');
        var activeL = state.lessonMap[state.activeLessonId];
        if (qInput && preview && activeL && QUICK_QUESTIONS[idx]) {
          qInput.value = QUICK_QUESTIONS[idx];
          Storage.saveQuestionDraft(activeL.id, qInput.value);
          preview.textContent = buildPromptText(activeL, qInput.value);
          qInput.focus();
        }
      }
    });

    // Lab step checklist change
    els.contentRoot.addEventListener('change', function (e) {
      var labCheckbox = e.target.closest('[data-lab-step]');
      if (labCheckbox && state.activeView === 'lesson' && state.activeParsed) {
        var stepId = labCheckbox.getAttribute('data-lab-step');
        var lesson = state.lessonMap[state.activeLessonId];
        Storage.setLabStep(lesson.id, stepId, labCheckbox.checked);
        var panel = document.getElementById('lesson-tab-panel');
        if (panel) panel.innerHTML = renderLabTab(lesson, state.activeParsed);
      }
    });

    window.addEventListener('hashchange', handleRoute);

    // Close sidebar on Escape key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && els.sidebar.classList.contains('is-open')) {
        closeSidebar();
      }
    });
  }

  /* ---------- Init ---------- */
  function init() {
    cacheElements();
    bindEvents();

    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#11161D' : '#0D7A72');

    fetch('content/roadmap.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (roadmap) {
        state.roadmap = roadmap;
        if (roadmap.courseTitle) {
          els.sidebarTitle.textContent = roadmap.courseTitle.replace(/^Tự học\s+/i, '');
          document.title = roadmap.courseTitle + ' — Không gian học tập';
        }
        indexRoadmap(roadmap);
        handleRoute();
      })
      .catch(function (err) {
        els.sidebarTree.innerHTML = '<div class="sidebar-empty-search">Chưa tải được lộ trình.</div>';
        els.contentRoot.innerHTML =
          '<div class="error-state">' +
            '<h2>Chưa đọc được dữ liệu từ thư mục /content/</h2>' +
            '<p>Nguyên nhân thường gặp là bạn đang mở trực tiếp tệp <code class="inline-code">index.html</code> bằng giao thức <code class="inline-code">file://</code> (trình duyệt sẽ chặn đọc tệp JSON/Markdown).</p>' +
            '<div class="error-hint">' +
              '<strong>Cách mở đúng:</strong><br/>' +
              'Chạy một máy chủ tĩnh nhỏ tại thư mục dự án, ví dụ:<br/>' +
              '<code class="inline-code">python3 -m http.server 8000</code><br/>' +
              'rồi mở trình duyệt vào <code class="inline-code">http://localhost:8000</code> (hoặc bật GitHub Pages cho kho lưu trữ này).' +
            '</div>' +
            '<p style="font-size:0.8rem;margin-top:12px;">Chi tiết kỹ thuật: ' + Md.escapeHtml(err.message) + '</p>' +
          '</div>';
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
