/* ================================
 * ⓪-0 맨 위로 버튼
 * ================================ */
(function () {
  'use strict';
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.fbar-top');
    if (!btn) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();

/* ================================
 * ⓪ 모바일 슬라이드 메뉴 (햄버거)
 *  - .menu-toggle 클릭 → #mobileNav 우→좌 슬라이드
 *  - 오버레이 클릭 / 닫기버튼 / ESC → 닫힘
 * ================================ */
(function () {
  'use strict';
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('mobileNav');
  const overlay = document.getElementById('mobileNavOverlay');
  const closeBtn = nav?.querySelector('.mobile-nav__close');
  if (!toggle || !nav || !overlay) return;

  function openNav() {
    nav.classList.add('is-open');
    overlay.classList.add('is-open');
    toggle.classList.add('is-active');
    toggle.setAttribute('aria-expanded', 'true');
    nav.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeNav() {
    nav.classList.remove('is-open');
    overlay.classList.remove('is-open');
    toggle.classList.remove('is-active');
    toggle.setAttribute('aria-expanded', 'false');
    nav.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  toggle.addEventListener('click', () => {
    nav.classList.contains('is-open') ? closeNav() : openNav();
  });
  overlay.addEventListener('click', closeNav);
  closeBtn?.addEventListener('click', closeNav);
  nav.querySelectorAll('.mobile-nav__list a').forEach(a => a.addEventListener('click', closeNav));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) closeNav();
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 768 && nav.classList.contains('is-open')) closeNav();
  });
})();

/* ================================
 * ⓪-2 기획전 pill "더보기" 토글 (모바일 전용)
 * ================================ */
(function () {
  'use strict';
  const list = document.querySelector('.topic-pills');
  const btn = document.getElementById('topicPillsMore');
  if (!list || !btn) return;
  const label = btn.querySelector('span');

  btn.addEventListener('click', () => {
    const expanded = list.classList.toggle('is-expanded');
    btn.classList.toggle('is-expanded', expanded);
    btn.setAttribute('aria-expanded', String(expanded));
    if (label) label.textContent = expanded ? '접기' : '더보기';
  });
})();

/* ================================
 * ① 카드 슬라이더: 무한루프 + 진행바 + 자동재생
 * 요구 마크업:
 *  - #cardViewport 안에 .track > .card* …
 *  - .nav.prev / .nav.next 버튼
 *  - (선택) .card-slider .progressbar .progress 또는 .progressbar .progress
 * ================================ */
