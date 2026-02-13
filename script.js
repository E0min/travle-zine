/* ============================================
   TRAVELZINE — Mean Girls
   JavaScript — Scroll animations & interactions
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  initScrollAnimations();
  initSmoothNavigation();
  initParallaxEffect();
  initStreetsGridReveal();       /* Streets: 스티커 클릭 → 사진 펼침 */
  initGalleryWhiteReveal();      /* Gallery: 라벨 클릭 → 폴라로이드 펼침 */
  initYambaDrag();               /* Yambaming: 사진 드래그 앤 드롭 + 클릭 시 최상위 */
  initClosingThumbScroll();      /* Closing: 썸네일 스크롤 이동 애니메이션 */
});

/* ============================================
   1. IntersectionObserver 스크롤 페이드인
   ============================================

   [원리]
   IntersectionObserver는 요소가 뷰포트(화면)에
   들어오는지 감시하는 브라우저 API.

   - threshold: 0.1 → 요소의 10%가 보이면 트리거
   - rootMargin: '0px 0px -40px 0px' → 하단 40px 여유

   작동 순서:
   1) 대상 요소에 .fade-in 클래스 추가 (투명 + 아래로 이동)
   2) Observer가 요소 감시 시작
   3) 요소가 화면에 들어오면 .is-visible 추가 (불투명 + 원위치)
   4) CSS transition이 부드러운 전환 처리
   5) unobserve()로 한 번만 실행되도록 감시 해제
   ============================================ */
function initScrollAnimations() {
  const animatableSelectors = [
    '.about-intro__en',
    '.about-intro__kr',
    /* '.photo-card' → 제거: 스티커 클릭 애니메이션으로 대체 */
    '.streets-desc__en',
    '.streets-desc__kr',
    /* '.zine-card' → 제거: 호버 시 나타나는 효과로 대체 */
    /* '.polaroid' → 제거: 갤러리 라벨 클릭 애니메이션으로 대체 */
    '.nature-section__img',
    '.yamba-card',
    '.closing__left',
    '.closing__right',
    '.reflection-section__title',
    '.footer__en',
    '.footer__kr',
    '.footer__email',
    '.streets-grid__label',
    /* '.gallery-white__label' → 제거: 갤러리 클릭 애니메이션의 클릭 대상이므로 항상 보여야 함 */
  ];

  /* 모든 대상 요소를 한번에 선택 (쉼표로 연결된 셀렉터) */
  const elements = document.querySelectorAll(animatableSelectors.join(', '));

  /* 각 요소에 fade-in 클래스 추가 → CSS에서 opacity:0, translateY(30px) 적용됨 */
  elements.forEach((el) => {
    el.classList.add('fade-in');
  });

  /* Observer 생성: 콜백 함수 + 옵션 */
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          /* 형제 요소끼리 순서대로 등장하도록 딜레이 계산 (stagger 효과) */
          const parent = entry.target.parentElement;
          if (parent) {
            const siblings = Array.from(parent.children).filter((child) =>
              child.classList.contains('fade-in')
            );
            const index = siblings.indexOf(entry.target);
            /* 형제 중 몇 번째인지에 따라 80ms씩 딜레이 추가 */
            entry.target.style.transitionDelay = `${index * 80}ms`;
          }

          /* is-visible 추가 → CSS transition 시작 (opacity:1, translateY:0) */
          entry.target.classList.add('is-visible');
          /* 한 번 나타나면 더 이상 감시하지 않음 (성능 최적화) */
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.1,               /* 요소의 10%가 보이면 트리거 */
      rootMargin: '0px 0px -40px 0px', /* 하단에서 40px 위에서 트리거 (너무 빨리 나타나지 않도록) */
    }
  );

  /* 모든 대상 요소 감시 시작 */
  elements.forEach((el) => observer.observe(el));
}

