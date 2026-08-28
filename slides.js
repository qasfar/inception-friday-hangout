(() => {
  'use strict';

  const deck = document.getElementById('deck');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const progressBar = document.getElementById('progressBar');
  const counter = document.getElementById('slideCounter');
  const prevButton = document.getElementById('prevButton');
  const nextButton = document.getElementById('nextButton');
  const menuButton = document.getElementById('menuButton');
  const menuClose = document.getElementById('menuClose');
  const slideMenu = document.getElementById('slideMenu');
  const menuList = document.getElementById('slideMenuList');
  const menuBackdrop = document.getElementById('menuBackdrop');
  const fullscreenButton = document.getElementById('fullscreenButton');
  const modeButton = document.getElementById('modeButton');
  const modeLabel = document.getElementById('modeLabel');
  const menuModeText = document.getElementById('menuModeText');
  const liveRegion = document.getElementById('liveRegion');

  let compactMode = new URLSearchParams(window.location.search).get('mode') === 'compact';
  let currentSlide = 0;

  function visibleSlides() {
    return slides.filter((slide) => !(compactMode && slide.hasAttribute('data-full-only')));
  }

  function formatNumber(number) {
    return String(number).padStart(2, '0');
  }

  function setBaseReveal(slide) {
    const firstStep = slide.querySelectorAll('[data-step="1"]');
    firstStep.forEach((element) => element.classList.add('is-revealed'));
  }

  function revealNextStep() {
    const slide = slides[currentSlide];
    const hidden = Array.from(slide.querySelectorAll('[data-step]:not(.is-revealed)'));
    if (!hidden.length) return false;
    const nextStep = Math.min(...hidden.map((element) => Number(element.dataset.step)));
    hidden.filter((element) => Number(element.dataset.step) === nextStep).forEach((element) => element.classList.add('is-revealed'));
    liveRegion.textContent = `مرحله ${nextStep} نمایش داده شد`;
    return true;
  }

  function hideLastStep() {
    const slide = slides[currentSlide];
    const revealed = Array.from(slide.querySelectorAll('[data-step].is-revealed'));
    const stepNumbers = [...new Set(revealed.map((element) => Number(element.dataset.step)))].sort((a, b) => b - a);
    if (!stepNumbers.length || stepNumbers[0] <= 1) return false;
    revealed.filter((element) => Number(element.dataset.step) === stepNumbers[0]).forEach((element) => element.classList.remove('is-revealed'));
    liveRegion.textContent = `مرحله ${stepNumbers[0]} پنهان شد`;
    return true;
  }

  function nearestVisibleIndex(index, direction = 1) {
    if (!compactMode || !slides[index]?.hasAttribute('data-full-only')) return index;
    let cursor = index;
    while (cursor >= 0 && cursor < slides.length) {
      cursor += direction;
      if (slides[cursor] && !slides[cursor].hasAttribute('data-full-only')) return cursor;
    }
    cursor = index;
    while (cursor >= 0 && cursor < slides.length) {
      cursor -= direction;
      if (slides[cursor] && !slides[cursor].hasAttribute('data-full-only')) return cursor;
    }
    return 0;
  }

  function updateDeckState(updateHash = true) {
    const active = slides[currentSlide];
    const visible = visibleSlides();
    const visiblePosition = visible.indexOf(active);

    slides.forEach((slide, index) => {
      const isActive = index === currentSlide;
      slide.classList.toggle('is-active', isActive);
      slide.hidden = !isActive;
      slide.setAttribute('aria-hidden', String(!isActive));
      if (isActive) setBaseReveal(slide);
    });

    progressBar.style.width = `${((visiblePosition + 1) / visible.length) * 100}%`;
    counter.textContent = `${formatNumber(visiblePosition + 1)} / ${formatNumber(visible.length)}`;
    prevButton.disabled = visiblePosition <= 0;
    nextButton.disabled = visiblePosition >= visible.length - 1 && !active.querySelector('[data-step]:not(.is-revealed)');
    document.title = `${formatNumber(currentSlide + 1)} — ${active.dataset.title} | TechStore`;

    menuList.querySelectorAll('button').forEach((button, index) => {
      button.classList.toggle('is-current', index === currentSlide);
      button.setAttribute('aria-current', index === currentSlide ? 'true' : 'false');
      button.parentElement.classList.toggle('is-hidden', compactMode && slides[index].hasAttribute('data-full-only'));
    });

    if (updateHash) {
      const url = new URL(window.location.href);
      if (compactMode) url.searchParams.set('mode', 'compact');
      else url.searchParams.delete('mode');
      url.hash = active.id;
      window.history.replaceState(null, '', url);
    }

    liveRegion.textContent = `اسلاید ${visiblePosition + 1} از ${visible.length}: ${active.dataset.title}`;
  }

  function goToSlide(index, direction = 1) {
    if (index < 0 || index >= slides.length) return;
    currentSlide = nearestVisibleIndex(index, direction);
    updateDeckState();
  }

  function next() {
    if (revealNextStep()) {
      updateDeckState(false);
      return;
    }
    const visible = visibleSlides();
    const position = visible.indexOf(slides[currentSlide]);
    if (position < visible.length - 1) goToSlide(slides.indexOf(visible[position + 1]), 1);
  }

  function previous() {
    if (hideLastStep()) {
      updateDeckState(false);
      return;
    }
    const visible = visibleSlides();
    const position = visible.indexOf(slides[currentSlide]);
    if (position > 0) goToSlide(slides.indexOf(visible[position - 1]), -1);
  }

  function buildMenu() {
    const fragment = document.createDocumentFragment();
    slides.forEach((slide, index) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.innerHTML = `<span>${formatNumber(index + 1)}</span><b>${slide.dataset.title}</b>`;
      button.addEventListener('click', () => {
        goToSlide(index);
        closeMenu();
      });
      item.appendChild(button);
      fragment.appendChild(item);
    });
    menuList.appendChild(fragment);
  }

  function openMenu() {
    slideMenu.classList.add('is-open');
    slideMenu.setAttribute('aria-hidden', 'false');
    menuBackdrop.hidden = false;
    menuButton.setAttribute('aria-expanded', 'true');
    menuClose.focus();
  }

  function closeMenu(returnFocus = true) {
    slideMenu.classList.remove('is-open');
    slideMenu.setAttribute('aria-hidden', 'true');
    menuBackdrop.hidden = true;
    menuButton.setAttribute('aria-expanded', 'false');
    if (returnFocus) menuButton.focus();
  }

  function toggleCompactMode() {
    compactMode = !compactMode;
    document.body.classList.toggle('compact-mode', compactMode);
    modeLabel.textContent = compactMode ? 'Compact' : 'Full';
    menuModeText.textContent = compactMode ? 'نسخه فشرده · ۲۰ توقف' : 'نسخه کامل · ۳۰ اسلاید';
    currentSlide = nearestVisibleIndex(currentSlide, -1);
    updateDeckState();
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await deck.requestFullscreen();
      else await document.exitFullscreen();
    } catch (_error) {
      liveRegion.textContent = 'مرورگر اجازهٔ نمایش تمام‌صفحه را نداد.';
    }
  }

  function initializeFromHash() {
    const id = window.location.hash.slice(1);
    const hashIndex = slides.findIndex((slide) => slide.id === id);
    currentSlide = nearestVisibleIndex(hashIndex >= 0 ? hashIndex : 0, 1);
  }

  function isTypingTarget(target) {
    return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
  }

  function handleKeyboard(event) {
    if (isTypingTarget(event.target)) return;
    const key = event.key.toLowerCase();

    if (key === 'escape') {
      if (slideMenu.classList.contains('is-open')) closeMenu();
      else if (document.fullscreenElement) document.exitFullscreen();
      return;
    }
    if (key === 'm') { event.preventDefault(); slideMenu.classList.contains('is-open') ? closeMenu() : openMenu(); return; }
    if (key === 'f') { event.preventDefault(); toggleFullscreen(); return; }
    if (key === 'home') { event.preventDefault(); goToSlide(slides.indexOf(visibleSlides()[0])); return; }
    if (key === 'end') { event.preventDefault(); const visible = visibleSlides(); goToSlide(slides.indexOf(visible[visible.length - 1]), -1); return; }
    if (key === 'arrowleft' || key === 'pagedown' || key === ' ') { event.preventDefault(); next(); return; }
    if (key === 'arrowright' || key === 'pageup') { event.preventDefault(); previous(); return; }

    if (slides[currentSlide].id === 'slide-03' && /^[1-4۱-۴]$/.test(event.key)) {
      const normalized = '۱۲۳۴'.includes(event.key) ? '۱۲۳۴'.indexOf(event.key) : Number(event.key) - 1;
      document.querySelector(`[data-poll="${normalized}"]`)?.click();
    }
    if (slides[currentSlide].id === 'slide-04' && (key === 'g' || key === 'a')) {
      document.querySelector(`[data-ranking-mode="${key === 'g' ? 'guest' : 'ali'}"]`)?.click();
    }
  }

  function initPoll() {
    const votes = [0, 0, 0, 0];
    let selected = null;
    document.querySelectorAll('[data-poll]').forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.poll);
        if (selected !== null && selected !== index) votes[selected] = Math.max(0, votes[selected] - 1);
        if (selected !== index) votes[index] += 1;
        selected = index;
        const total = Math.max(1, votes.reduce((sum, vote) => sum + vote, 0));
        document.querySelectorAll('[data-poll]').forEach((option) => {
          const optionIndex = Number(option.dataset.poll);
          option.classList.toggle('is-selected', optionIndex === selected);
          option.style.setProperty('--poll-width', `${(votes[optionIndex] / total) * 100}%`);
          option.setAttribute('aria-pressed', String(optionIndex === selected));
        });
      });
    });
  }

  const productCatalog = {
    mouse: { icon: '🖱️', name: 'Gaming Mouse' },
    headset: { icon: '🎧', name: 'Gaming Headset' },
    keyboard: { icon: '⌨️', name: 'Mechanical Keyboard' },
    bag: { icon: '🎒', name: 'Laptop Bag' },
    cooling: { icon: '❄️', name: 'Cooling Pad' },
    hub: { icon: '🔌', name: 'USB Hub' },
    office: { icon: '⌨️', name: 'Office Keyboard' }
  };

  function initRanking() {
    const rankings = {
      guest: ['mouse', 'keyboard', 'headset', 'bag', 'cooling'],
      ali: ['headset', 'mouse', 'keyboard', 'cooling', 'bag']
    };
    const list = document.getElementById('rankingList');
    function render(mode) {
      list.replaceChildren(...rankings[mode].map((id, index) => {
        const item = document.createElement('li');
        item.innerHTML = `<b>#${index + 1}</b><span>${productCatalog[id].icon} ${productCatalog[id].name}</span>`;
        return item;
      }));
      document.querySelectorAll('[data-ranking-mode]').forEach((button) => button.classList.toggle('is-selected', button.dataset.rankingMode === mode));
    }
    document.querySelectorAll('[data-ranking-mode]').forEach((button) => button.addEventListener('click', () => render(button.dataset.rankingMode)));
    render('guest');
  }

  function initPopularity() {
    document.querySelectorAll('[data-pop-mode]').forEach((button) => button.addEventListener('click', () => {
      document.querySelectorAll('[data-pop-mode]').forEach((item) => item.classList.toggle('is-selected', item === button));
      document.getElementById('popularityPodium').dataset.mode = button.dataset.popMode;
    }));
  }

  function initWeights() {
    const defaults = [1, 2, 4, 8];
    const ranges = Array.from(document.querySelectorAll('[data-weight]'));
    const update = () => {
      const values = ranges.map((range) => Number(range.value));
      ranges.forEach((range, index) => range.parentElement.querySelector('output').value = values[index]);
      document.getElementById('interestScore').textContent = values.reduce((sum, value) => sum + value, 0);
    };
    ranges.forEach((range) => range.addEventListener('input', update));
    document.getElementById('weightReset').addEventListener('click', () => { ranges.forEach((range, index) => range.value = defaults[index]); update(); });
    update();
  }

  function initPersonalRail() {
    const rails = {
      guest: [['mouse', 'Popular'], ['office', 'Popular'], ['hub', 'Useful accessory']],
      ali: [['headset', 'Gaming interest'], ['keyboard', 'Related behavior'], ['cooling', 'After laptop purchase']]
    };
    const rail = document.getElementById('personalRail');
    function render(mode) {
      rail.replaceChildren(...rails[mode].map(([id, reason]) => {
        const card = document.createElement('article');
        card.className = 'personal-card';
        card.innerHTML = `<span>${productCatalog[id].icon}</span><b>${productCatalog[id].name}</b><small>${reason}</small>`;
        return card;
      }));
      document.querySelectorAll('[data-rail-mode]').forEach((button) => button.classList.toggle('is-selected', button.dataset.railMode === mode));
    }
    document.querySelectorAll('[data-rail-mode]').forEach((button) => button.addEventListener('click', () => render(button.dataset.railMode)));
    render('guest');
  }

  function initContentLab() {
    const baseScores = {
      gaming: [['headset', 72], ['mouse', 64], ['office', 8]],
      nvidia: [['cooling', 70], ['headset', 38], ['mouse', 25]],
      performance: [['cooling', 76], ['keyboard', 62], ['headset', 42]],
      wireless: [['mouse', 81], ['headset', 73], ['keyboard', 31]]
    };
    const container = document.getElementById('similarProducts');
    function render(tag) {
      container.replaceChildren(...baseScores[tag].map(([id, score], index) => {
        const card = document.createElement('div');
        card.className = `similar-card${index === 2 ? ' low' : ''}`;
        card.innerHTML = `<span>${productCatalog[id].icon}</span><b>${productCatalog[id].name}</b><strong>${score}%</strong>`;
        return card;
      }));
      document.querySelectorAll('[data-tag]').forEach((button) => button.classList.toggle('is-selected', button.dataset.tag === tag));
    }
    document.querySelectorAll('[data-tag]').forEach((button) => button.addEventListener('click', () => render(button.dataset.tag)));
    render('gaming');
  }

  function initHybrid() {
    const scenarios = {
      'new-user': { popularity: 85, content: 70, collaborative: 18 },
      'new-item': { popularity: 42, content: 92, collaborative: 12 },
      returning: { popularity: 58, content: 76, collaborative: 88 }
    };
    function render(name) {
      const values = scenarios[name];
      Object.entries(values).forEach(([signal, value]) => {
        const row = document.querySelector(`[data-signal="${signal}"]`);
        row.style.setProperty('--signal-height', `${Math.max(5, value / 5)}px`);
        row.style.setProperty('--signal-opacity', String(Math.max(.22, value / 100)));
        row.querySelector('output').value = value > 70 ? 'قوی' : value > 35 ? 'متوسط' : 'کم';
      });
      document.querySelectorAll('[data-scenario]').forEach((button) => button.classList.toggle('is-selected', button.dataset.scenario === name));
    }
    document.querySelectorAll('[data-scenario]').forEach((button) => button.addEventListener('click', () => render(button.dataset.scenario)));
    render('new-user');
  }

  function initArchitectureToggle() {
    const target = document.getElementById('architectureToggle');
    function render(mode) {
      if (mode === 'module') {
        target.innerHTML = '<div class="arch-box backend"><b>Backend</b><div class="nested">Recommendation Module</div></div>';
      } else {
        target.innerHTML = '<div class="service-scene"><div class="arch-box"><b>Backend</b><small>API Contract</small></div><i>→</i><div class="arch-box"><b>Recommendation Service</b><small>Python / ML if needed</small></div></div>';
      }
      document.querySelectorAll('[data-arch-mode]').forEach((button) => button.classList.toggle('is-selected', button.dataset.archMode === mode));
    }
    document.querySelectorAll('[data-arch-mode]').forEach((button) => button.addEventListener('click', () => render(button.dataset.archMode)));
    render('module');
  }

  function initRealtime() {
    const button = document.getElementById('realtimeButton');
    const note = document.getElementById('realtimeNote');
    button.addEventListener('click', () => {
      note.textContent = 'Real-time rail updated: Mouse signal وارد Ranking شد';
      button.textContent = 'Signal received ✓';
      setTimeout(() => { button.textContent = 'Ali clicks Mouse'; }, 1800);
    });
  }

  function initMetarank() {
    const before = ['keyboard', 'bag', 'mouse', 'headset'];
    const after = ['mouse', 'headset', 'keyboard', 'bag'];
    let ranked = false;
    const products = document.getElementById('metarankProducts');
    const log = document.getElementById('metarankLog');
    function render(order) {
      products.replaceChildren(...order.map((id, index) => {
        const item = document.createElement('div');
        item.className = 'meta-product';
        item.innerHTML = `<span>${productCatalog[id].icon}</span><b>${productCatalog[id].name}</b><em>#${index + 1}</em>`;
        return item;
      }));
    }
    document.getElementById('metarankEvent').addEventListener('click', () => {
      ranked = !ranked;
      log.textContent = ranked ? '/feedback ✓  →  /rank/demo ✓' : 'Demo reset: general ranking';
      render(ranked ? after : before);
    });
    document.getElementById('metarankRecommend').addEventListener('click', () => {
      log.textContent = '/recommend/demo → Cooling Pad';
      const order = ranked ? [...after] : [...before];
      if (!order.includes('cooling')) order.splice(2, 0, 'cooling');
      render(order);
    });
    render(before);
  }

  function bindEvents() {
    nextButton.addEventListener('click', next);
    prevButton.addEventListener('click', previous);
    menuButton.addEventListener('click', openMenu);
    menuClose.addEventListener('click', () => closeMenu());
    menuBackdrop.addEventListener('click', () => closeMenu());
    fullscreenButton.addEventListener('click', toggleFullscreen);
    modeButton.addEventListener('click', toggleCompactMode);
    document.addEventListener('keydown', handleKeyboard);
    window.addEventListener('hashchange', () => {
      const index = slides.findIndex((slide) => slide.id === window.location.hash.slice(1));
      if (index >= 0 && index !== currentSlide) goToSlide(index);
    });
    document.addEventListener('fullscreenchange', () => {
      fullscreenButton.textContent = document.fullscreenElement ? '⊡' : '⛶';
      fullscreenButton.setAttribute('aria-label', document.fullscreenElement ? 'خروج از تمام‌صفحه' : 'نمایش تمام‌صفحه');
    });
  }

  buildMenu();
  document.body.classList.toggle('compact-mode', compactMode);
  modeLabel.textContent = compactMode ? 'Compact' : 'Full';
  menuModeText.textContent = compactMode ? 'نسخه فشرده · ۲۰ توقف' : 'نسخه کامل · ۳۰ اسلاید';
  initializeFromHash();
  bindEvents();
  initPoll();
  initRanking();
  initPopularity();
  initWeights();
  initPersonalRail();
  initContentLab();
  initHybrid();
  initArchitectureToggle();
  initRealtime();
  initMetarank();
  updateDeckState(false);
})();