(function () {
  'use strict';
  if (document.getElementById('cardViewport')?.dataset.inited === '1') return;

  const viewport = document.getElementById('cardViewport');
  if (!viewport) return;
  const track = viewport.querySelector('.track');
  const prev = document.querySelector('.nav.prev');
  const next = document.querySelector('.nav.next');
  if (!track || !prev || !next) return;

  viewport.dataset.inited = '1';

  const GROUP = 5; // 무한루프용 앞뒤 클론 버퍼 개수 (이동 단위 아님)
  const STEP = 1;  // 실제 이동 단위: 카드 1장씩 → 하나하나 중앙을 거쳐가도록
  const realCards = Array.from(track.children).filter(el => el.classList.contains('card'));
  const REAL = realCards.length;
  if (REAL === 0) return;

  const headClones = realCards.slice(0, GROUP).map(n => n.cloneNode(true));
  const tailClones = realCards.slice(-GROUP).map(n => n.cloneNode(true));
  for (let i = tailClones.length - 1; i >= 0; i--) track.prepend(tailClones[i]);
  headClones.forEach(n => track.append(n));

  let idx = GROUP;
  let lock = false;

  const progressEl =
    document.querySelector('.card-slider .progressbar .progress') ||
    document.querySelector('.progressbar .progress');

  const norm = (n, m) => ((n % m) + m) % m;
  const logicalIndex = (absIdx) => norm(absIdx - GROUP, REAL);

  function setProgressByIdx(absIdx) {
    if (!progressEl) return;
    const percent = ((logicalIndex(absIdx) + 1) / REAL) * 100;
    progressEl.style.width = percent + '%';
  }

  function step() {
    const c = track.querySelector('.card');
    if (!c) return 0;
    const rect = c.getBoundingClientRect();
    const styles = getComputedStyle(c);
    const margins = parseFloat(styles.marginLeft || '0') + parseFloat(styles.marginRight || '0');
    return rect.width + margins;
  }
  function leftOf(i) { return i * step(); }

  const allCards = () => Array.from(track.querySelectorAll('.card'));
  const VISIBLE_FULL = 3;
  const LEFT_HALF_OFFSET = -1;
  const RIGHT_HALF_OFFSET = VISIBLE_FULL;

  function updateDim() {
    const cards = allCards();
    const N = cards.length;
    const at = (i) => cards[(i % N + N) % N];

    cards.forEach(el => el.classList.remove('is-dim'));
    at(idx + LEFT_HALF_OFFSET)?.classList.add('is-dim');
    at(idx + RIGHT_HALF_OFFSET)?.classList.add('is-dim');

    setProgressByIdx(idx);
  }

  const SLIDE_MS = 550;
  let scrollAnimToken = 0;
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function animateScrollTo(target, duration) {
    const myToken = ++scrollAnimToken;
    const startLeft = viewport.scrollLeft;
    const distance = target - startLeft;
    if (!distance) return;
    // 이동 중에는 scroll-snap이 우리 애니메이션과 다투며 뚝뚝 끊기게 만들 수 있어 잠시 꺼둠
    viewport.style.scrollSnapType = 'none';
    const startTime = performance.now();
    function frame(now) {
      if (myToken !== scrollAnimToken) return; // 새 이동에 의해 취소됨
      const t = Math.min(1, (now - startTime) / duration);
      viewport.scrollLeft = startLeft + distance * easeInOutCubic(t);
      if (t < 1) {
        requestAnimationFrame(frame);
      } else if (myToken === scrollAnimToken) {
        viewport.style.scrollSnapType = '';
      }
    }
    requestAnimationFrame(frame);
  }

  function goTo(i) {
    idx = i;
    animateScrollTo(leftOf(idx), SLIDE_MS);
    updateDim();
  }
  function jumpTo(i) {
    idx = i;
    scrollAnimToken++; // 진행 중이던 부드러운 이동 취소(순간 이동)
    viewport.style.scrollSnapType = '';
    viewport.scrollLeft = leftOf(idx);
    updateDim();
  }

  const init = () => requestAnimationFrame(() =>
    requestAnimationFrame(() => { jumpTo(idx); })
  );
  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init, { once: true });

  const AUTO_MS = 2500;
  let autoTimer = null;

  function startAuto() {
    stopAuto();
    autoTimer = setInterval(() => move('next'), AUTO_MS);
  }
  function stopAuto() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
  }
  function restartAuto() {
    stopAuto();
    startAuto();
  }

  function move(dir) {
    if (lock) return;
    lock = true; setTimeout(() => { lock = false; }, SLIDE_MS);
    const delta = (dir === 'next' ? STEP : -STEP);
    goTo(idx + delta);
    restartAuto();
  }
  next.addEventListener('click', () => move('next'));
  prev.addEventListener('click', () => move('prev'));

  let scrollDebounce;
  viewport.addEventListener('scroll', () => {
    clearTimeout(scrollDebounce);
    scrollDebounce = setTimeout(() => {
      const s = step(); if (!s) return;
      idx = Math.round(viewport.scrollLeft / s);

      const firstReal = GROUP;
      const lastRealEnd = GROUP + REAL - 1;

      if (idx > lastRealEnd) {
        jumpTo(idx - REAL);
      } else if (idx < firstReal) {
        jumpTo(idx + REAL);
      } else {
        updateDim();
      }
    }, 120);
  });

  window.addEventListener('resize', () => { jumpTo(idx); });

  ['mouseenter', 'focusin', 'pointerdown', 'touchstart'].forEach(ev => {
    viewport.addEventListener(ev, stopAuto, { passive: true });
  });
  ['mouseleave', 'focusout', 'pointerup', 'touchend'].forEach(ev => {
    viewport.addEventListener(ev, startAuto, { passive: true });
  });

  startAuto();
})();
/* ================================
 * ② 브랜드 캐러셀: 페이지 표기 & 루프
 *  - .brand-carousel .viewport 를 네이티브 스크롤+스냅으로 이동
 *    (모바일 스와이프 + 화살표 버튼 클릭 모두 지원)
 *  - .brand-controls .prev/.next/.page strong
 * ================================ */
