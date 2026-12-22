/* =========================================================
   Lightweight Markdown Renderer & Syntax Highlighter
   Zero external dependencies. Safe HTML escaping + Copy store.
   ========================================================= */

(function (global) {
  'use strict';

  var codeStore = [];

  var LANG_LABELS = {
    bash: 'BASH · Linux / macOS',
    sh: 'SH · Linux / macOS',
    zsh: 'ZSH · macOS / Linux',
    shell: 'SHELL · Terminal',
    linux: 'LINUX · Terminal',
    powershell: 'POWERSHELL · Windows',
    ps1: 'POWERSHELL · Windows',
    pwsh: 'POWERSHELL · Windows',
    cmd: 'CMD · Windows',
    bat: 'CMD · Batch',
    dos: 'CMD · Windows',
    python: 'PYTHON',
    py: 'PYTHON',
    json: 'JSON',
    sql: 'SQL',
    http: 'HTTP',
    yaml: 'YAML',
    yml: 'YAML',
    text: 'VĂN BẢN',
    txt: 'VĂN BẢN'
  };

  var SHELL_COMMANDS = new Set([
    'whoami', 'hostname', 'uname', 'pwd', 'cd', 'ls', 'll', 'mkdir', 'rmdir',
    'rm', 'cp', 'mv', 'touch', 'cat', 'less', 'more', 'head', 'tail', 'echo',
    'printf', 'grep', 'egrep', 'awk', 'sed', 'find', 'sort', 'uniq', 'wc',
    'cut', 'tr', 'tee', 'chmod', 'chown', 'chgrp', 'umask', 'sudo', 'su',
    'passwd', 'useradd', 'usermod', 'userdel', 'groupadd', 'id', 'groups',
    'ps', 'top', 'htop', 'kill', 'pkill', 'systemctl', 'service', 'journalctl',
    'df', 'du', 'free', 'date', 'cal', 'uptime', 'history', 'clear', 'man',
    'which', 'whereis', 'file', 'stat', 'diff', 'tar', 'gzip', 'unzip', 'zip',
    'curl', 'wget', 'ping', 'traceroute', 'dig', 'nslookup', 'ip', 'ifconfig',
    'netstat', 'ss', 'nmap', 'ssh', 'scp', 'sftp', 'ufw', 'iptables', 'cron',
    'crontab', 'sha256sum', 'md5sum', 'base64', 'openssl', 'export', 'alias',
    'env', 'source', 'apt', 'apt-get', 'pip', 'python3', 'git', 'docker',
    'if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'do', 'done', 'in',
    'case', 'esac', 'function', 'return', 'exit', 'true', 'false'
  ]);

  var PS_COMMANDS = new Set([
    'Get-Location', 'Set-Location', 'Get-ChildItem', 'New-Item', 'Remove-Item',
    'Copy-Item', 'Move-Item', 'Get-Content', 'Set-Content', 'Add-Content',
    'Clear-Content', 'Get-ComputerInfo', 'Get-Date', 'Get-Process', 'Stop-Process',
    'Get-Service', 'Start-Service', 'Stop-Service', 'Get-Acl', 'Set-Acl',
    'Get-WinEvent', 'Get-EventLog', 'Select-Object', 'Where-Object', 'Format-List',
    'Format-Table', 'Out-Null', 'Out-File', 'Write-Host', 'Write-Output',
    'Test-Connection', 'Test-NetConnection', 'Resolve-DnsName', 'Get-NetIPAddress',
    'Get-NetTCPConnection', 'Get-LocalUser', 'Get-LocalGroup', 'Get-FileHash',
    'Invoke-WebRequest', 'Invoke-RestMethod', 'Get-Help', 'whoami', 'hostname',
    'pwd', 'cd', 'ls', 'dir', 'cat', 'echo', 'icacls', 'ipconfig', 'netstat', 'ping'
  ]);

  var CMD_COMMANDS = new Set([
    'dir', 'cd', 'mkdir', 'md', 'rmdir', 'rd', 'del', 'erase', 'copy', 'xcopy',
    'move', 'ren', 'type', 'echo', 'cls', 'exit', 'set', 'path', 'whoami',
    'hostname', 'systeminfo', 'ipconfig', 'ping', 'tracert', 'nslookup',
    'netstat', 'tasklist', 'taskkill', 'net', 'icacls', 'cacls', 'sfc',
    'find', 'findstr', 'more', 'sort', 'where', 'certutil', 'rem'
  ]);

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlightShellLine(line, mode) {
    var trimmed = line.trimStart();
    if (!trimmed) return '';

    // Whole-line comments
    if (mode === 'cmd') {
      if (trimmed.startsWith('::') || /^rem\s/i.test(trimmed)) {
        return '<span class="tok-comment">' + escapeHtml(line) + '</span>';
      }
    } else if (trimmed.startsWith('#')) {
      return '<span class="tok-comment">' + escapeHtml(line) + '</span>';
    }

    // Single-pass tokenizer (no lookbehind for broad iPad Safari compatibility)
    var tokenRegex = mode === 'cmd'
      ? /("(?:\\.|[^"\\])*"|%\w+%|\/[A-Za-z?]+|\b\d+\b|[|&><=]+|\b[A-Za-z][\w-]*\b)/g
      : /(#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\$\{?[A-Za-z_][\w:]*\}?|--?[A-Za-z0-9][\w-]*|\b\d+\b|[|&><;=]+|\b[A-Za-z][\w-]*\b)/g;

    var out = '';
    var lastIdx = 0;
    var expectCmd = true;
    var match;

    while ((match = tokenRegex.exec(line)) !== null) {
      var tok = match[0];
      var prevChar = match.index > 0 ? line.charAt(match.index - 1) : '';
      out += escapeHtml(line.slice(lastIdx, match.index));
      lastIdx = match.index + tok.length;

      if (mode !== 'cmd' && tok.startsWith('#')) {
        out += '<span class="tok-comment">' + escapeHtml(tok) + '</span>';
      } else if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'"))) {
        out += '<span class="tok-string">' + escapeHtml(tok) + '</span>';
        expectCmd = false;
      } else if (tok.startsWith('$') || (tok.startsWith('%') && tok.endsWith('%'))) {
        out += '<span class="tok-var">' + escapeHtml(tok) + '</span>';
        expectCmd = false;
      } else if (/^(--?[\w-]+|\/[A-Za-z?]+)$/.test(tok) && !expectCmd && (prevChar === '' || /\s/.test(prevChar))) {
        out += '<span class="tok-flag">' + escapeHtml(tok) + '</span>';
      } else if (/^[|&><;=]+$/.test(tok)) {
        out += '<span class="tok-operator">' + escapeHtml(tok) + '</span>';
        if (tok === '|' || tok === '&&' || tok === '||' || tok === ';') {
          expectCmd = true;
        }
      } else if (/^\d+$/.test(tok)) {
        out += '<span class="tok-number">' + escapeHtml(tok) + '</span>';
        expectCmd = false;
      } else {
        var isCmd = false;
        if (mode === 'ps') {
          isCmd = PS_COMMANDS.has(tok) || (expectCmd && /^[A-Z][a-z]+-[A-Z][A-Za-z]+$/.test(tok));
        } else if (mode === 'cmd') {
          isCmd = CMD_COMMANDS.has(tok.toLowerCase());
        } else {
          isCmd = SHELL_COMMANDS.has(tok);
        }

        if (isCmd) {
          out += '<span class="tok-keyword">' + escapeHtml(tok) + '</span>';
          expectCmd = tok === 'sudo';
        } else {
          out += escapeHtml(tok);
          expectCmd = false;
        }
      }
    }

    out += escapeHtml(line.slice(lastIdx));
    return out;
  }

  function highlightJson(code) {
    var re = /("(?:\\.|[^"\\])*"\s*:)|("(?:\\.|[^"\\])*")|(\b(?:true|false|null)\b)|(-?\b\d+(?:\.\d+)?\b)/g;
    var out = '';
    var lastIdx = 0;
    var m;
    while ((m = re.exec(code)) !== null) {
      out += escapeHtml(code.slice(lastIdx, m.index));
      lastIdx = m.index + m[0].length;
      if (m[1]) {
        out += '<span class="tok-var">' + escapeHtml(m[1]) + '</span>';
      } else if (m[2]) {
        out += '<span class="tok-string">' + escapeHtml(m[2]) + '</span>';
      } else if (m[3]) {
        out += '<span class="tok-keyword">' + escapeHtml(m[3]) + '</span>';
      } else if (m[4]) {
        out += '<span class="tok-number">' + escapeHtml(m[4]) + '</span>';
      }
    }
    out += escapeHtml(code.slice(lastIdx));
    return out;
  }

  function highlightCode(code, lang) {
    var l = (lang || '').toLowerCase().trim();
    if (l === 'json') {
      return highlightJson(code);
    }
    if (l === 'powershell' || l === 'ps1' || l === 'pwsh') {
      return code.split('\n').map(function (line) {
        return highlightShellLine(line, 'ps');
      }).join('\n');
    }
    if (l === 'cmd' || l === 'bat' || l === 'dos') {
      return code.split('\n').map(function (line) {
        return highlightShellLine(line, 'cmd');
      }).join('\n');
    }
    if (l === 'bash' || l === 'sh' || l === 'zsh' || l === 'shell' || l === 'linux' || l === '') {
      return code.split('\n').map(function (line) {
        return highlightShellLine(line, 'bash');
      }).join('\n');
    }
    return escapeHtml(code);
  }

  function renderCodeBlock(code, lang) {
    var normalizedLang = (lang || 'text').toLowerCase().trim();
    var label = LANG_LABELS[normalizedLang] || normalizedLang.toUpperCase() || 'CODE';
    var id = codeStore.length;
    var cleanCode = code.replace(/\n$/, '');
    codeStore.push(cleanCode);

    var isWindows = normalizedLang === 'powershell' || normalizedLang === 'ps1' || normalizedLang === 'pwsh' || normalizedLang === 'cmd' || normalizedLang === 'bat' || normalizedLang === 'dos';
    var isLinux = normalizedLang === 'bash' || normalizedLang === 'sh' || normalizedLang === 'zsh' || normalizedLang === 'shell' || normalizedLang === 'linux';
    var badgeClass = isWindows ? 'code-lang-badge badge-win' : (isLinux ? 'code-lang-badge badge-linux' : 'code-lang-badge');

    return (
      '<div class="code-block">' +
        '<div class="code-block-header">' +
          '<span class="' + badgeClass + '">' + escapeHtml(label) + '</span>' +
          '<button type="button" class="copy-code-btn" data-copy-id="' + id + '" aria-label="Sao chép đoạn lệnh">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect>' +
              '<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>' +
            '</svg>' +
            '<span>Copy</span>' +
          '</button>' +
        '</div>' +
        '<pre><code>' + highlightCode(cleanCode, normalizedLang) + '</code></pre>' +
      '</div>'
    );
  }

  function renderInline(text) {
    // Protect inline code spans first
    var inlineCodes = [];
    var protectedText = String(text).replace(/`([^`]+)`/g, function (_, code) {
      var idx = inlineCodes.length;
      inlineCodes.push('<code class="inline-code">' + escapeHtml(code) + '</code>');
      return '\u0000CODE' + idx + '\u0000';
    });

    var s = escapeHtml(protectedText);

    // Links [text](url)
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|#[^\s)]*)\)/g, function (_, label, url) {
      var isExternal = url.startsWith('http');
      var extra = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
      return '<a href="' + url + '"' + extra + '>' + label + '</a>';
    });

    // Bold + italic
    s = s.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
    // Bold
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    // Italic
    s = s.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
    // Strikethrough
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');

    // Restore inline code spans
    s = s.replace(/\u0000CODE(\d+)\u0000/g, function (_, idx) {
      return inlineCodes[Number(idx)] || '';
    });

    return s;
  }

  function splitTableRow(line) {
    var trimmed = line.trim();
    if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
    if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
    return trimmed.split('|').map(function (cell) {
      return cell.trim();
    });
  }

  function isTableSeparator(line) {
    var trimmed = line.trim();
    if (!trimmed.includes('|')) return false;
    var cells = splitTableRow(trimmed);
    return cells.length > 0 && cells.every(function (c) {
      return /^:?-{2,}:?$/.test(c);
    });
  }

  function render(markdown) {
    if (!markdown) return '';
    var lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
    var html = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];

      // Fenced code block
      var fenceMatch = line.match(/^```([A-Za-z0-9_-]*)\s*$/);
      if (fenceMatch) {
        var lang = fenceMatch[1];
        var buf = [];
        i++;
        while (i < lines.length && !lines[i].match(/^```\s*$/)) {
          buf.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++; // skip closing ```
        html.push(renderCodeBlock(buf.join('\n'), lang));
        continue;
      }

      // Blank line
      if (!line.trim()) {
        i++;
        continue;
      }

      // Horizontal rule
      if (/^(\s*[-*_]\s*){3,}$/.test(line)) {
        html.push('<hr class="md-hr" />');
        i++;
        continue;
      }

      // Headings
      var hMatch = line.match(/^(#{1,6})\s+(.+?)\s*$/);
      if (hMatch) {
        var level = hMatch[1].length;
        html.push('<h' + level + ' class="md-h' + level + '">' + renderInline(hMatch[2]) + '</h' + level + '>');
        i++;
        continue;
      }

      // Table
      if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        var headers = splitTableRow(line);
        var aligns = splitTableRow(lines[i + 1]).map(function (c) {
          if (c.startsWith(':') && c.endsWith(':')) return 'center';
          if (c.endsWith(':')) return 'right';
          return 'left';
        });
        i += 2;
        var rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        var tableHtml = '<div class="table-wrap"><table class="md-table"><thead><tr>';
        headers.forEach(function (h, idx) {
          tableHtml += '<th style="text-align:' + (aligns[idx] || 'left') + '">' + renderInline(h) + '</th>';
        });
        tableHtml += '</tr></thead><tbody>';
        rows.forEach(function (row) {
          tableHtml += '<tr>';
          headers.forEach(function (_, idx) {
            tableHtml += '<td style="text-align:' + (aligns[idx] || 'left') + '">' + renderInline(row[idx] || '') + '</td>';
          });
          tableHtml += '</tr>';
        });
        tableHtml += '</tbody></table></div>';
        html.push(tableHtml);
        continue;
      }

      // Blockquote
      if (line.trimStart().startsWith('>')) {
        var bqLines = [];
        while (i < lines.length && lines[i].trimStart().startsWith('>')) {
          bqLines.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        html.push('<blockquote class="md-blockquote">' + render(bqLines.join('\n')) + '</blockquote>');
        continue;
      }

      // Unordered list (supports task checkboxes and simple nested items)
      if (/^\s*[-*+]\s+/.test(line)) {
        var listItems = [];
        while (i < lines.length && (/^\s*[-*+]\s+/.test(lines[i]) || (lines[i].trim() && /^\s{2,}/.test(lines[i]) && listItems.length > 0))) {
          var cur = lines[i];
          var isSub = /^\s{2,}[-*+]\s+/.test(cur);
          if (isSub && listItems.length > 0) {
            listItems[listItems.length - 1].sub.push(cur.replace(/^\s+[-*+]\s+/, ''));
          } else if (/^\s*[-*+]\s+/.test(cur)) {
            var itemText = cur.replace(/^\s*[-*+]\s+/, '');
            var taskMatch = itemText.match(/^\[([ xX])\]\s+(.*)$/);
            if (taskMatch) {
              listItems.push({ text: taskMatch[2], task: true, checked: taskMatch[1].toLowerCase() === 'x', sub: [] });
            } else {
              listItems.push({ text: itemText, task: false, sub: [] });
            }
          } else {
            listItems[listItems.length - 1].text += ' ' + cur.trim();
          }
          i++;
        }
        var ulHtml = '<ul class="md-ul">';
        listItems.forEach(function (it) {
          if (it.task) {
            ulHtml += '<li class="md-task-item"><input type="checkbox" disabled ' + (it.checked ? 'checked' : '') + ' /><span>' + renderInline(it.text) + '</span></li>';
          } else {
            ulHtml += '<li>' + renderInline(it.text);
            if (it.sub.length) {
              ulHtml += '<ul class="md-ul">' + it.sub.map(function (sub) { return '<li>' + renderInline(sub) + '</li>'; }).join('') + '</ul>';
            }
            ulHtml += '</li>';
          }
        });
        ulHtml += '</ul>';
        html.push(ulHtml);
        continue;
      }

      // Ordered list
      if (/^\s*\d+[.)]\s+/.test(line)) {
        var olItems = [];
        while (i < lines.length && (/^\s*\d+[.)]\s+/.test(lines[i]) || (/^\s{2,}[-*+]\s+/.test(lines[i]) && olItems.length > 0))) {
          if (/^\s*\d+[.)]\s+/.test(lines[i])) {
            olItems.push({ text: lines[i].replace(/^\s*\d+[.)]\s+/, ''), sub: [] });
          } else {
            olItems[olItems.length - 1].sub.push(lines[i].replace(/^\s+[-*+]\s+/, ''));
          }
          i++;
        }
        var olHtml = '<ol class="md-ol">';
        olItems.forEach(function (it) {
          olHtml += '<li>' + renderInline(it.text);
          if (it.sub.length) {
            olHtml += '<ul class="md-ul">' + it.sub.map(function (sub) { return '<li>' + renderInline(sub) + '</li>'; }).join('') + '</ul>';
          }
          olHtml += '</li>';
        });
        olHtml += '</ol>';
        html.push(olHtml);
        continue;
      }

      // Paragraph (accumulate lines until blank line or block starter)
      var paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].match(/^```/) &&
        !lines[i].match(/^#{1,6}\s+/) &&
        !lines[i].trimStart().startsWith('>') &&
        !/^\s*[-*+]\s+/.test(lines[i]) &&
        !/^\s*\d+[.)]\s+/.test(lines[i]) &&
        !/^(\s*[-*_]\s*){3,}$/.test(lines[i]) &&
        !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      html.push('<p class="md-p">' + renderInline(paraLines.join(' ')) + '</p>');
    }

    return html.join('\n');
  }

  global.MarkdownRenderer = {
    resetCodeStore: function () {
      codeStore = [];
    },
    getCodeById: function (id) {
      return codeStore[id] !== undefined ? codeStore[id] : '';
    },
    render: render,
    renderInline: renderInline,
    escapeHtml: escapeHtml
  };
})(window);