/* ============================================
   2. 스티커 클릭 → 사진 펼침 애니메이션
   ============================================

   [원리: FLIP 애니메이션]
   FLIP = First, Last, Invert, Play

   일반적으로 CSS는 layout 변화(그리드 위치 이동)를
   애니메이션할 수 없음. 하지만 transform은 가능!

   트릭:
   1) First: 사진들의 "최종 위치" (그리드 배치)를 먼저 알아냄
      → getBoundingClientRect()로 각 카드의 좌표 측정

   2) Last: 사진들이 모여야 할 "시작 위치" (스티커 중심) 계산
      → 스티커의 getBoundingClientRect()에서 중심점 계산

   3) Invert: 최종→시작 간의 거리(dx, dy)를 계산해서
      transform: translate(dx, dy)로 스티커 위치에 강제 이동
      + scale(0.1)로 축소

   4) Play: 클릭 시 transform 제거
      → CSS transition이 원래 그리드 위치로 부드럽게 이동

   핵심 개념:
   - getBoundingClientRect(): 요소의 화면 좌표(top, left, width, height) 반환
   - transform은 레이아웃에 영향 X → 다른 요소를 밀어내지 않음
   - transition: transform 변화를 시간에 걸쳐 부드럽게 전환
   - cubic-bezier(0.34, 1.56, 0.64, 1): 약간 튀어나갔다 돌아오는 탄성 효과
   - setTimeout stagger: 카드마다 시간차를 줘서 물결처럼 퍼지는 효과

   [왜 transform을 쓰는가?]
   - top/left 등의 레이아웃 속성 변경 → 브라우저가 전체 레이아웃 재계산 (느림)
   - transform 변경 → GPU가 처리, 레이아웃 재계산 없음 (빠름, 60fps 가능)
   - 이것이 "합성(compositing) 레이어"에서 처리되는 이유
   ============================================ */
