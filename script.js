(() => {
  // Плавное появление элементов при загрузке и скролле
  const revealItems = document.querySelectorAll('.reveal');
  const showItem = (el) => el.classList.add('is-in');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            showItem(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    revealItems.forEach((el) => observer.observe(el));

    // Сразу показываем видимые в первом экране элементы (плавно через CSS-transition)
    requestAnimationFrame(() => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      revealItems.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < vh && rect.bottom > 0) {
          showItem(el);
          observer.unobserve(el);
        }
      });
    });
  } else {
    revealItems.forEach(showItem);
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
    const formatted = now.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    timeEl.textContent = formatted;
  };

  updateClock();
  setInterval(updateClock, 1000);

  // Актуальный год в подвале
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
