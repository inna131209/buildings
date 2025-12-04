document.addEventListener('DOMContentLoaded', () => {

  /**
   * Универсальная функция для создания слайдера
   * @param {Object} config - настройки слайдера
   */
  function initSlider(config) {
    // 1. Находим основной трек слайдера по ID
    const sliderTrack = document.getElementById(config.trackId);
    
    // Если трека нет на странице, выходим (защита от ошибок)
    if (!sliderTrack) return;

    // Находим родительскую секцию, чтобы искать элементы управления внутри неё
    // Это позволяет не зависеть от уникальных ID кнопок, если их нет
    const section = sliderTrack.closest('section');

    // Находим кнопки. 
    // Приоритет 1: Ищем по переданному ID.
    // Приоритет 2: Ищем по классу внутри той же секции.
    const prevButton = config.prevBtnId 
        ? document.getElementById(config.prevBtnId) 
        : section.querySelector('.prev-button');

    const nextButton = config.nextBtnId 
        ? document.getElementById(config.nextBtnId) 
        : section.querySelector('.next-button');

    // Находим прогресс-бар и индикатор текста
    const progressIndicator = config.indicatorId 
        ? document.getElementById(config.indicatorId) 
        : section.querySelector('.progress-indicator');

    const progressBar = config.progressBarId 
        ? document.getElementById(config.progressBarId) 
        : section.querySelector('.progress-bar');


    // --- Настройки ---
    const SLIDES_TO_SHOW = config.slidesToShow || 1;
    const SLIDES_TO_SCROLL = config.slidesToScroll || 1;
    const TRANSITION_DURATION = 500;

    // Получаем оригинальные слайды (только прямых потомков)
    const originalSlides = Array.from(sliderTrack.children);
    const totalOriginalSlides = originalSlides.length;

    // --- Клонирование (для бесконечной прокрутки) ---
    // Клонируем конец в начало
    for (let i = 0; i < SLIDES_TO_SHOW; i++) {
      const clone = originalSlides[totalOriginalSlides - SLIDES_TO_SHOW + i].cloneNode(true);
      sliderTrack.prepend(clone);
    }
    // Клонируем начало в конец
    for (let i = 0; i < SLIDES_TO_SHOW; i++) {
      const clone = originalSlides[i].cloneNode(true);
      sliderTrack.appendChild(clone);
    }

    // Начинаем не с 0, а с позиции после первых клонов
    let currentIndex = SLIDES_TO_SHOW;
    let isAnimating = false;

    // Расчет ширины одного слайда + отступа (gap)
    function getSlideWidth() {
      const slide = sliderTrack.children[0];
      if (!slide) return 0;
      const trackStyle = window.getComputedStyle(sliderTrack);
      const gap = parseFloat(trackStyle.gap) || 0;
      return slide.offsetWidth + gap;
    }

    // Установка начальной позиции (без анимации)
    function setInitialPosition() {
      const slideWidth = getSlideWidth();
      const offset = -currentIndex * slideWidth;
      sliderTrack.style.transition = 'none';
      sliderTrack.style.transform = `translateX(${offset}px)`;
      updateProgress();
    }

    // --- Логика Прогресс-бара ---
    function updateProgress() {
      // Вычисляем реальный индекс слайда (без учета клонов)
      let realIndex = currentIndex - SLIDES_TO_SHOW;

      // Корректировка индексов при выходе за границы
      if (realIndex < 0) realIndex = totalOriginalSlides - 1;
      if (realIndex >= totalOriginalSlides) realIndex = 0;

      // --- СЦЕНАРИЙ 1: ПОРТФОЛИО ---
      // Если показываем 3 слайда из 6, используем логику "Страниц" (01/02)
      if (SLIDES_TO_SHOW === 3 && totalOriginalSlides === 6) {
        const page = (realIndex < 3) ? 1 : 2;
        if (progressIndicator) progressIndicator.textContent = `0${page}/02`;
        
        // Полоска растет плавно
        const maxSteps = totalOriginalSlides - 1;
        let percentage = (realIndex / maxSteps) * 100;
        if (progressBar) progressBar.style.width = `${percentage}%`;
      } 
      
      // --- СЦЕНАРИЙ 2: ПАРТНЕРЫ (и другие обычные слайдеры) ---
      // Логика: 01/03, 02/03...
      else {
        const currentPage = realIndex + 1;
        
        // Обновляем цифры
        if (progressIndicator) {
          const currentStr = currentPage < 10 ? `0${currentPage}` : currentPage;
          const totalStr = totalOriginalSlides < 10 ? `0${totalOriginalSlides}` : totalOriginalSlides;
          progressIndicator.textContent = `${currentStr}/${totalStr}`;
        }

        // Обновляем полоску (от 0% до 100%)
        if (progressBar) {
          const maxSteps = totalOriginalSlides - 1;
          // Если слайдов больше 1, считаем процент, иначе 100%
          let percentage = maxSteps > 0 ? (realIndex / maxSteps) * 100 : 100;
          progressBar.style.width = `${percentage}%`;
        }
      }
    }

    // --- Движение слайдера ---
    function moveSlider() {
      if (isAnimating) return;
      isAnimating = true;

      const slideWidth = getSlideWidth();
      const offset = -currentIndex * slideWidth;

      sliderTrack.style.transition = `transform ${TRANSITION_DURATION}ms ease-in-out`;
      sliderTrack.style.transform = `translateX(${offset}px)`;
      
      updateProgress();

      // После завершения анимации проверяем зацикливание
      setTimeout(() => {
        checkForLoop();
        isAnimating = false;
      }, TRANSITION_DURATION);
    }

    // Проверка бесконечной прокрутки (телепортация)
    function checkForLoop() {
      const slideWidth = getSlideWidth();
      let needJump = false;

      if (currentIndex >= totalOriginalSlides + SLIDES_TO_SHOW) {
        // Уехали слишком далеко вправо -> прыгаем в начало
        currentIndex = SLIDES_TO_SHOW;
        needJump = true;
      } else if (currentIndex < SLIDES_TO_SHOW) {
        // Уехали слишком далеко влево -> прыгаем в конец
        currentIndex = totalOriginalSlides + SLIDES_TO_SHOW - 1;
        needJump = true;
      }

      if (needJump) {
        sliderTrack.style.transition = 'none'; // Отключаем анимацию для прыжка
        const offset = -currentIndex * slideWidth;
        sliderTrack.style.transform = `translateX(${offset}px)`;
        updateProgress();
      }
    }

    // Навешиваем обработчики на кнопки
    if (nextButton) {
      nextButton.addEventListener('click', () => {
        if (isAnimating) return;
        currentIndex += SLIDES_TO_SCROLL;
        moveSlider();
      });
    }

    if (prevButton) {
      prevButton.addEventListener('click', () => {
        if (isAnimating) return;
        currentIndex -= SLIDES_TO_SCROLL;
        moveSlider();
      });
    }

    // Инициализация при загрузке и ресайзе
    setInitialPosition();
    window.addEventListener('resize', () => setTimeout(setInitialPosition, 100));
  }

  // ==========================================
  // ЗАПУСК СЛАЙДЕРОВ
  // ==========================================

  // 1. Слайдер ПОРТФОЛИО
  // Показываем 3 карточки
  initSlider({
    trackId: 'sliderTrack',       
    indicatorId: 'progressIndicator',
    progressBarId: 'progressBar',
    slidesToShow: 3,
    slidesToScroll: 1
  });

  // 2. Слайдер PARTNERS (Новый)
  // Показываем 1 большую карточку
  initSlider({
    trackId: 'partnersTrack',
    prevBtnId: 'partnersPrev',
    nextBtnId: 'partnersNext',
    indicatorId: 'partnersIndicator',
    progressBarId: 'partnersProgressBar',
    slidesToShow: 1,  
    slidesToScroll: 1
  });

});

document.addEventListener('DOMContentLoaded', () => {
  
  // 1. Находим все крупные блоки, которые хотим анимировать
  // В данном случае это все теги <section> и <footer>
  const sections = document.querySelectorAll('section, footer');

  // 2. Настройки Наблюдателя (Intersection Observer)
  const observerOptions = {
    root: null, // следим относительно окна браузера
    rootMargin: '0px',
    threshold: 0.15 // анимация сработает, когда 15% элемента покажется на экране
  };

  // 3. Создаем наблюдателя
  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      // Если элемент появился в поле зрения
      if (entry.isIntersecting) {
        // Добавляем класс, который запускает CSS-транзишн
        entry.target.classList.add('is-visible');
        
        // Перестаем следить за этим элементом (чтобы анимация была только 1 раз)
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  // 4. Подключаем наблюдателя ко всем найденным секциям
  sections.forEach(section => {
    // Сначала добавляем класс, который делает их невидимыми
    section.classList.add('fade-in-section');
    // Начинаем следить
    observer.observe(section);
  });

});