(function () {
  'use strict';
  const root = document.querySelector('.brand-carousel');
  if (!root || root.dataset.inited === '1') return;

  const viewport = root.querySelector('.viewport');
  const track = root.querySelector('.track');
  const controls = root.querySelector('.brand-controls');
  if (!viewport || !track || !controls) return;

  const prev = controls.querySelector('.prev');
  const next = controls.querySelector('.next');
  const page = controls.querySelector('.page strong');
  if (!prev || !next || !page) return;

  root.dataset.inited = '1';

  const sets = Array.from(track.querySelectorAll('.brand-set'));
  const total = sets.length || Number(root.dataset.total || 3);
  let current = 1;

  let snapRestoreTimer;
  function goTo(i) {
    current = ((i - 1 + total) % total) + 1;
    // scroll-snap이 켜진 채로 behavior:'smooth'를 쓰면 스냅과 다투며 뚝뚝 끊길 수 있어 이동 중엔 잠시 꺼둠
    viewport.style.scrollSnapType = 'none';
    viewport.scrollTo({ left: (current - 1) * viewport.clientWidth, behavior: 'smooth' });
    clearTimeout(snapRestoreTimer);
    snapRestoreTimer = setTimeout(() => { viewport.style.scrollSnapType = ''; }, 500);
    page.textContent = String(current);
  }

  next.addEventListener('click', () => goTo(current + 1));
  prev.addEventListener('click', () => goTo(current - 1));

  let scrollDebounce;
  viewport.addEventListener('scroll', () => {
    clearTimeout(scrollDebounce);
    scrollDebounce = setTimeout(() => {
      const w = viewport.clientWidth; if (!w) return;
      current = Math.min(total, Math.max(1, Math.round(viewport.scrollLeft / w) + 1));
      page.textContent = String(current);
    }, 100);
  }, { passive: true });

  window.addEventListener('resize', () => {
    viewport.scrollLeft = (current - 1) * viewport.clientWidth;
  });

  page.textContent = '1';
})();
/* ================================
 * ③ ❤️ 하트 클릭 토글 (이벤트 위임)
 * ================================ */
(function () {
  'use strict';
  if (document.body.dataset.heartBound === '1') return;
  document.body.dataset.heartBound = '1';

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('.heart');
    if (!btn) return;

    // ✅ 여기에 추가하면 됩니다
    if (btn.closest('a')) {
      e.preventDefault();      // 앵커 기본 동작(상단 이동) 막기
      e.stopPropagation();     // 클릭 이벤트가 부모로 퍼지지 않게
    }

    const active = btn.classList.toggle('active');
    btn.textContent = active ? '♥' : '♡';
    btn.setAttribute('aria-pressed', String(active));
    btn.setAttribute('aria-label', active ? '찜 해제' : '찜하기');
  });
})();

/* ================================
 * ④ 로고 벨트(마키) 무한 롤링
 *  - .belt[data-dir="-1|1"][data-speed] 안에 .track5
 * ================================ */
