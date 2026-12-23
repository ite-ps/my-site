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
  const eggRand = (min, max) => min + Math.random() * (max - min);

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
    const minDim = Math.min(w, h);
    shatterLayer.replaceChildren();

    const flash = document.createElement('div');
    flash.className = 'shatter-flash';
    flash.style.setProperty('--x', `${cx}px`);
    flash.style.setProperty('--y', `${cy}px`);
    shatterLayer.appendChild(flash);

    const shock = document.createElement('div');
    shock.className = 'shatter-shock';
    shock.style.setProperty('--x', `${cx}px`);
    shock.style.setProperty('--y', `${cy}px`);
    shatterLayer.appendChild(shock);

    const ns = 'http://www.w3.org/2000/svg';
    const cracks = document.createElementNS(ns, 'svg');
    cracks.setAttribute('class', 'shatter-cracks');
    cracks.setAttribute('viewBox', `0 0 ${w} ${h}`);
    cracks.setAttribute('width', w);
    cracks.setAttribute('height', h);
    cracks.setAttribute('aria-hidden', 'true');
    cracks.setAttribute('focusable', 'false');

    const addLine = (a, b, opacity) => {
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', a[0].toFixed(1));
      line.setAttribute('y1', a[1].toFixed(1));
      line.setAttribute('x2', b[0].toFixed(1));
      line.setAttribute('y2', b[1].toFixed(1));
      line.setAttribute('stroke-opacity', opacity.toFixed(2));
      cracks.appendChild(line);
    };

    const count = 12;
    const reach = Math.hypot(w, h) + 170;
    const r1Base = Math.max(46, minDim * 0.075);
    const r2Base = Math.max(125, minDim * 0.235);
    const p1 = [];
    const p2 = [];
    const outer = [];

    for (let i = 0; i < count; i += 1) {
      const mid = (Math.PI * 2 * i) / count;
      const angle = mid + (Math.random() - 0.5) * (Math.PI * 2 / count) * 0.42;
      const r1 = r1Base * eggRand(0.72, 1.35);
      const r2 = r2Base * eggRand(0.72, 1.42);
      p1.push([cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1]);
      p2.push([cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2]);
      outer.push([cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach]);
      addLine([cx, cy], p1[i], 0.9);
      addLine(p1[i], p2[i], 0.62);
    }
    for (let i = 0; i < count; i += 1) {
      const j = (i + 1) % count;
      addLine(p1[i], p1[j], 0.58);
      addLine(p2[i], p2[j], 0.42);
    }
    shatterLayer.appendChild(cracks);

    const addShard = (points, ring) => {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      let cX = 0;
      let cY = 0;
      points.forEach(([x, y]) => {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        cX += x;
        cY += y;
      });
      cX /= points.length;
      cY /= points.length;

      const width = Math.max(1, maxX - minX);
      const height = Math.max(1, maxY - minY);
      const shard = document.createElement('div');
      shard.className = 'shatter-shard';
      shard.style.left = `${minX.toFixed(1)}px`;
      shard.style.top = `${minY.toFixed(1)}px`;
      shard.style.width = `${width.toFixed(1)}px`;
      shard.style.height = `${height.toFixed(1)}px`;
      shard.style.clipPath = `polygon(${points.map(([x, y]) => `${(x - minX).toFixed(1)}px ${(y - minY).toFixed(1)}px`).join(', ')})`;

      const dx = cX - cx;
      const dy = cY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const ringBoost = ring === 'inner' ? 0.8 : ring === 'mid' ? 1.15 : 1.5;
      const throwDist = minDim * (0.16 + Math.random() * 0.24) * ringBoost;
      const tx = (dx / dist) * throwDist + eggRand(-45, 45);
      const ty = (dy / dist) * throwDist + eggRand(8, 70);
      const tz = eggRand(-140, 260) * (ring === 'outer' ? 1.15 : 1);
      const rx = eggRand(-65, 65);
      const ry = eggRand(-65, 65);
      const rz = eggRand(-115, 115);
      const delay = Math.round(ring === 'inner' ? eggRand(0, 45) : eggRand(20, 95));
      const dur = Math.round(eggRand(820, 1180));
      shard.style.setProperty('--tx', `${tx.toFixed(1)}px`);
      shard.style.setProperty('--ty', `${ty.toFixed(1)}px`);
      shard.style.setProperty('--tz', `${tz.toFixed(1)}px`);
      shard.style.setProperty('--rx', `${rx.toFixed(1)}deg`);
      shard.style.setProperty('--ry', `${ry.toFixed(1)}deg`);
      shard.style.setProperty('--rz', `${rz.toFixed(1)}deg`);
      shard.style.setProperty('--ang', `${Math.round(eggRand(0, 360))}deg`);
      shard.style.setProperty('--dur', `${dur}ms`);
      shard.style.setProperty('--delay', `${delay}ms`);
      shatterLayer.appendChild(shard);
    };

    for (let i = 0; i < count; i += 1) {
      const j = (i + 1) % count;
      addShard([[cx, cy], p1[i], p1[j]], 'inner');
      addShard([p1[i], p1[j], p2[j], p2[i]], 'mid');
      addShard([p2[i], p2[j], outer[j], outer[i]], 'outer');
    }
  };

  // --- 3D ASCII logo scene: extruded, rotating, random brand each visit ---
  const logoEl = eggScreen ? eggScreen.querySelector('.ascii-logo') : null;
  const asciiStage = eggScreen ? eggScreen.querySelector('.ascii-stage') : null;
  const LOGO_CHARS = ' .:-=+*#%@';
  const EGG_LOGO_KEY = 'egg-logo-last';
  const cleanArt = (text) => text.replace(/^\n+/, '').replace(/\n+$/, '');
  const cachyArt = cleanArt(logoEl ? logoEl.textContent : '');

  const EGG_LOGOS = [
    {
      id: 'cachyos',
      name: 'CachyOS',
      art: cachyArt,
    },
    {
      id: 'antigravity',
      name: 'Google Antigravity',
    art: [
      "                     %@@%%##*+                     ",
      "                   %@@@@@%%##***                   ",
      "                  @@@@@@%%%###***+                 ",
      "                %@@@@@@@%%%###****+                ",
      "                @@@@@@@%%%%###*****+               ",
      "               @@@@@@%%%%%#####*****               ",
      "              @@@@@%%%%%%######******              ",
      "              @@@@%%%%%########******+             ",
      "             @@@%%%%%###########******             ",
      "            #@%%%%%################***+            ",
      "            %%%%%######################            ",
      "           #%%%########################*           ",
      "           #%###########################           ",
      "          *#############################*          ",
      "          ##########*+       +*##########          ",
      "         *########*             *########*         ",
      "         #######*+                ########         ",
      "        *######*                   *#######        ",
      "       +###****                     *######*       ",
      "       *##****                       *######+      ",
      "      *##****                         *######      ",
      "     *******                           *######+    ",
      "   +******+                             +**####*   ",
      "  *******                                 *******  ",
      "+******                                     ******+",
      "****+                                         +***+",
    ].join('\n'),
    },
    {
      id: 'google',
      name: 'Google',
    art: [
      "                +++*********+++               ",
      "            +*********************+           ",
      "         +***************************+        ",
      "       +******************************+       ",
      "      *******************************         ",
      "    +*************++       ++******           ",
      "   ************+               +*+            ",
      "  %#*********+                                ",
      " %@@@%******                                  ",
      " @@@@@@%#**                                   ",
      "%@@@@@@@@%                                    ",
      "@@@@@@@@@@             *#####################*",
      "@@@@@@@@@%             *######################",
      "@@@@@@@@@%             *######################",
      "@@@@@@@@@@             *#####################*",
      "%@@@@@@@@@             +************#########*",
      " @@@@@@%%##                        +######### ",
      " %@@@%######                       #########* ",
      "  %%#########*                   *##########  ",
      "   ############*               *###########+  ",
      "    *#############**       **#############*   ",
      "      ###################################     ",
      "       *###############################*      ",
      "         *###########################*        ",
      "            *#####################*           ",
      "                **###########**               ",
    ].join('\n'),
    },
    {
      id: 'deepseek',
      name: 'DeepSeek',
    art: [
      "                                                           ",
      "                           **           **                 ",
      "            *************####*         *****               ",
      "        ****#################*         *###***         +***",
      "     +**#####################**        *######** +*******##",
      "    **#########################**      **######**#######***",
      "   **############################**     **##############** ",
      "  *################################**     **##########**   ",
      "***##################################**    **#####****+    ",
      "*************##########################**+ **###**         ",
      "*****         ***#############******#####***####*+         ",
      "##***            ***##########***+****##########*          ",
      "###**               **#########***   **########**          ",
      "*###*                 **#########*    **######**+          ",
      "***#*+                 +**########******######*+           ",
      "***#***                  **########****######**            ",
      "++**#**+                  **################**             ",
      "  **##**+                  ***#############**              ",
      "   **##***          ++       **##########***               ",
      "    ***##**+       *****      ***########*+                ",
      "     +***##***     +**##**+     ***#####***                ",
      "       +**###********#####***+   ***#####*****+            ",
      "         +***#####*##########*****************             ",
      "           +*******##########*****+                        ",
      "               ++*************+                            ",
      "                                                           ",
    ].join('\n'),
    },
    {
      id: 'linux',
      name: 'Linux',
    art: [
      "                 +**######**                ",
      "               +**#########**+              ",
      "               **###########**+             ",
      "               *#############**             ",
      "              +*****##*****###*             ",
      "              ++*******+***###*             ",
      "              +*****++++***###*             ",
      "              ++**       +*###*             ",
      "              +***+    ++**###*+            ",
      "             +****++++++++***#**+           ",
      "            +****+         +*###*+          ",
      "           +**#*+           **###**+        ",
      "          +*##**            +**###**+       ",
      "         *****++             +**###**+      ",
      "        +**#**                +****#**+     ",
      "       +*****+                ++***##**     ",
      "      +*****++                  +***##*+    ",
      "      +*#**++                  ++****#*+    ",
      "      +****+                  +********+    ",
      "     +++++**++               ++*******++    ",
      "   +++     ****+            +++ +*+++  ++   ",
      " ++        +****++          ++         ++   ",
      " ++          +***+          ++           +  ",
      " ++           ++++         +++           ++ ",
      " ++            ++++++++++***+          +++  ",
      " +++  +        ++***********+       +++++   ",
      "  ++++++++     ++++++++++++++     +++       ",
      "         ++++++++           +++++++         ",
    ].join('\n'),
    },
  ];

  const pickEggLogo = () => {
    let last = -1;
    try {
      const stored = parseInt(window.localStorage.getItem(EGG_LOGO_KEY), 10);
      if (Number.isFinite(stored) && stored >= 0 && stored < EGG_LOGOS.length) last = stored;
    } catch (err) {
      // localStorage unavailable: still pick a random logo for this load
    }
    let index;
    if (last < 0) {
      index = Math.floor(Math.random() * EGG_LOGOS.length);
    } else {
      index = Math.floor(Math.random() * (EGG_LOGOS.length - 1));
      if (index >= last) index += 1;
    }
    try {
      window.localStorage.setItem(EGG_LOGO_KEY, String(index));
    } catch (err) {
      // ignore storage failures
    }
    return EGG_LOGOS[index];
  };

  const currentLogo = pickEggLogo();
  const logo3d = { built: false, model: null, raf: 0, stopped: true, initialText: currentLogo.art };
  if (logoEl) logoEl.textContent = currentLogo.art;
  if (eggScreen) {
    eggScreen.setAttribute('aria-label', `${currentLogo.name} ASCII art`);
    if (asciiStage) {
      asciiStage.setAttribute('role', 'img');
      asciiStage.setAttribute('aria-label', `ASCII art: two hands framing the ${currentLogo.name} logo`);
    }
  }

  const buildLogoModel = () => {
    if (!logoEl || logo3d.built) return;
    const raw = (logo3d.initialText || logoEl.textContent).replace(/^\n+/, '').replace(/\n+$/, '');
    const lines = raw.split('\n');
    const rows = lines.length;
    const cols = lines.reduce((m, line) => Math.max(m, line.length), 0);
    const mask = new Float32Array(cols * rows);
    const albedo = new Float32Array(cols * rows);
    const density = {};
    for (let i = 0; i < LOGO_CHARS.length; i += 1) {
      density[LOGO_CHARS[i]] = i / (LOGO_CHARS.length - 1);
    }
    lines.forEach((line, y) => {
      for (let x = 0; x < cols; x += 1) {
        const ch = line[x] || ' ';
        if (ch !== ' ' && ch !== '\t') {
          mask[y * cols + x] = 1;
          albedo[y * cols + x] = density[ch] || 0.5;
        }
      }
    });

    const sample = (arr, u, v) => {
      if (u < 0 || v < 0 || u > cols - 1 || v > rows - 1) return 0;
      const x0 = Math.floor(u);
      const y0 = Math.floor(v);
      const x1 = x0 + 1 < cols ? x0 + 1 : cols - 1;
      const y1 = y0 + 1 < rows ? y0 + 1 : rows - 1;
      const fx = u - x0;
      const fy = v - y0;
      const top = arr[y0 * cols + x0] * (1 - fx) + arr[y0 * cols + x1] * fx;
      const bottom = arr[y1 * cols + x0] * (1 - fx) + arr[y1 * cols + x1] * fx;
      return top * (1 - fy) + bottom * fy;
    };

    const W = 72;
    const CA = 1.8; // char cell height/width ratio
    const H = Math.max(24, Math.round((W * rows) / cols));
    const T = 11; // extrusion thickness (in column units)
    const maxW = W - 6;
    const maxH = (H - 1) * CA - 3.2;
    const S = Math.min(maxW / (cols - 1), maxH / ((rows - 1) * CA));
    const halfX = ((cols - 1) / 2) * S;
    const halfY = ((rows - 1) / 2) * S * CA;
    let lx = -0.38;
    let ly = -0.55;
    let lz = 0.74;
    const len = Math.hypot(lx, ly, lz);
    lx /= len;
    ly /= len;
    lz /= len;

    logo3d.model = { W, H, CA, T, S, cols, rows, halfX, halfY, mask, albedo, sample, light: [lx, ly, lz] };
    logo3d.built = true;
  };

  const clipRange = (lo, hi, a, b, mn, mx) => {
    if (Math.abs(b) < 1e-7) {
      return a >= mn - 1e-9 && a <= mx + 1e-9 ? [lo, hi] : null;
    }
    let t1 = (mn - a) / b;
    let t2 = (mx - a) / b;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > lo) lo = t1;
    if (t2 < hi) hi = t2;
    return lo <= hi ? [lo, hi] : null;
  };

  const renderLogoFrame = (theta, alpha) => {
    const m = logo3d.model;
    const { W, H, CA, T, S, cols, rows, halfX, halfY, mask, albedo, sample, light } = m;
    const ct = Math.cos(theta);
    const st = Math.sin(theta);
    const ca = Math.cos(alpha);
    const sa = Math.sin(alpha);
    const out = new Array(H);
    const halfT = T / 2;
    const maxIdx = LOGO_CHARS.length - 1;

    for (let r = 0; r < H; r += 1) {
      const yw = (r - (H - 1) / 2) * CA;
      const row = new Array(W);
      for (let c = 0; c < W; c += 1) {
        const xw = c - (W - 1) / 2;
        // local coords = a + b * zw  (inverse of Rx(alpha) * Ry(theta))
        const ax = xw * ct + yw * sa * st;
        const bx = -ca * st;
        const ay = yw * ca;
        const by = sa;
        const az = xw * st - yw * sa * ct;
        const bz = ca * ct;

        let iv = clipRange(-80, 80, ax, bx, -halfX, halfX);
        if (!iv) { row[c] = ' '; continue; }
        iv = clipRange(iv[0], iv[1], ay, by, -halfY, halfY);
        if (!iv) { row[c] = ' '; continue; }
        iv = clipRange(iv[0], iv[1], az, bz, -halfT, halfT);
        if (!iv) { row[c] = ' '; continue; }

        const lo = iv[0];
        let zw = iv[1];
        const step = 0.55;
        let hu = 0;
        let hv = 0;
        let hz = 0;
        let hit = false;
        while (zw >= lo) {
          const lx = ax + bx * zw;
          const ly = ay + by * zw;
          const lz = az + bz * zw;
          const u = lx / S + (cols - 1) / 2;
          const v = ly / (S * CA) + (rows - 1) / 2;
          if (u >= 0 && u <= cols - 1 && v >= 0 && v <= rows - 1 && sample(mask, u, v) > 0.47) {
            hu = u;
            hv = v;
            hz = lz;
            hit = true;
            break;
          }
          zw -= step;
        }
        if (!hit) { row[c] = ' '; continue; }

        const onFace = Math.abs(Math.abs(hz) - halfT) < 1.05;
        let nx = 0;
        let ny = 0;
        let nz = 0;
        let albedoVal = 1;
        if (onFace) {
          nz = hz >= 0 ? 1 : -1;
          const a = sample(albedo, hu, hv);
          albedoVal = 0.45 + 0.55 * Math.max(0.1, Math.min(1, a * 1.25));
        } else {
          const e = 0.65;
          const gu = (sample(mask, hu + e, hv) - sample(mask, hu - e, hv)) / (2 * e) / S;
          const gv = (sample(mask, hu, hv + e) - sample(mask, hu, hv - e)) / (2 * e) / (S * CA);
          nx = -gu;
          ny = -gv;
          const nl = Math.hypot(nx, ny);
          if (nl < 1e-5) { nx = 0; ny = 1; } else { nx /= nl; ny /= nl; }
          nz = 0;
        }

        // local normal -> world: Rx(alpha) * Ry(theta)
        const nx1 = nx * ct + nz * st;
        const ny1 = ny;
        const nz1 = -nx * st + nz * ct;
        const nx2 = nx1;
        const ny2 = ny1 * ca - nz1 * sa;
        const nz2 = ny1 * sa + nz1 * ca;
        const lam = Math.max(0, nx2 * light[0] + ny2 * light[1] + nz2 * light[2]);
        let br;
        if (onFace) {
          br = (0.28 + 0.72 * lam) * albedoVal;
        } else {
          br = 0.32 + 0.68 * lam;
        }
        br = Math.max(0, Math.min(1, br));
        const ci = Math.max(1, Math.min(maxIdx, Math.round(br * maxIdx)));
        row[c] = LOGO_CHARS[ci];
      }
      out[r] = row.join('');
    }
    return out.join('\n');
  };

  const startLogo3D = () => {
    if (!logoEl || eggReduced) return;
    buildLogoModel();
    if (!logo3d.model) return;
    logo3d.stopped = false;
    logoEl.classList.add('is-3d');
    const start = performance.now();
    let last = 0;
    logoEl.textContent = renderLogoFrame(0, -0.16);
    const tick = (now) => {
      if (logo3d.stopped) return;
      if (now - last >= 31) {
        const t = (now - start) / 1000;
        const tau = Math.max(0, t - 0.35);
        const theta = 0.88 * (tau - 0.45 * (1 - Math.exp(-tau / 0.45)));
        const alpha = -0.16 + 0.055 * Math.sin(t * 0.75);
        logoEl.textContent = renderLogoFrame(theta, alpha);
        last = now;
      }
      logo3d.raf = requestAnimationFrame(tick);
    };
    logo3d.raf = requestAnimationFrame(tick);
  };

  const stopLogo3D = () => {
    logo3d.stopped = true;
    if (logo3d.raf) {
      cancelAnimationFrame(logo3d.raf);
      logo3d.raf = 0;
    }
    if (logoEl) {
      logoEl.classList.remove('is-3d');
      if (logo3d.initialText != null) logoEl.textContent = logo3d.initialText;
    }
  };

  const eggDisabledOnDevice = () =>
    window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 640;

  function openEgg() {
    if (!eggScreen || eggOpen || eggDisabledOnDevice()) return;
    eggOpen = true;
    eggScreen.classList.remove('is-closing');
    eggScreen.style.setProperty('--px', '0');
    eggScreen.style.setProperty('--py', '0');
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
      startLogo3D();
    }, 230));

    eggTimers.push(setTimeout(() => {
      if (shatterLayer) shatterLayer.replaceChildren();
    }, 1750));
  }

  function closeEgg() {
    if (!eggOpen || !eggScreen) return;
    eggOpen = false;
    clearEggTimers();
    stopLogo3D();
    eggScreen.classList.add('is-closing');
    eggScreen.classList.remove('is-open');
    eggScreen.style.setProperty('--px', '0');
    eggScreen.style.setProperty('--py', '0');
    document.body.classList.remove('egg-locked', 'is-shattering');
    document.documentElement.classList.remove('egg-locked');
    setPageInert(false);
    if (shatterLayer) shatterLayer.replaceChildren();
    if (eggTrigger) eggTrigger.focus({ preventScroll: true });
    eggScreen.setAttribute('aria-hidden', 'true');
    eggTimers.push(setTimeout(() => {
      eggScreen.classList.remove('is-closing');
    }, 420));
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
    eggScreen.addEventListener('pointermove', (e) => {
      if (!eggOpen || eggReduced) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      eggScreen.style.setProperty('--px', nx.toFixed(3));
      eggScreen.style.setProperty('--py', ny.toFixed(3));
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && eggOpen) closeEgg();
  });
})();
