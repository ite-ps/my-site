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

  // Background: water effects. Pick with ?bg=caustics | bubbles | plankton
  const codeBg = document.getElementById('code-bg');
  if (codeBg) {
    const params = new URLSearchParams(window.location.search);
    const variant = ['caustics', 'bubbles', 'plankton'].includes(params.get('bg'))
      ? params.get('bg')
      : 'caustics';

    codeBg.classList.add(`bg-${variant}`);

    const rand = (min, max) => min + Math.random() * (max - min);
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const isPhone = window.matchMedia('(max-width: 640px)').matches;
    if (isPhone) codeBg.classList.add('bg-mobile');
    const edgeSpot = () => {
      // Keep the effects near the edges so text stays readable.
      const side = Math.random() < 0.5 ? 'left' : 'right';
      const x = side === 'left' ? rand(-60, vw * 0.24) : rand(vw * 0.76, vw - 40);
      return { x, y: rand(-40, vh - 40) };
    };
    const spot = () => (isPhone
      ? { x: rand(-50, vw - 50), y: rand(-40, vh - 40) }
      : edgeSpot());

    if (variant === 'caustics') {
      const count = isPhone ? 5 : Math.min(12, Math.max(6, Math.round((vw * vh) / 160000)));
      for (let i = 0; i < count; i += 1) {
        const patch = document.createElement('div');
        patch.className = 'caustic';
        const s = Math.round(isPhone ? rand(220, 400) : rand(260, 620));
        const position = spot();
        patch.style.setProperty('--x', `${position.x.toFixed(0)}px`);
        patch.style.setProperty('--y', `${position.y.toFixed(0)}px`);
        patch.style.setProperty('--s', `${s}px`);
        patch.style.setProperty('--o', (isPhone ? rand(0.3, 0.44) : rand(0.14, 0.3)).toFixed(2));
        patch.style.setProperty('--dx', `${rand(-80, 80).toFixed(0)}px`);
        patch.style.setProperty('--dy', `${rand(-60, 60).toFixed(0)}px`);
        patch.style.setProperty('--rot', `${rand(-14, 14).toFixed(0)}deg`);
        patch.style.setProperty('--rrot', `${rand(-10, 10).toFixed(0)}deg`);
        patch.style.setProperty('--dur', `${rand(20, 36).toFixed(0)}s`);
        patch.style.setProperty('--delay', `${rand(-30, 0).toFixed(0)}s`);
        codeBg.appendChild(patch);
      }

      // Vertical code rain along the left and right edges.
      const glyphs = [
        'fun', 'val', 'const', '{', '}', '=>', '01', '0x1F', 'let', 'if',
        '()', '[]', '&&', '||', '::', '->', '//', '#', '$', '%', '~',
        'RT', 'UI', 'db', 'apk', 'kotlin', 'compose', 'flow', 'room', 'map',
        'ssh', 'git', 'dnf', 'adb', 'src', 'env', 'dev', 'log', 'app',
      ];
      const rows = isPhone ? 46 : 80;
      const makeRainText = () => {
        const pre = document.createElement('pre');
        for (let r = 0; r < rows; r += 1) {
          const line = document.createElement('span');
          line.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
          if (Math.random() < 0.18) line.style.color = 'rgba(216, 237, 244, .9)';
          pre.appendChild(line);
        }
        return pre;
      };

      const columns = [];

      if (isPhone) {
        // Strong columns at the edges, one faint column behind the tiles.
        const xs = [
          { x: rand(4, 18), alpha: [0.3, 0.42] },
          { x: vw * 0.42, alpha: [0.14, 0.2] },
          { x: vw - rand(46, 58), alpha: [0.3, 0.42] },
        ];
        xs.forEach((entry) => {
          columns.push({ x: entry.x, width: Math.round(rand(34, 46)), alpha: entry.alpha });
        });
      } else {
        const gutter = Math.max(0, (vw - 1120) / 2);
        const perSide = Math.min(5, Math.max(1, Math.floor(gutter / 58)));

        for (let side = 0; side < 2; side += 1) {
          for (let i = 0; i < perSide; i += 1) {
            const width = Math.round(rand(44, 66));
            const x = side === 0
              ? rand(6, Math.max(8, gutter - width - 8))
              : rand(vw - gutter + 8, vw - width - 6);
            columns.push({ x, width });
          }
        }
      }

      columns.forEach((col) => {
        const rain = document.createElement('div');
        rain.className = 'code-rain';
        rain.style.left = `${Math.max(0, col.x).toFixed(0)}px`;
        rain.style.setProperty('--w', `${col.width}px`);
        rain.style.setProperty('--fs', `${(isPhone ? rand(9, 10.5) : rand(9.5, 12)).toFixed(1)}px`);
        rain.style.setProperty('--o', (col.alpha ? rand(col.alpha[0], col.alpha[1]) : rand(0.22, 0.42)).toFixed(2));
        rain.style.setProperty('--dur', `${rand(18, 40).toFixed(0)}s`);
        rain.style.setProperty('--sway', `${rand(7, 15).toFixed(1)}s`);
        rain.style.setProperty('--delay', `${(-rand(0, 20)).toFixed(1)}s`);

        const track = document.createElement('div');
        track.className = 'code-rain-track';
        track.appendChild(makeRainText());
        track.appendChild(makeRainText());

        rain.appendChild(track);
        codeBg.appendChild(rain);
      });
    }

    if (variant === 'bubbles') {
      const count = Math.min(40, Math.max(18, Math.round(vw / 42)));
      for (let i = 0; i < count; i += 1) {
        const bubble = document.createElement('div');
        bubble.className = 'bubble';
        const s = Math.round(rand(12, 76));
        bubble.style.setProperty('--x', `${rand(0, vw - s).toFixed(0)}px`);
        bubble.style.setProperty('--s', `${s}px`);
        bubble.style.setProperty('--o', rand(0.24, 0.55).toFixed(2));
        bubble.style.setProperty('--dur', `${rand(13, 30).toFixed(0)}s`);
        bubble.style.setProperty('--sway', `${rand(4, 9).toFixed(1)}s`);
        bubble.style.setProperty('--delay', `${rand(-30, 0).toFixed(0)}s`);
        const core = document.createElement('span');
        bubble.appendChild(core);
        codeBg.appendChild(bubble);
      }
    }

    if (variant === 'plankton') {
      const count = Math.min(160, Math.max(70, Math.round((vw * vh) / 9000)));
      for (let i = 0; i < count; i += 1) {
        const dot = document.createElement('div');
        dot.className = 'plankton';
        const spot = edgeSpot();
        dot.style.setProperty('--x', `${spot.x.toFixed(0)}px`);
        dot.style.setProperty('--y', `${spot.y.toFixed(0)}px`);
        dot.style.setProperty('--s', `${rand(2, 4.6).toFixed(1)}px`);
        dot.style.setProperty('--o', rand(0.3, 0.7).toFixed(2));
        dot.style.setProperty('--dx', `${rand(-40, 40).toFixed(0)}px`);
        dot.style.setProperty('--dy', `${rand(-40, 40).toFixed(0)}px`);
        dot.style.setProperty('--dur', `${rand(10, 26).toFixed(0)}s`);
        dot.style.setProperty('--tw', `${rand(3, 8).toFixed(1)}s`);
        dot.style.setProperty('--delay', `${rand(-26, 0).toFixed(0)}s`);
        codeBg.appendChild(dot);
      }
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
        ['OS', 'CachyOS x86_64', 'cyan'],
        ['WM', 'niri', ''],
        ['Shell', 'Noctalia', ''],
        ['CPU', 'AMD Ryzen 7 3750H (8) @ 2.30 GHz', ''],
        ['GPU', 'NVIDIA GeForce GTX 1650', 'ice'],
        ['RAM', '20 GB DDR4 (2667 MHz)', 'arctic'],
        ['Displays', '1920x1080 • 3840x2160 @ 60Hz', ''],
        ['Storage', 'NVMe 256 GB + SSD 480 GB', ''],
        ['Terminal', 'Ghostty', ''],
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
      const ghLink = createEl('a', 'term-link', 'ite-ps');
      ghLink.href = 'https://github.com/ite-ps';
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
          'Ite — @Lte_i (Telegram) • _ite_ps (Discord) • ite-ps (GitHub)'
        );
        appendBlock(trimmed, out, { animItems: [out], animate });
        return;
      }

      if (cmd === 'stack') {
        const out = createEl(
          'div',
          'term-out',
          'Tools: Ghostty, Zed, Obsidian\nOS & DE: CachyOS (niri + Noctalia)'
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
          'Linux PAVILION-15 x86_64 | CachyOS (niri + Noctalia)'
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

  // Easter egg (desktop only): click the avatar to shatter the screen
  // and reveal the CachyOS ASCII art on pure black.
  const eggScreen = document.getElementById('egg-screen');
  const eggTrigger = document.getElementById('egg-trigger');
  const shatterLayer = document.getElementById('shatter-layer');
  let eggOpen = false;
  let eggOrigin = null;
  const eggTimers = [];
  const eggReduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const clearEggTimers = () => {
    while (eggTimers.length) {
      clearTimeout(eggTimers.pop());
    }
  };

  const setPageInert = (state) => {
    const mainEl = document.querySelector('main');
    const footEl = document.querySelector('.site-footer');
    [mainEl, footEl].forEach((el) => {
      if (el && 'inert' in el) el.inert = state;
    });
  };

  const spawnShatter = (cx, cy) => {
    if (!shatterLayer) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    const flash = document.createElement('div');
    flash.className = 'shatter-flash';
    flash.style.setProperty('--x', `${cx}px`);
    flash.style.setProperty('--y', `${cy}px`);
    shatterLayer.appendChild(flash);

    const count = w < 640 ? 12 : 16;
    const reach = Math.hypot(w, h) + 140;
    const minR = Math.max(64, Math.min(w, h) * 0.11);
    const maxR = Math.max(minR + 50, Math.min(w, h) * 0.26);
    const innerPts = [];
    const outerPts = [];

    for (let i = 0; i < count; i += 1) {
      const mid = (Math.PI * 2 * i) / count;
      const angle = mid + (Math.random() - 0.5) * (Math.PI / count) * 0.85;
      const r = minR + Math.random() * (maxR - minR);
      innerPts.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]);
      outerPts.push([cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach]);
    }

    const addShard = (points, delay) => {
      let mx = 0;
      let my = 0;
      points.forEach(([x, y]) => {
        mx += x;
        my += y;
      });
      mx /= points.length;
      my /= points.length;

      const g = document.createElementNS(ns, 'g');
      g.setAttribute('class', 'shatter-shard');
      const poly = document.createElementNS(ns, 'polygon');
      poly.setAttribute('points', points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
      g.appendChild(poly);

      const dx = mx - cx;
      const dy = my - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const throwDist = Math.min(w, h) * 0.12 + Math.random() * Math.min(w, h) * 0.2;
      g.style.setProperty('--tx', `${((dx / dist) * throwDist + (Math.random() - 0.5) * 40).toFixed(1)}px`);
      g.style.setProperty('--ty', `${((dy / dist) * throwDist + Math.random() * 42 + 16).toFixed(1)}px`);
      g.style.setProperty('--rot', `${((Math.random() - 0.5) * 80).toFixed(1)}deg`);
      g.style.setProperty('--dur', `${Math.round(760 + Math.random() * 420)}ms`);
      g.style.setProperty('--delay', `${delay}ms`);
      svg.appendChild(g);
    };

    for (let i = 0; i < count; i += 1) {
      const j = (i + 1) % count;
      const p1 = innerPts[i];
      const p2 = innerPts[j];
      addShard([[cx, cy], p1, p2], Math.round(Math.random() * 50));
      addShard([p1, p2, outerPts[j], outerPts[i]], Math.round(Math.random() * 90));
    }

    shatterLayer.appendChild(svg);
  };

  const eggDisabledOnDevice = () =>
    window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 640;

  function openEgg() {
    if (!eggScreen || eggOpen || eggDisabledOnDevice()) return;
    eggOpen = true;
    const origin = eggOrigin || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    eggOrigin = null;
    clearEggTimers();

    if (eggReduced) {
      eggScreen.classList.add('is-open');
      eggScreen.setAttribute('aria-hidden', 'false');
      document.body.classList.add('egg-locked');
      document.documentElement.classList.add('egg-locked');
      setPageInert(true);
      if (typeof eggScreen.focus === 'function') eggScreen.focus({ preventScroll: true });
      return;
    }

    document.body.classList.add('is-shattering');
    spawnShatter(origin.x, origin.y);

    eggTimers.push(setTimeout(() => {
      eggScreen.classList.add('is-open');
      eggScreen.setAttribute('aria-hidden', 'false');
      document.body.classList.add('egg-locked');
      document.documentElement.classList.add('egg-locked');
      setPageInert(true);
      if (typeof eggScreen.focus === 'function') eggScreen.focus({ preventScroll: true });
    }, 240));

    eggTimers.push(setTimeout(() => {
      if (shatterLayer) shatterLayer.replaceChildren();
    }, 1600));
  }

  function closeEgg() {
    if (!eggOpen || !eggScreen) return;
    eggOpen = false;
    clearEggTimers();
    eggScreen.classList.remove('is-open');
    document.body.classList.remove('egg-locked', 'is-shattering');
    document.documentElement.classList.remove('egg-locked');
    setPageInert(false);
    if (shatterLayer) shatterLayer.replaceChildren();
    if (eggTrigger) eggTrigger.focus({ preventScroll: true });
    eggScreen.setAttribute('aria-hidden', 'true');
  }

  if (eggTrigger && eggScreen) {
    eggTrigger.addEventListener('click', (e) => {
      eggOrigin = {
        x: e.clientX || window.innerWidth / 2,
        y: e.clientY || window.innerHeight / 2,
      };
      openEgg();
    });
  }

  if (eggScreen) {
    eggScreen.addEventListener('click', closeEgg);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && eggOpen) closeEgg();
  });
})();
