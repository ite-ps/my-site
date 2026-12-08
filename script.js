(() => {
  // Плавное появление элементов при загрузке и скролле
  const revealItems = document.querySelectorAll('.reveal');
  const showItem = (el) => el.classList.add('is-in');

  const introEnabled = document.documentElement.classList.contains('intro-anim');
  const terminalCard = document.querySelector('.terminal');
  const stackCard = document.getElementById('stack');
  const termBoot = document.getElementById('term-boot');
  const bootCmdEl = document.getElementById('boot-cmd');
  const bootLines = termBoot ? Array.from(termBoot.querySelectorAll('.term-line')) : [];

  const deferStack = Boolean(
    introEnabled && terminalCard && stackCard && termBoot && bootCmdEl && bootLines.length
  );

  let bootStarted = false;
  let bootDone = !deferStack;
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
    if (stackCard) showItem(stackCard);
  };

  const startTerminalIntro = () => {
    if (!deferStack || bootStarted || bootDone) return;
    bootStarted = true;

    const command = 'fastfetch';
    bootCmdEl.textContent = '';
    termBoot.classList.add('is-ready');
    bootCmdEl.classList.add('is-typing');

    const startDelay = 120120;
    const typeStep = 4545;

    for (let i = 1; i <= command.length; i += 1) {
      scheduleBoot(() => {
        bootCmdEl.textContent = command.slice(0, i);
      }, startDelay + i * typeStep);
    }

    const afterTyping = startDelay + command.length * typeStep + 110110;
    scheduleBoot(() => {
      bootCmdEl.classList.remove('is-typing');
    }, afterTyping);

    const lineStep = 6565;
    bootLines.forEach((line, index) => {
      scheduleBoot(() => {
        line.classList.add('is-shown');
      }, afterTyping + 7070 + index * lineStep);
    });

    const stackRevealDelay = afterTyping + 7070 + (bootLines.length - 1) * lineStep + 220220;
    scheduleBoot(() => {
      bootDone = true;
      showItem(stackCard);
    }, stackRevealDelay);
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          if (deferStack && entry.target === stackCard) {
            const termRect = terminalCard.getBoundingClientRect();
            if (termRect.bottom < 0) {
              finishBootImmediately();
              observer.unobserve(stackCard);
            }
            return;
          }

          showItem(entry.target);
          observer.unobserve(entry.target);

          if (deferStack && entry.target === terminalCard) {
            startTerminalIntro();
          }
        });
      },
      { threshold: 0.1 }
    );

    revealItems.forEach((el) => observer.observe(el));

    // Сразу показываем видимые в первом экране элементы
    requestAnimationFrame(() => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      revealItems.forEach((el) => {
        if (deferStack && el === stackCard) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < vh && rect.bottom > 0) {
          showItem(el);
          observer.unobserve(el);
          if (deferStack && el === terminalCard) {
            startTerminalIntro();
          }
        }
      });
    });
  } else {
    revealItems.forEach(showItem);
    finishBootImmediately();
  }

  // Свечение карточек за курсором
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  // Живые часы (локальное время посетителя)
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

  // Актуальный год в подвале
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Всплывающее уведомление (toast)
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

  // Копирование текста в буфер обмена с fallback
  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // fallback ниже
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

  // Кнопка копирования Discord
  const discordBtn = document.getElementById('copy-discord');
  if (discordBtn) {
    discordBtn.addEventListener('click', async () => {
      const handle = discordBtn.dataset.discord || '_ite_ps';
      const ok = await copyText(handle);
      showToast(ok ? `Discord скопирован: ${handle}` : `Discord: ${handle}`);
    });
  }

  // Интерактивный терминал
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
        ['fastfetch', 'характеристики ноутбука'],
        ['whoami', 'краткий профиль'],
        ['stack', 'инструменты и ОС'],
        ['socials', 'Telegram, GitHub и Discord'],
        ['discord', 'скопировать Discord (_ite_ps)'],
        ['ls', 'файлы в ~/ite'],
        ['date', 'текущие дата и время'],
        ['uname', 'сведения о системе'],
        ['echo <текст>', 'вывести строку в терминал'],
        ['clear', 'очистить вывод'],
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
        showToast(ok ? 'Discord скопирован: _ite_ps' : 'Discord: _ite_ps');
        const msg = ok
          ? 'Discord (_ite_ps) скопирован в буфер обмена.'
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
        `Команда «${cmd}» не найдена. Введите help для списка команд.`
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
        const current = termInput.value.trim().toLowerCase();
        if (!current || current.includes(' ')) return;
        const match = commandsList.find((name) => name.startsWith(current));
        if (match) {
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