(function () {
  'use strict';
  const GLOBAL_SPEED = 30;

  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init, { once: true });

  function init() {
    document.querySelectorAll('.belt').forEach(setupBelt);
  }

  async function setupBelt(belt) {
    const track = belt.querySelector('.track5');
    if (!track) return;
    if (track.dataset.inited === '1') return;

    const dir = Number(belt.dataset.dir || -1);
    const speed = Number(belt.dataset.speed || GLOBAL_SPEED);

    const originalHTML = track.innerHTML;
    await waitImages(track);
    ensureFill(track, belt.clientWidth);

    const baseHTML = track.innerHTML;
    track.innerHTML = baseHTML + baseHTML;

    await nextFrame();
    const unitWidth = Math.round(track.scrollWidth / 2) || 1;

    const key = 'belt_slide_' + Math.random().toString(36).slice(2);
    injectKeyframes(key, -unitWidth);

    const duration = unitWidth / (speed || 1);
    track.style.willChange = 'transform';
    track.style.animation = key + ' ' + duration + 's linear infinite';
    track.style.animationDirection = (dir === 1 ? 'reverse' : 'normal');

    track.dataset.inited = '1';

    let t;
    window.addEventListener('resize', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        track.dataset.inited = '0';
        track.style.animation = 'none';
        track.innerHTML = originalHTML;
        setupBelt(belt);
      }, 120);
    }, { passive: true });
  }

  function ensureFill(track, minWidth) {
    const firstChild = track.children[0];
    if (!firstChild) return;
    let currentWidth = track.scrollWidth;
    while (currentWidth < minWidth) {
      const clone = firstChild.cloneNode(true);
      track.appendChild(clone);
      currentWidth = track.scrollWidth;
    }
  }

  function injectKeyframes(name, dx) {
    const style = document.createElement('style');
    style.textContent =
      '@keyframes ' + name + ' {' +
      'from { transform: translate3d(0,0,0); }' +
      'to { transform: translate3d(' + dx + 'px,0,0); }' +
      '}';
    document.head.appendChild(style);
  }

  function nextFrame() {
    return new Promise(function (r) { requestAnimationFrame(function () { r(); }); });
  }

  async function waitImages(scope) {
    const imgs = Array.from(scope.querySelectorAll('img'));
    if (imgs.length === 0) return;
    await Promise.all(imgs.map(function (img) {
      if (img.complete) {
        return img.decode ? img.decode().catch(function(){}) : Promise.resolve();
      }
      return new Promise(function (res) {
        img.addEventListener('load', function () {
          if (img.decode) img.decode().finally(res);
          else res();
        }, { once: true });
        img.addEventListener('error', res, { once: true });
      });
    }));
  }
})();