function initStreetsGridReveal() {
  const section = document.querySelector('.streets-grid');
  const sticker = document.querySelector('.streets-grid__sticker');
  if (!section || !sticker) return;

  /* 태블릿/모바일에서는 스티커가 숨겨지므로 실행하지 않음 */
  if (window.innerWidth <= 1400) return;

  const cards = Array.from(section.querySelectorAll('.photo-card'));
  if (cards.length === 0) return;

  const label = section.querySelector('.streets-grid__label');

  /* ── 상태 변수 ──
     isStacked: true = 더미 상태, false = 그리드 상태
     토글 방식이므로 현재 상태를 추적해야 함 */
  let isStacked = true;

  /* ── 각 카드의 "더미 위치" 데이터를 미리 저장 ──
     getBoundingClientRect()는 호출 시점의 화면 좌표를 반환하므로
     최초 그리드 상태일 때 한 번만 계산하고 저장해둠 */
  const cardData = [];

  /* ── 의사 난수: 새로고침해도 동일한 '무작위' 오프셋 ── */
  function pseudoRandom(index, seed) {
    const val = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453;
    return val - Math.floor(val);
  }

  window.addEventListener('load', () => {
    /* ── Step 1: 스티커 중심 좌표 (섹션 기준) ──
       scrollY를 더하는 이유: getBoundingClientRect()는 뷰포트 기준이지만,
       transform translate는 요소 자체 기준이므로
       섹션의 스크롤 위치와 무관하게 "얼마나 이동하느냐"만 중요.
       → 두 요소 간의 상대적 거리(dx, dy)만 계산하면 됨 */
    const stickerRect = sticker.getBoundingClientRect();
    const centerX = stickerRect.left + stickerRect.width / 2;
    const centerY = stickerRect.top + stickerRect.height / 2;

    /* ── Step 2: 각 카드별 "더미 위치" 계산 & 저장 ──

       [문서 더미 느낌의 핵심]
       - scale 없음! 원래 크기 그대로 → 펼쳤을 때와 동일한 사진 크기
       - translate만으로 스티커 중심 근처에 모음
       - 약간의 오프셋으로 가장자리가 삐죽 튀어나옴
       - CSS rotate(--rotate)가 이미 있어 각 카드가 다른 각도 → 자연스러운 더미 */
    cards.forEach((card, i) => {
      const rect = card.getBoundingClientRect();
      const dx = centerX - (rect.left + rect.width / 2);
      const dy = centerY - (rect.top + rect.height / 2);

      /* 삐죽 튀어나오는 오프셋:
         ±40px 범위로 흩뿌림 → 실제 사진 더미처럼 가장자리 불규칙 */
      const offsetX = (pseudoRandom(i, 1) - 0.5) * 80;
      const offsetY = (pseudoRandom(i, 2) - 0.5) * 60;

      /* 계산 결과 저장 (뭉칠 때 재사용) */
      cardData.push({ dx: dx + offsetX, dy: dy + offsetY });

      /* z-index: 카드마다 쌓임 순서 다르게
         스티커 z-index(5)보다 낮아야 LP 아래에 깔림 */
      card.style.zIndex = i;
    });

    /* 초기 상태: 더미로 쌓기 (애니메이션 없이 즉시) */
    stackCards(false);

    /* 스티커 항상 클릭 가능 */
    sticker.style.pointerEvents = 'auto';
    sticker.style.cursor = 'pointer';

    /* ── Step 3: 클릭 토글 ──
       { once: true } 제거 → 계속 클릭 가능
       클릭할 때마다 isStacked 상태를 뒤집어 뭉침/펼침 반복 */
    sticker.addEventListener('click', () => {
      if (isStacked) {
        spreadCards();
      } else {
        stackCards(true);
      }
    });
  });

  /* ── 더미로 쌓기 ──
     animate: true면 transition 적용, false면 즉시 이동 */
  function stackCards(animate) {
    cards.forEach((card, i) => {
      if (animate) {
        /* 뭉칠 때: 안쪽으로 빨려 들어가는 느낌
           ease-in: 처음엔 느리다가 점점 빨라짐 → 빨려 들어가는 가속감 */
        setTimeout(() => {
          card.style.transition = 'transform 0.6s ease-in, box-shadow 0.4s ease';
          card.style.transform = `translate(${cardData[i].dx}px, ${cardData[i].dy}px)`;
          card.style.zIndex = i;
          card.style.boxShadow = '0 2px 12px rgba(0,0,0,0.6)';
        }, (cards.length - 1 - i) * 25);
        /* ↑ 역순 딜레이: 바깥 카드부터 모이는 느낌 */
      } else {
        /* 초기 로드: 애니메이션 없이 즉시 배치 */
        card.style.transition = 'none';
        card.style.transform = `translate(${cardData[i].dx}px, ${cardData[i].dy}px)`;
        card.style.zIndex = i;
        card.style.boxShadow = '0 2px 12px rgba(0,0,0,0.6)';
      }
    });

    /* 라벨 숨김 */
    if (label) {
      label.style.transition = animate ? 'opacity 0.3s ease' : 'none';
      label.style.opacity = '0';
    }

    isStacked = true;
  }

  /* ── 그리드로 펼치기 ── */
  function spreadCards() {
    cards.forEach((card, i) => {
      /* stagger: 카드마다 35ms 간격으로 순차 퍼짐 */
      setTimeout(() => {
        /* cubic-bezier(0.34, 1.56, 0.64, 1):
           값이 1을 넘음 → 목적지를 살짝 지나쳤다 돌아오는 탄성 효과
           → 사진이 자리에 "탁" 놓이는 느낌 */
        card.style.transition =
          'transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.5s ease';
        card.style.transform = '';     /* 인라인 제거 → 그리드 원래 위치로 */
        card.style.zIndex = '';        /* 쌓임 순서 초기화 */
        card.style.boxShadow = '';     /* 그림자 제거 */
      }, i * 35);
    });

    /* "Streets" 라벨: 사진이 퍼진 후 서서히 등장 */
    if (label) {
      setTimeout(() => {
        label.style.transition = 'opacity 0.6s ease';
        label.style.opacity = '';
      }, cards.length * 35 + 300);
    }

    isStacked = false;
  }
}

