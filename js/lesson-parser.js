/* =========================================================
   Lesson Markdown Parser (5 Fixed Sections)
   Splits standard lesson markdown into:
     - Lecture (Sections 1, 2, 3)
     - Quiz (Section 4 -> interactive multiple choice)
     - Lab (Section 5 -> step-by-step checklist)
   ========================================================= */

(function (global) {
  'use strict';

  function splitByHeadingLevel(markdown, level) {
    var lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
    var prefix = new Array(level + 1).join('#') + ' ';
    var inFence = false;
    var intro = [];
    var sections = [];
    var current = null;

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (/^```/.test(line.trim())) {
        inFence = !inFence;
      }

      if (!inFence && line.startsWith(prefix) && !line.startsWith('#' + prefix)) {
        if (current) {
          sections.push({ title: current.title, body: current.lines.join('\n').trim() });
        }
        current = { title: line.slice(prefix.length).trim(), lines: [] };
      } else if (current) {
        current.lines.push(line);
      } else {
        intro.push(line);
      }
    }

    if (current) {
      sections.push({ title: current.title, body: current.lines.join('\n').trim() });
    }

    return { intro: intro.join('\n').trim(), sections: sections };
  }

  function classifySection(title, index) {
    var t = title.toLowerCase();
    if (/mục tiêu/.test(t) || index === 0 && /^1\./.test(t)) return 'objective';
    if (/giải thích|ví dụ đời thường/.test(t) || /^2\./.test(t)) return 'analogy';
    if (/kiến thức cốt lõi|kiến thức trọng tâm|nội dung chính/.test(t) || /^3\./.test(t)) return 'core';
    if (/bài tập|trắc nghiệm|kiểm tra/.test(t) || /^4\./.test(t)) return 'quiz';
    if (/lab|thực hành/.test(t) || /^5\./.test(t)) return 'lab';
    return 'other';
  }

  function stripTrailingHr(body) {
    return body.replace(/\n---\s*$/, '').trim();
  }

  function parseQuizSection(body) {
    var clean = stripTrailingHr(body);
    var split = splitByHeadingLevel(clean, 3);
    var questions = [];

    split.sections.forEach(function (sec, idx) {
      var rawQuestion = sec.title.replace(/^câu\s*\d+\s*[:.)-]?\s*/i, '').trim();
      var lines = sec.body.split('\n');
      var options = [];
      var explanationLines = [];
      var promptExtra = [];

      lines.forEach(function (line) {
        var optMatch = line.match(/^\s*[-*+]\s+\[([ xX])\]\s+([A-Da-d])[.):\-]?\s*(.+)$/);
        if (optMatch) {
          options.push({
            key: optMatch[2].toUpperCase(),
            text: optMatch[3].trim(),
            isCorrect: optMatch[1].toLowerCase() === 'x'
          });
          return;
        }
        if (line.trimStart().startsWith('>')) {
          explanationLines.push(line.replace(/^\s*>\s?/, ''));
          return;
        }
        if (line.trim() && options.length === 0) {
          promptExtra.push(line.trim());
        }
      });

      if (options.length >= 2) {
        var explanation = explanationLines.join('\n')
          .replace(/^\*\*giải thích:\*\*\s*/i, '')
          .replace(/^giải thích:\s*/i, '')
          .trim();

        questions.push({
          index: idx,
          number: idx + 1,
          question: promptExtra.length ? rawQuestion + ' ' + promptExtra.join(' ') : rawQuestion,
          options: options,
          explanation: explanation
        });
      }
    });

    return {
      intro: split.intro,
      questions: questions,
      rawBody: clean
    };
  }

  function parseLabSection(body) {
    var clean = stripTrailingHr(body);
    var split = splitByHeadingLevel(clean, 3);
    var steps = split.sections.map(function (sec, idx) {
      return {
        index: idx,
        id: 'step-' + (idx + 1),
        title: sec.title,
        body: stripTrailingHr(sec.body)
      };
    });

    return {
      intro: split.intro,
      steps: steps,
      rawBody: clean
    };
  }

  function parseLesson(markdown) {
    var raw = String(markdown || '').replace(/\r\n/g, '\n').trim();
    var h1Match = raw.match(/^#\s+(.+)\s*$/m);
    var title = h1Match ? h1Match[1].trim() : '';

    var top = splitByHeadingLevel(raw, 2);
    var lectureSections = [];
    var quizData = null;
    var labData = null;

    top.sections.forEach(function (sec, idx) {
      var kind = classifySection(sec.title, idx);
      var cleanBody = stripTrailingHr(sec.body);

      if (kind === 'quiz') {
        quizData = {
          title: sec.title,
          parsed: parseQuizSection(cleanBody)
        };
      } else if (kind === 'lab') {
        labData = {
          title: sec.title,
          parsed: parseLabSection(cleanBody)
        };
      } else {
        lectureSections.push({
          kind: kind,
          title: sec.title,
          body: cleanBody
        });
      }
    });

    return {
      title: title,
      lectureSections: lectureSections,
      quiz: quizData,
      lab: labData
    };
  }

  global.LessonParser = {
    parse: parseLesson
  };
})(window);