/* Trend Now (tn-*) — 3탭 × 4카드 이미지 교체 + 하트 토글 */
(function () {
  // ===== 루트/요소 잡기 =====
  const root = document.querySelector('.tn-viewport');
  if (!root) return;

  const viewport = root.querySelector('.tn-row');
  if (!viewport) return;

  const cards = Array.from(viewport.querySelectorAll('.tn-card'));
  const tabs  = Array.from(document.querySelectorAll('.tn-tab'));

  // (있을 수도/없을 수도 있어서 optional)
  const prev  = root.querySelector('.tn-prev');
  const next  = root.querySelector('.tn-next');

  // ===== 1) 탭별 데이터 (이미지 + 텍스트 + 가격) =====
  const TN_DATA = [
    [
      { 
        main: './images/sub-img_1.jpg', hover: './images/sub-img_1-1.jpg', alt: '탭1-상품1',
        brand: '8 seconds', name: '코듀로이 칼라 헌팅 재킷 - 브라운', sale: '40%', final: '99,000', origin: '169,000'
      },
      { 
        main: './images/sub-img_2.jpg', hover: './images/sub-img_2-1.jpg', alt: '탭1-상품2',
        brand: '8 seconds', name: '코듀로이 칼라 헌팅 재킷 - 카키', sale: '35%', final: '85,000', origin: '130,000'
      },
      { 
        main: './images/sub-img_3.jpg', hover: './images/sub-img_3-1.jpg', alt: '탭1-상품3',
        brand: '8 seconds', name: '플리츠 레이어드 미니 원피스 - 그레이', sale: '30%', final: '69,000', origin: '99,000'
      },
      { 
        main: './images/sub-img_4.jpg', hover: './images/sub-img_4-1.jpg', alt: '탭1-상품4',
        brand: '8 seconds', name: '싱글 레더 하프코트 - 블랙', sale: '20%', final: '55,000', origin: '69,000'
      },
      { 
        main: './images/sub_img_01.jpg', hover: './images/sub_img_01-1.jpg', alt: '탭1-상품1',
        brand: '8 seconds', name: '가먼트워싱 배색 칼라 점퍼 - 베이지', sale: '60%', final: '43,900', origin: '109,000'
      },
      { 
        main: './images/sub_img_02.jpg', hover: './images/sub_img_02-1.jpg', alt: '탭1-상품2',
        brand: '8 seconds', name: '워크 재킷 - 애쉬', sale: '60%', final: '51,900', origin: '129,900'
      },
      { 
        main: './images/sub_img_03.jpg', hover: './images/sub_img_03-1.jpg', alt: '탭1-상품3',
        brand: '8 seconds', name: '후드 반집업 풀오버 - 그레이', sale: '66%', final: '18,900', origin: '54,000'
      },
      { 
        main: './images/sub_img_04.jpg', hover: './images/sub_img_04-1.jpg', alt: '탭1-상품4',
        brand: '8 seconds', name: '맥시랭스 데님 스커트 (기모) - 블랙', sale: '70%', final: '17,900', origin: '59,900'
      }
    ],
    [
      { 
        main: './images/sub-img_5.jpg', hover: './images/sub-img_5-1.jpg', alt: '탭2-상품1',
        brand: '8 seconds', name: '스트라이프 칼라 긴소매 티셔츠 - 그레이', sale: '10%', final: '120,000', origin: '133,000'
      },
      { 
        main: './images/sub-img_6.jpg', hover: './images/sub-img_6-1.jpg', alt: '탭2-상품2',
        brand: '8 seconds', name: '스트라이프 브이넥 풀오버 - 네이비', sale: '20%', final: '128,000', origin: '44,900'
      },
      { 
        main: './images/sub-img_7.jpg', hover: './images/sub-img_7-1.jpg', alt: '탭2-상품3',
        brand: '8 seconds', name: '코듀로이 오버핏 셔츠 - 라이트 핑크', sale: '15%', final: '93,000', origin: '109,000'
      },
      { 
        main: './images/sub-img_8.jpg', hover: './images/sub-img_8-1.jpg', alt: '탭2-상품4',
        brand: '8 seconds', name: '하이넥 레더 퀼팅 블루종 - 블랙', sale: '5%', final: '47,000', origin: '49,000'
      },
      { 
        main: './images/sub_img_05.jpg', hover: './images/sub_img_05-1.jpg', alt: '탭2-상품1',
        brand: '8 seconds', name: '텍스트 자카드 라운드 풀오버 - 애쉬', sale: '60%', final: '19,900', origin: '49,900'
      },
      { 
        main: './images/sub_img_06.jpg', hover: './images/sub_img_06-1.jpg', alt: '탭2-상품2',
        brand: '8 seconds', name: '하이넥 스트링 패딩 푸퍼 - 아이보리', sale: '70%', final: '32,900', origin: '109,900'
      },
      { 
        main: './images/sub_img_07.jpg', hover: './images/sub_img_07-1.jpg', alt: '탭2-상품3',
        brand: '8 seconds', name: '물결 퀼팅 점퍼 - 블랙', sale: '60%', final: '35,900', origin: '89,900'
      },
      { 
        main: './images/sub_img_08.jpg', hover: './images/sub_img_08-1.jpg', alt: '탭2-상품4',
        brand: '8 seconds', name: '루즈핏 부클 후드 카디건 - 카키', sale: '60%', final: '23,900', origin: '59,900'
      }
    ],
    [
      { 
        main: './images/sub-img_9.jpg', hover: './images/sub-img_9-1.jpg', alt: '탭3-상품1',
        brand: '8 seconds', name: '베이직 보아 플리스 점퍼 - 베이지', sale: '15%', final: '102,000', origin: '120,000'
      },
      { 
        main: './images/sub-img_10.jpg', hover: './images/sub-img_10-1.jpg', alt: '탭3-상품2',
        brand: '8 seconds', name: '롱 스웨이드 블루종 - 블랙', sale: '20%', final: '64,000', origin: '80,000'
      },
      { 
        main: './images/sub-img_11.jpg', hover: './images/sub-img_11-1.jpg', alt: '탭3-상품3',
        brand: '8 seconds', name: '피치 코튼 트윌 커브드 팬츠 - 브라운', sale: '30%', final: '89,000', origin: '127,000'
      },
      { 
        main: './images/sub-img_12.jpg', hover: './images/sub-img_12-1.jpg', alt: '탭3-상품4',
        brand: '8 seconds', name: '기모 하프집업 그래픽 스웨트 셔츠 - 네이비', sale: '25%', final: '112,000', origin: '149,000'
      },
      { 
        main: './images/sub_img_09.jpg', hover: './images/sub_img_09.jpg', alt: '탭3-상품1',
        brand: '8 seconds', name: '자카드 패턴 카디건 - 아이보리', sale: '70%', final: '17,900', origin: '59,900'
      },
      { 
        main: './images/sub_img_010.jpg', hover: './images/sub_img_010.jpg', alt: '탭3-상품2',
        brand: '8 seconds', name: '자수 스웨트 셔츠 - 그레이', sale: '66%', final: '18,900', origin: '54,900'
      },
      { 
        main: './images/sub_img_011.jpg', hover: './images/sub_img_011-1.jpg', alt: '탭3-상품3',
        brand: '8 seconds', name: '칼라넥 스트라이프 풀오버 - 라이트 그린', sale: '66%', final: '16,900', origin: '49,900'
      },
      { 
        main: './images/sub_img_012.jpg', hover: './images/sub_img_012-1.jpg', alt: '탭3-상품4',
        brand: '8 seconds', name: '루즈핏 부클 후드 카디건 - 베이지', sale: '60%', final: '23,900', origin: '59,900'
      }
    ]
    

    
  ];

  // ===== 2) 이미지 변경 (메인 + 호버 레이어를 확실히 부착) =====
  function setCardImage(card, data) {
    const thumb = card.querySelector('.tn-thumb');
    if (!thumb) return;

    // 메인 이미지
    let main = thumb.querySelector('img[data-key="main"]');
    if (!main) {
      main = document.createElement('img');
      main.setAttribute('data-key', 'main');
      thumb.appendChild(main);
    }
    main.src = data.main || '';
    main.alt = data.alt || '';

    // 기존 호버 레이어 제거 후 재생성
    thumb.querySelectorAll('img[data-hover="1"]').forEach(el => el.remove());

    if (data.hover) {
      const hoverImg = document.createElement('img');
      hoverImg.setAttribute('data-hover', '1');
      hoverImg.alt = data.alt || '';
      hoverImg.src = data.hover;

      // CSS 없이도 동작하게 인라인 스타일 보장
      const cs = getComputedStyle(thumb);
      if (cs.position === 'static') thumb.style.position = 'relative';

      Object.assign(hoverImg.style, {
        position: 'absolute',
        left: '0', top: '0', width: '100%', height: '100%',
        objectFit: 'cover',
        opacity: '0',
        pointerEvents: 'none',
        transition: 'opacity .25s ease'
      });

      thumb.appendChild(hoverImg);

      // PC hover
      thumb.addEventListener('mouseenter', () => { hoverImg.style.opacity = '1'; });
      thumb.addEventListener('mouseleave', () => { hoverImg.style.opacity = '0'; });

      // 터치 환경 대응 (짧게 미리보기)
      thumb.addEventListener('touchstart', () => { hoverImg.style.opacity = '1'; }, {passive:true});
      thumb.addEventListener('touchend',   () => { hoverImg.style.opacity = '0'; }, {passive:true});
    }
  }

  // ===== 3) 텍스트/가격 변경 =====
  function setCardMeta(card, data) {
    const brandEl  = card.querySelector('.tn-brand');
    const nameEl   = card.querySelector('.tn-name');
    const saleEl   = card.querySelector('.tn-sale');
    const finalEl  = card.querySelector('.tn-final');
    const originEl = card.querySelector('.tn-origin');

    if (brandEl) brandEl.textContent = data.brand ?? '';
    if (nameEl)  nameEl.textContent  = data.name ?? '';
    if (saleEl)  saleEl.textContent  = data.sale ?? '';

    // final/origin에 이미 '원'이 포함돼 있으면 아래 +'원' 제거해도 됨
    if (finalEl)  finalEl.textContent = data.final ? data.final + '' : '';

    if (originEl) {
      if (data.origin) {
        originEl.textContent = data.origin + '';
        originEl.style.display = '';
      } else {
        originEl.textContent = '';
        originEl.style.display = 'none';
      }
    }
  }

  // ===== 4) 탭 전환 로더 =====
  function loadTab(tabIndex) {
    const list = TN_DATA[tabIndex];
    if (!list) return;

    const n = Math.min(cards.length, list.length);
    for (let i = 0; i < n; i++) {
      setCardImage(cards[i], list[i]);
      setCardMeta(cards[i],  list[i]);
    }
    viewport.scrollTo({ left: 0, behavior: 'smooth' });
  }

  // ===== 5) 탭 클릭 이벤트 (is-active 토글 포함) =====
  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => {
        t.classList.remove('active', 'is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active', 'is-active');
      tab.setAttribute('aria-selected', 'true');
      loadTab(idx);
    });
  });

  // ===== 6) 좌우 스크롤 (있을 때만 동작) =====
  const stepPx = () => Math.max(320, Math.round(viewport.clientWidth * 0.9));
  if (prev) prev.addEventListener('click', () => viewport.scrollBy({ left: -stepPx(), behavior: 'smooth' }));
  if (next) next.addEventListener('click', () => viewport.scrollBy({ left:  stepPx(), behavior: 'smooth' }));



  // ===== 8) 초기 실행 =====
  loadTab(0);
})();

// Hover 재생 + 모바일 탭 토글 + 화면 벗어나면 정지
(function(){
  const vids = document.querySelectorAll('.lp-collage__media');

  vids.forEach(v => {
    // 데스크톱: 호버로 재생/정지
    v.closest('.lp-collage__item').addEventListener('mouseenter', () => {
      v.play().catch(()=>{});     // 정책 충돌 대비
    });
v.closest('.lp-collage__item').addEventListener('mouseleave', () => {
  v.pause();
  v.currentTime = 0;  // 처음 프레임으로
  v.load();           // poster 다시 표시
});

    // 모바일: 탭으로 토글
    v.addEventListener('click', () => {
      if (v.paused) v.play().catch(()=>{});
      else v.pause();
    }, {passive:true});
  });

  // 뷰포트 밖으로 나가면 자동 정지 (배터리 세이브)
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({isIntersecting, target}) => {
      if (!isIntersecting) target.pause();
    });
  }, { threshold: 0.15 });

  vids.forEach(v => io.observe(v));
})();