/* ============================================
   3. 갤러리 라벨 클릭 → 폴라로이드 펼침 애니메이션
   ============================================

   [원리]
   Streets Grid의 LP 스티커 애니메이션과 동일한 FLIP 패턴.
   차이점:
   - "Streets" 라벨 텍스트가 LP 스티커 역할 (클릭 대상)
   - 라벨은 회전하지 않음 (텍스트이므로 가독성 유지)
   - 흰색 배경이므로 더미 그림자를 약하게 설정
   ============================================ */
function initGalleryWhiteReveal() {
  const section = document.querySelector('.gallery-white');
  const label = document.querySelector('.gallery-white__label');
  if (!section || !label) return;

  /* 태블릿/모바일에서는 실행하지 않음 */
  if (window.innerWidth <= 1400) return;

  const cards = Array.from(section.querySelectorAll('.polaroid'));
  if (cards.length === 0) return;

  let isStacked = true;
  const cardData = [];

  /* 의사 난수: seed를 다르게 해서 Streets Grid와 다른 패턴 생성 */
  function pseudoRandom(index, seed) {
    const val = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453;
    return val - Math.floor(val);
  }

  window.addEventListener('load', () => {
    /* 라벨 중심 좌표 계산 */
    const labelRect = label.getBoundingClientRect();
    const centerX = labelRect.left + labelRect.width / 2;
    const centerY = labelRect.top + labelRect.height / 2;

    /* 각 폴라로이드의 더미 위치(라벨 중심까지의 거리) 계산 */
    cards.forEach((card, i) => {
      const rect = card.getBoundingClientRect();
      const dx = centerX - (rect.left + rect.width / 2);
      const dy = centerY - (rect.top + rect.height / 2);

      /* seed 3, 4 → Streets Grid(seed 1, 2)와 다른 오프셋 패턴 */
      const offsetX = (pseudoRandom(i, 3) - 0.5) * 80;
      const offsetY = (pseudoRandom(i, 4) - 0.5) * 60;

      cardData.push({ dx: dx + offsetX, dy: dy + offsetY });
      card.style.zIndex = i;
    });

    /* 초기 상태: 더미로 쌓기 (애니메이션 없이 즉시) */
    stackCards(false);

    /* 라벨 클릭 가능하게 설정 */
    label.style.pointerEvents = 'auto';
    label.style.cursor = 'pointer';

    /* 클릭 토글: 쌓여있으면 퍼뜨리고, 퍼져있으면 모으기 */
    label.addEventListener('click', () => {
      if (isStacked) {
        spreadCards();
      } else {
        stackCards(true);
      }
    });
  });

  /* ── 더미로 쌓기 ── */
  function stackCards(animate) {
    cards.forEach((card, i) => {
      if (animate) {
        setTimeout(() => {
          card.style.transition = 'transform 0.6s ease-in, box-shadow 0.4s ease';
          card.style.transform = `translate(${cardData[i].dx}px, ${cardData[i].dy}px)`;
          card.style.zIndex = i;
          /* 흰색 배경이므로 Streets Grid보다 연한 그림자 */
          card.style.boxShadow = '0 4px 20px rgba(0,0,0,0.15)';
        }, (cards.length - 1 - i) * 20);
      } else {
        card.style.transition = 'none';
        card.style.transform = `translate(${cardData[i].dx}px, ${cardData[i].dy}px)`;
        card.style.zIndex = i;
        card.style.boxShadow = '0 4px 20px rgba(0,0,0,0.15)';
      }
    });
    isStacked = true;
  }

  /* ── 그리드로 펼치기 ── */
  function spreadCards() {
    cards.forEach((card, i) => {
      setTimeout(() => {
        card.style.transition =
          'transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.5s ease';
        card.style.transform = '';
        card.style.zIndex = '';
        card.style.boxShadow = '';
      }, i * 30);
    });
    isStacked = false;
  }
}

