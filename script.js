(() => {
  // Smooth reveal of elements on load and scroll.
  // Tiles animate as they enter the viewport, with a small stagger
  // between neighbouring tiles (noticeable on mobile while scrolling).
  const revealItems = document.querySelectorAll('.reveal');
  const showItem = (el) => {
    if (el.classList.contains('is-in')) return;

    const parent = el.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(
        (sibling) => sibling.classList && sibling.classList.contains('reveal')
      );
      const index = siblings.indexOf(el);
      if (index > 0) {
        el.style.transitionDelay = `${Math.min(index * 110, 440)}ms`;
      }
    }

    el.classList.add('is-in');
  };

  const introEnabled = document.documentElement.classList.contains('intro-anim');
  const terminalCard = document.querySelector('.terminal');
  const termBoot = document.getElementById('term-boot');
  const bootCmdEl = document.getElementById('boot-cmd');
  const bootLines = termBoot ? Array.from(termBoot.querySelectorAll('.term-line')) : [];

  const bootEnabled = Boolean(
    introEnabled && terminalCard && termBoot && bootCmdEl && bootLines.length
  );

  let bootStarted = false;
  let bootDone = !bootEnabled;
  const bootTimers = [];

  const scheduleBoot = (fn, delay) => {
    const id = setTimeout(fn, delay);
    bootTimers.push(id);
    return id;
  };

  const finishBootImmediately = () => {
    if (bootDone) return;
    bootDone = true;
    bootStarted = true;
    while (bootTimers.length) {
      clearTimeout(bootTimers.pop());
    }
    if (termBoot) {
      termBoot.classList.add('is-ready');
    }
    if (bootCmdEl) {
      bootCmdEl.textContent = 'fastfetch';
      bootCmdEl.classList.remove('is-typing');
    }
    bootLines.forEach((line) => line.classList.add('is-shown'));
    if (terminalCard) showItem(terminalCard);
  };

  const startTerminalIntro = () => {
    if (!bootEnabled || bootStarted || bootDone) return;
    bootStarted = true;

    const command = 'fastfetch';
    bootCmdEl.textContent = '';
    termBoot.classList.add('is-ready');
    bootCmdEl.classList.add('is-typing');

    const startDelay = 120;
    const typeStep = 45;

    for (let i = 1; i <= command.length; i += 1) {
      scheduleBoot(() => {
        bootCmdEl.textContent = command.slice(0, i);
      }, startDelay + i * typeStep);
    }

    const afterTyping = startDelay + command.length * typeStep + 110;
    scheduleBoot(() => {
      bootCmdEl.classList.remove('is-typing');
    }, afterTyping);

    const lineStep = 65;
    bootLines.forEach((line, index) => {
      scheduleBoot(() => {
        line.classList.add('is-shown');
      }, afterTyping + 70 + index * lineStep);
    });

    const doneAt = afterTyping + 70 + (bootLines.length - 1) * lineStep + 220;
    scheduleBoot(() => {
      bootDone = true;
    }, doneAt);
  };

  // Fallback: even if IntersectionObserver fails, content won't stay hidden.
  if (bootEnabled) {
    scheduleBoot(finishBootImmediately, 3000);
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          showItem(entry.target);
          observer.unobserve(entry.target);

          if (bootEnabled && entry.target === terminalCard) {
            startTerminalIntro();
          }
        });
      },
      { threshold: 0.2, rootMargin: '0px 0px -10% 0px' }
    );

    revealItems.forEach((el) => observer.observe(el));

    // Reveal elements visible on the first screen right away;
    // everything below the fold stays hidden until it scrolls in.
    requestAnimationFrame(() => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      revealItems.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < vh - 40 && rect.bottom > 0) {
          showItem(el);
          observer.unobserve(el);
          if (bootEnabled && el === terminalCard) {
            startTerminalIntro();
          }
        }
      });
    });
  } else {
    revealItems.forEach(showItem);
    finishBootImmediately();
  }

  // Background: running code lines at the edges
  const codeBg = document.getElementById('code-bg');
  if (codeBg) {
    const snippets = [
      'fun main() { println("hello, ite") }',
      'val stack = listOf("kotlin", "compose", "room")',
      '@Composable fun Profile() { Column { Text("Ite") } }',
      'const reveal = (el) => el.classList.add("is-in")',
      'document.querySelector(".terminal")?.focus()',
      'git commit -m "ship the interface"',
      'sudo dnf upgrade --refresh -y',
      'nano ~/.config/noctty/config.toml',
      'systemctl --user restart noctty',
      'adb install -r habitsleep.apk',
      'SELECT * FROM habits WHERE done = 1;',
      'curl -sS https://ite.ayugram.dev | head -n 20',
      'while (visible) { requestAnimationFrame(render) }',
      'ssh ite@pavilion "uptime && neofetch"',
    ];

    const keywords = new Set([
      'fun', 'val', 'var', 'const', 'let', 'return', 'if', 'else', 'class',
      'object', 'import', 'from', 'new', 'async', 'await', 'do', 'while',
      'for', 'in', 'SELECT', 'FROM', 'WHERE', 'fun',
    ]);

    const makeRun = (offset) => {
      const run = document.createElement('span');
      run.className = 'code-run';

      const perRun = 10;
      for (let index = 0; index < perRun; index += 1) {
        const text = snippets[(index + offset) % snippets.length];
        const piece = document.createElement('span');

        text.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            piece.appendChild(document.createTextNode(part));
            return;
          }

          const token = document.createElement('span');
          let cls = '';
          if (part.includes('"') || part.includes("'")) cls = 'tok-s';
          else if (/^\d+$/.test(part)) cls = 'tok-n';
          else if (keywords.has(part)) cls = 'tok-k';
          else if (part.startsWith('//') || part.startsWith('#')) cls = 'tok-c';
          if (cls) token.className = cls;
          token.textContent = part;
          piece.appendChild(token);
        });

        run.appendChild(piece);
      }

      return run;
    };

    const lineCount = Math.min(28, Math.max(12, Math.round((window.innerHeight || 900) / 56)));

    for (let i = 0; i < lineCount; i += 1) {
      const line = document.createElement('div');
      line.className = 'code-line';
      line.style.top = `${4 + i * (90 / Math.max(1, lineCount - 1))}%`;
      line.style.setProperty('--o', (0.11 + (i % 4) * 0.03).toFixed(3));
      line.style.setProperty('--dur', `${80 + (i * 37) % 90}s`);
      line.style.setProperty('--dir', i % 2 ? 'reverse' : 'normal');
      line.style.setProperty('--pulse', `${11 + (i * 5) % 10}s`);
      line.style.setProperty('--delay', `${(i * 1.3).toFixed(1)}s`);
      line.style.fontSize = `${10 + (i % 3)}px`;

      const track = document.createElement('div');
      track.className = 'code-track';
      track.appendChild(makeRun(i));
      track.appendChild(makeRun(i));
      line.appendChild(track);
      codeBg.appendChild(line);
    }
  }

  // Card glow following the cursor
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  // Live clock (visitor's local time)
  const timeEl = document.getElementById('live-time');
  const updateClock = () => {
    if (!timeEl) return;
    const now = new Date();
    timeEl.textContent = now.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  updateClock();
  setInterval(updateClock, 1000);

  // Current year in the footer
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Toast notification
  const toastEl = document.getElementById('toast');
  const toastTextEl = document.getElementById('toast-text');
  let toastTimer = null;

  const showToast = (message) => {
    if (!toastEl || !toastTextEl) return;
    toastTextEl.textContent = message;
    toastEl.classList.add('show');
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2400);
  };

  // Copy text to clipboard with fallback
  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // fallback below
      }
    }

    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.top = '-9999px';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    document.body.removeChild(helper);
    return copied;
  };

  // Discord copy button
  const discordBtn = document.getElementById('copy-discord');
  if (discordBtn) {
    discordBtn.addEventListener('click', async () => {
      const handle = discordBtn.dataset.discord || '_ite_ps';
      const ok = await copyText(handle);
      showToast(ok ? `Discord copied: ${handle}` : `Discord: ${handle}`);
    });
  }

  // Interactive terminal
  const termBody = document.getElementById('term-body');
  const termHistory = document.getElementById('term-history');
  const termForm = document.getElementById('term-form');
  const termInput = document.getElementById('term-input');

  if (termBody && termHistory && termForm && termInput) {
    const commandHistory = [];
    let historyIndex = -1;

    let cmdTimers = [];
    let activeCmdState = null;

    const finishActiveCmdAnimation = () => {
      while (cmdTimers.length) {
        clearTimeout(cmdTimers.pop());
      }
      if (!activeCmdState) return;
      const { cmdSpan, fullText, animItems } = activeCmdState;
      cmdSpan.textContent = fullText;
      cmdSpan.classList.remove('is-typing');
      animItems.forEach((item) => item.classList.add('is-shown'));
      activeCmdState = null;
    };

    const scheduleCmd = (fn, delay) => {
      const id = setTimeout(fn, delay);
      cmdTimers.push(id);
      return id;
    };

    const createEl = (tag, className, text) => {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (typeof text === 'string') el.textContent = text;
      return el;
    };

    const createPrompt = (cmdText, compact = true) => {
      const prompt = createEl('div', compact ? 'term-prompt compact' : 'term-prompt');
      prompt.appendChild(createEl('span', 'prompt-path', '~/ite'));
      const sep = createEl('span', 'prompt-sep', '›');
      sep.setAttribute('aria-hidden', 'true');
      prompt.appendChild(sep);
      const cmdSpan = createEl('span', 'cmd', cmdText);
      prompt.appendChild(cmdSpan);
      return { prompt, cmdSpan };
    };

    const createFastfetchRows = () => {
      const specs = [
        ['Model', 'HP Pavilion Gaming 15-ec0xxx', 'frost'],
        ['OS', 'Windows 10 Pro x64', 'cyan'],
        ['CPU', 'AMD Ryzen 7 3750H (8) @ 2.30 GHz', ''],
        ['GPU', 'NVIDIA GeForce GTX 1650', 'ice'],
        ['RAM', '20 GB DDR4 (2667 MHz)', 'arctic'],
        ['Displays', '1920x1080 • 3840x2160 @ 60Hz', ''],
        ['Storage', 'NVMe 256 GB + SSD 480 GB', ''],
        ['Terminal', 'Noctty', ''],
        ['Editor', 'Zed', ''],
      ];

      const rows = createEl('div', 'term-rows');
      const items = [];
      specs.forEach(([key, value, tone]) => {
        const line = createEl('div', 'term-line');
        line.appendChild(createEl('span', 'term-k', key));
        line.appendChild(createEl('span', tone ? `term-v ${tone}` : 'term-v', value));
        rows.appendChild(line);
        items.push(line);
      });
      return { node: rows, items };
    };

    const createHelpNode = () => {
      const list = [
        ['fastfetch', 'laptop specs'],
        ['whoami', 'short profile'],
        ['stack', 'tools and OS'],
        ['socials', 'Telegram, GitHub and Discord'],
        ['discord', 'copy Discord (_ite_ps)'],
        ['ls', 'files in ~/ite'],
        ['date', 'current date and time'],
        ['uname', 'system info'],
        ['echo <text>', 'print a line to the terminal'],
        ['clear', 'clear the output'],
      ];

      const grid = createEl('div', 'term-help-grid');
      const items = [];
      list.forEach(([cmd, desc]) => {
        const row = createEl('div', 'term-help-row');
        row.appendChild(createEl('span', 'term-help-cmd', cmd));
        row.appendChild(createEl('span', 'term-help-desc', desc));
        grid.appendChild(row);
        items.push(row);
      });
      return { node: grid, items };
    };

    const createSocialsNode = () => {
      const rows = createEl('div', 'term-rows');

      const tgLine = createEl('div', 'term-line');
      tgLine.appendChild(createEl('span', 'term-k', 'Telegram'));
      const tgVal = createEl('span', 'term-v');
      const tgLink = createEl('a', 'term-link', '@Lte_i');
      tgLink.href = 'https://t.me/Lte_i';
      tgLink.target = '_blank';
      tgLink.rel = 'noopener noreferrer';
      tgVal.appendChild(tgLink);
      tgLine.appendChild(tgVal);

      const ghLine = createEl('div', 'term-line');
      ghLine.appendChild(createEl('span', 'term-k', 'GitHub'));
      const ghVal = createEl('span', 'term-v');
      const ghLink = createEl('a', 'term-link', 'lopaten1802-dotcom');
      ghLink.href = 'https://github.com/lopaten1802-dotcom';
      ghLink.target = '_blank';
      ghLink.rel = 'noopener noreferrer';
      ghVal.appendChild(ghLink);
      ghLine.appendChild(ghVal);

      const dcLine = createEl('div', 'term-line');
      dcLine.appendChild(createEl('span', 'term-k', 'Discord'));
      dcLine.appendChild(createEl('span', 'term-v ice', '_ite_ps'));

      rows.appendChild(tgLine);
      rows.appendChild(ghLine);
      rows.appendChild(dcLine);
      return { node: rows, items: [tgLine, ghLine, dcLine] };
    };

    const scrollHistoryToBottom = () => {
      termHistory.scrollTop = termHistory.scrollHeight;
    };

    const appendBlock = (cmdText, contentNode, { compactPrompt = true, animItems = [], animate = false } = {}) => {
      const block = createEl('div', 'term-block');
      const { prompt, cmdSpan } = createPrompt(animate && introEnabled ? '' : cmdText, compactPrompt);
      block.appendChild(prompt);

      const itemsToAnimate = animItems.length ? animItems : contentNode ? [contentNode] : [];
      if (animate && introEnabled && itemsToAnimate.length) {
        itemsToAnimate.forEach((item) => item.classList.add('term-anim-item'));
      }

      if (contentNode) {
        block.appendChild(contentNode);
      }
      termHistory.appendChild(block);
      scrollHistoryToBottom();

      if (!animate || !introEnabled) {
        return;
      }

      activeCmdState = { cmdSpan, fullText: cmdText, animItems: itemsToAnimate };
      cmdSpan.classList.add('is-typing');

      const typeStep = 42;
      for (let i = 1; i <= cmdText.length; i += 1) {
        scheduleCmd(() => {
          cmdSpan.textContent = cmdText.slice(0, i);
          scrollHistoryToBottom();
        }, i * typeStep);
      }

      const afterTyping = cmdText.length * typeStep + 90;
      scheduleCmd(() => {
        cmdSpan.classList.remove('is-typing');
      }, afterTyping);

      const lineStep = 60;
      itemsToAnimate.forEach((item, index) => {
        scheduleCmd(() => {
          item.classList.add('is-shown');
          scrollHistoryToBottom();
        }, afterTyping + 60 + index * lineStep);
      });

      const doneAt = afterTyping + 60 + Math.max(0, itemsToAnimate.length - 1) * lineStep + 40;
      scheduleCmd(() => {
        activeCmdState = null;
      }, doneAt);
    };

    const commandsList = [
      'help',
      'fastfetch',
      'whoami',
      'stack',
      'socials',
      'discord',
      'ls',
      'date',
      'uname',
      'echo',
      'clear',
    ];

    const runCommand = async (rawInput, { animate = false } = {}) => {
      const trimmed = rawInput.trim();
      if (!trimmed) return;

      finishBootImmediately();
      finishActiveCmdAnimation();

      if (commandHistory[commandHistory.length - 1] !== trimmed) {
        commandHistory.push(trimmed);
      }
      historyIndex = commandHistory.length;

      const spaceIdx = trimmed.indexOf(' ');
      const cmd = (spaceIdx === -1 ? trimmed : trimmed.slice(0, spaceIdx)).toLowerCase();
      const arg = spaceIdx === -1 ? '' : trimmed.slice(spaceIdx + 1);

      if (cmd === 'clear' || cmd === 'cls') {
        termHistory.replaceChildren();
        return;
      }

      if (cmd === 'help' || cmd === '?') {
        const { node, items } = createHelpNode();
        appendBlock(trimmed, node, { animItems: items, animate });
        return;
      }

      if (cmd === 'fastfetch' || cmd === 'neofetch' || cmd === 'specs') {
        const { node, items } = createFastfetchRows();
        appendBlock(trimmed, node, { compactPrompt: false, animItems: items, animate });
        return;
      }

      if (cmd === 'whoami') {
        const out = createEl(
          'div',
          'term-out',
          'Ite — @Lte_i (Telegram) • _ite_ps (Discord) • lopaten1802-dotcom (GitHub)'
        );
        appendBlock(trimmed, out, { animItems: [out], animate });
        return;
      }

      if (cmd === 'stack') {
        const out = createEl(
          'div',
          'term-out',
          'Tools: Noctty, Zed, Obsidian\nOS & DE: Linux Fedora (GNOME), Windows 10 Pro'
        );
        appendBlock(trimmed, out, { animItems: [out], animate });
        return;
      }

      if (cmd === 'socials' || cmd === 'links') {
        const { node, items } = createSocialsNode();
        appendBlock(trimmed, node, { animItems: items, animate });
        return;
      }

      if (cmd === 'discord') {
        const ok = await copyText('_ite_ps');
        showToast(ok ? 'Discord copied: _ite_ps' : 'Discord: _ite_ps');
        const msg = ok
          ? 'Discord (_ite_ps) copied to clipboard.'
          : 'Discord: _ite_ps';
        const out = createEl('div', 'term-ok', msg);
        appendBlock(trimmed, out, { animItems: [out], animate });
        return;
      }

      if (cmd === 'ls' || cmd === 'dir') {
        const out = createEl('div', 'term-out frost', 'about.txt  specs.json  stack.md  links.url');
        appendBlock(trimmed, out, { animItems: [out], animate });
        return;
      }

      if (cmd === 'date' || cmd === 'time') {
        const nowStr = new Date().toLocaleString('ru-RU', {
          dateStyle: 'long',
          timeStyle: 'medium',
        });
        const out = createEl('div', 'term-out', nowStr);
        appendBlock(trimmed, out, { animItems: [out], animate });
        return;
      }

      if (cmd === 'uname') {
        const out = createEl(
          'div',
          'term-out',
          'Windows_NT PAVILION-15 10.0 x86_64 | Fedora Linux (GNOME)'
        );
        appendBlock(trimmed, out, { animItems: [out], animate });
        return;
      }

      if (cmd === 'echo') {
        const out = createEl('div', 'term-out', arg || '');
        appendBlock(trimmed, out, { animItems: [out], animate });
        return;
      }

      const err = createEl(
        'div',
        'term-err',
        `Command "${cmd}" not found. Type help for the list of commands.`
      );
      appendBlock(trimmed, err, { animItems: [err], animate });
    };

    termForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = termInput.value;
      termInput.value = '';
      runCommand(value);
    });

    termInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') {
        if (!commandHistory.length) return;
        e.preventDefault();
        historyIndex = Math.max(0, historyIndex - 1);
        termInput.value = commandHistory[historyIndex] || '';
        return;
      }

      if (e.key === 'ArrowDown') {
        if (!commandHistory.length) return;
        e.preventDefault();
        historyIndex = Math.min(commandHistory.length, historyIndex + 1);
        termInput.value = historyIndex < commandHistory.length ? commandHistory[historyIndex] : '';
        return;
      }

      if (e.key === 'Tab') {
        if (e.shiftKey) return;
        const current = termInput.value.trim().toLowerCase();
        if (!current || current.includes(' ')) return;
        const match = commandsList.find((name) => name.startsWith(current));
        if (match && match !== current) {
          e.preventDefault();
          termInput.value = match;
        }
      }
    });

    document.querySelectorAll('.term-chip[data-cmd]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const cmd = chip.dataset.cmd || '';
        runCommand(cmd, { animate: true });
        termInput.focus({ preventScroll: true });
      });
    });

    termBody.addEventListener('click', (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest('a, button, input')) return;
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) return;
      termInput.focus({ preventScroll: true });
    });
  }
})();