/* ============================================
   4. 내비게이션 부드러운 스크롤
   ============================================

   [원리]
   - <a href="#id"> 클릭 시 기본 동작(즉시 이동) 막기
   - scrollIntoView()로 부드러운 스크롤 실행
   - 스크롤 위치에 따라 현재 섹션의 내비 링크에 active 클래스 토글
   ============================================ */
function initSmoothNavigation() {
  const navLinks = document.querySelectorAll('.nav__link');

  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault(); /* 기본 앵커 이동 동작 막기 */
        const target = document.querySelector(href);
        if (target) {
          /* behavior: 'smooth' → 부드럽게 스크롤 (CSS scroll-behavior와 동일) */
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        /* 모든 링크에서 active 제거 후 클릭된 링크에 active 추가 */
        navLinks.forEach((l) => l.classList.remove('nav__link--active'));
        link.classList.add('nav__link--active');
      }
    });
  });

  /* 스크롤 위치에 따라 자동으로 active 내비 업데이트 */
  const sections = document.querySelectorAll('section[id]');
  const updateActiveNav = () => {
    const scrollY = window.scrollY + 200; /* 200px 오프셋: 화면 상단 근처에서 미리 전환 */

    sections.forEach((section) => {
      const top = section.offsetTop;       /* 섹션의 페이지 상단으로부터의 거리 */
      const height = section.offsetHeight;  /* 섹션 높이 */
      const id = section.getAttribute('id');

      /* 현재 스크롤이 이 섹션 범위 안에 있으면 해당 내비를 active로 */
      if (scrollY >= top && scrollY < top + height) {
        navLinks.forEach((link) => {
          link.classList.remove('nav__link--active');
          if (link.getAttribute('href') === `#${id}`) {
            link.classList.add('nav__link--active');
          }
        });
      }
    });
  };

  /* passive: true → 스크롤 성능 최적화
     브라우저에게 "이 리스너는 preventDefault()를 호출하지 않겠다"고 알려줌
     → 브라우저가 스크롤을 즉시 처리할 수 있음 (대기할 필요 없음) */
  window.addEventListener('scroll', updateActiveNav, { passive: true });
}

/* ============================================
   4. 히어로 패럴랙스 효과
   ============================================

   [원리]
   패럴랙스(parallax): 스크롤 시 배경과 전경이
   다른 속도로 움직여 깊이감을 만드는 기법.

   - 왼쪽 이미지: speed 0.05 (느리게 이동)
   - 오른쪽 이미지: speed 0.08 (조금 더 빠르게)
   → 두 이미지가 다른 속도로 움직여 입체감 생성

   prefers-reduced-motion: 사용자가 OS 설정에서
   "모션 줄이기"를 켜면 패럴랙스를 비활성화 (접근성)
   ============================================ */
function initParallaxEffect() {
  const heroImages = document.querySelectorAll('.hero__img-left, .hero__img-right');

  /* 접근성: 사용자가 모션 줄이기를 선호하면 실행하지 않음 */
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  window.addEventListener(
    'scroll',
    () => {
      const scrollY = window.scrollY;
      /* 히어로 영역을 지나면 계산 중단 (성능 최적화) */
      if (scrollY > window.innerHeight) return;

      heroImages.forEach((img, i) => {
        /* i=0: 왼쪽 이미지 (느림), i=1: 오른쪽 이미지 (빠름) */
        const speed = i === 0 ? 0.05 : 0.08;
        /* img 태그에만 적용 — side-text는 영향 안 받도록 */
        const target = img.querySelector('img');
        if (target) target.style.transform = `translateY(${scrollY * speed}px)`;
      });
    },
    { passive: true }
  );
}

/* ============================================
   6. Yambaming 드래그 앤 드롭 + 클릭 최상위
   포토 카드를 영역 내에서 자유롭게 드래그,
   클릭한 카드가 항상 제일 위로 올라옴
   ============================================ */

function initYambaDrag() {
  const canvas = document.querySelector('.about-section__canvas');
  if (!canvas) return;

  const cards = canvas.querySelectorAll('.yamba-card');
  if (!cards.length) return;

  /* 현재 최대 z-index (카드 수보다 높게 시작) */
  let maxZ = 20;

  cards.forEach((card) => {
    /* 드래그 오프셋 초기화 */
    card.style.setProperty('--drag-x', '0px');
    card.style.setProperty('--drag-y', '0px');

    card.addEventListener('pointerdown', startDrag);
  });

  function startDrag(e) {
    /* 오른쪽 클릭 무시 */
    if (e.button && e.button !== 0) return;

    e.preventDefault();
    const card = e.currentTarget;

    /* 포인터 캡처 — 커서가 카드 밖으로 나가도 이벤트 수신 */
    card.setPointerCapture(e.pointerId);

    /* 클릭한 카드를 최상위로 */
    maxZ++;
    card.style.zIndex = maxZ;
    card.style.cursor = 'grabbing';

    /* 드래그 시작 좌표 */
    const startX = e.clientX;
    const startY = e.clientY;

    /* 현재 누적된 드래그 오프셋 읽기 */
    const prevDragX =
      parseFloat(card.style.getPropertyValue('--drag-x')) || 0;
    const prevDragY =
      parseFloat(card.style.getPropertyValue('--drag-y')) || 0;

    function onMove(e) {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      card.style.setProperty('--drag-x', prevDragX + dx + 'px');
      card.style.setProperty('--drag-y', prevDragY + dy + 'px');
    }

    function onUp(e) {
      card.releasePointerCapture(e.pointerId);
      card.style.cursor = 'grab';
      card.removeEventListener('pointermove', onMove);
      card.removeEventListener('pointerup', onUp);
    }

    card.addEventListener('pointermove', onMove);
    card.addEventListener('pointerup', onUp);
  }
}

/* ============================================
   7. Closing 썸네일 스크롤 이동 애니메이션
   섹션이 뷰포트에 진입하면 좌측 썸네일이
   우측 이미지의 흰 벽면 영역으로 수평 이동
   ============================================ */

function initClosingThumbScroll() {
  const canvas = document.querySelector('.closing-section__canvas');
  const thumb = document.querySelector('.closing__thumb');
  if (!canvas || !thumb) return;

  /*
   * 이동 경로 (캔버스 % 단위):
   *   시작 — CSS 기본값 (left: 20.10%, top: 16.79%)
   *   도착 — 우측 이미지의 흰색 콘크리트 벽면 중심
   *          캔버스 기준 약 left: 59%, top: 33%
   */
  const dxPct = 50.63; /* 수평 이동량 (캔버스 너비의 %) — 우측 +30px 보정 */
  const dyPct = 2; /* 수직 이동량 (캔버스 높이의 %) — 상단 -30px 보정 */

  /* easeInOutCubic — 시작/끝 느리고 중간 빠른 가감속 */
  function ease(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function tick() {
    const rect = canvas.getBoundingClientRect();
    const vh = window.innerHeight;

    /*
     * progress:
     *   0 → 캔버스 상단이 뷰포트 하단에 닿은 순간 (진입 시작)
     *   1 → 캔버스 하단이 뷰포트 하단에 닿은 순간 (하단 전부 노출)
     */
    let t = 1 - (rect.bottom - vh) / rect.height;
    t = Math.max(0, Math.min(1, t));

    const e = ease(t);
    const px = dxPct / 100 * rect.width * e;
    const py = dyPct / 100 * rect.height * e;

    thumb.style.transform = 'translate(' + px + 'px,' + py + 'px)';

    requestAnimationFrame(tick);
  }

  /* 매 프레임마다 위치 체크 — scroll 이벤트보다 안정적 */
  requestAnimationFrame(tick);
}
