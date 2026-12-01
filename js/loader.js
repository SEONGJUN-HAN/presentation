/* ============================================================
   loader.js — 슬라이드 자동 탐색 로더 (SLIDE_COUNT 불필요)

   ✏️ 새 발표자료를 만들 때 CURRENT_DECK 만 바꾸면 됩니다.
   ✏️ 슬라이드는 01.html, 02.html, 03.html ... 순서대로
      "끊김 없이" 번호를 매기면 자동으로 끝까지 읽습니다.
      (예: 01,02,03 OK / 01,02,04 → 03에서 멈춤)

   ⚠️ 이 로더는 fetch 를 쓰므로 file:// 로 직접 열면 막힙니다.
      개발 중에는 로컬 서버로 여세요:
        npx serve        (또는 VS Code Live Server)
      최종 배포본은 build.js 결과(dist/*.html) 단일 파일을 쓰면
      서버 없이 어디서든 열립니다.
   ============================================================ */

// ─── 여기만 수정 ──────────────────────────────
// 첫 화면(덱 선택)에 보일 목록. folder 는 slides/ 안의 폴더명입니다.
// 여기 없는 덱도 ?deck=폴더명 으로는 열립니다. (예: index.html?deck=_템플릿)
const DECKS = [
    // { folder: '오토핫키교육',        title: '업무 자동화를 내 손으로 만든다', desc: 'AutoHotkey 실전 가이드' },
    // { folder: '업무자동화_경험_공유', title: '업무자동화, 컴퓨터에게 일을 맡기자', desc: '4가지 무기, 그리고 AI' },
    // { folder: '1정_예산회계', title: '1정_예산회계', desc: '1정_예산회계' },
    { folder: 'AI업무자동화_연수',  title: '코드를 몰라도, 내 업무는 내가 자동화한다', desc: '채팅 → 엑셀·브라우저 → 오토핫키 (3시간)' },
    { folder: '원인행위_자동화_실습', title: '원인행위, 품목 입력부터 결재까지 자동으로', desc: '품목 입력 · 본문 작성 · 결재 클릭 (3시간)' },
    { folder: '진안교육청_AI업무자동화', title: '도구는 이미 있다, 고쳐 쓰면 내 것이 된다', desc: '업무 흐름별 도구 · 전북AI로 고치기 · 안티그래비티 (3시간)' },
    // { folder: '교데통_사용자교육',title: '교육행정 데이터 통합관리 시스템', desc: '사용자 교육 — 구조 파악 · 취합 실습 · 공문 만들기 · 법령·지침 MCP' },
];
const MAX_SLIDES = 300;                       // 무한 루프 방지용 안전 상한
// ──────────────────────────────────────────────

// 주소 뒤에 ?deck=폴더명 이 있으면 그 덱을, 없으면 덱 선택 화면을 띄웁니다.
// 링크마다 독립적으로 동작하므로 여러 덱을 탭 여러 개로 동시에 열 수 있습니다.
const CURRENT_DECK = new URLSearchParams(location.search).get('deck');

function padNum(n) {
    return String(n).padStart(2, '0');
}

async function loadSlides() {
    const deck = document.getElementById('deck');
    let loaded = 0;

    // 덱 이름을 DOM에 남겨 둡니다.
    // → 슬라이드가 자체 padding 을 갖는 덱은 css 에서
    //   [data-deck="..."] 로 컨테이너 padding 을 0 으로 만들 수 있습니다.
    deck.dataset.deck = CURRENT_DECK;

    for (let i = 0; i < MAX_SLIDES; i++) {
        const file = `slides/${CURRENT_DECK}/${padNum(i + 1)}.html`;

        let response;
        try {
            // cache: 'no-store' → 슬라이드를 항상 새로 받아옵니다.
            // (파일명은 그대로인데 내용만 바뀐 경우, 브라우저가 옛 슬라이드를
            //  캐시에서 꺼내 쓰는 것을 방지)
            response = await fetch(file, { cache: 'no-store' });
        } catch (err) {
            // 네트워크 오류 또는 file:// 차단
            if (i === 0) {
                showFatalError(deck, file, err);
            }
            break;
        }

        // 404 등 → 더 이상 슬라이드가 없다고 보고 종료
        if (!response.ok) {
            if (i === 0) {
                showFatalError(
                    deck, file,
                    new Error(`HTTP ${response.status} — 첫 슬라이드를 찾을 수 없습니다.`)
                );
            }
            break;
        }

        const html = await response.text();

        const slideEl = document.createElement('div');
        slideEl.className = 'slide-container';
        slideEl.id = `slide-${i}`;
        slideEl.innerHTML = html;

        // data-important="true" 감지 → .important 클래스 자동 추가
        if (slideEl.querySelector('[data-important="true"]')) {
            slideEl.classList.add('important');
        }

        deck.appendChild(slideEl);
        loaded++;
    }

    if (loaded > 0 && typeof initPresentation === 'function') {
        initPresentation();
    }
}

/* 첫 슬라이드조차 못 읽었을 때(보통 file:// 또는 폴더명 오타) 안내 */
function showFatalError(deck, file, err) {
    const slide = document.createElement('div');
    slide.className = 'slide-container active';
    slide.innerHTML = `
        <h2 class="slide-title" style="color:#ef4444; border-left-color:#ef4444;">
            슬라이드를 불러올 수 없습니다
        </h2>
        <div class="content-area" style="justify-content:center;">
            <div class="info-box" style="border-left-color:#ef4444;">
                <p style="color:#ef4444; font-size:20px; margin-bottom:10px;">
                    <strong>${file}</strong> 읽기 실패
                </p>
                <p>다음을 확인하세요:</p>
                <ul style="margin-top:8px;">
                    <li><code>CURRENT_DECK</code> 폴더명이 정확한가요? (현재: <code>${CURRENT_DECK}</code>)</li>
                    <li><code>file://</code> 로 직접 열지 않았나요? → 로컬 서버로 여세요 (<code>npx serve</code>)</li>
                    <li>슬라이드 번호가 <code>01.html</code> 부터 시작하나요?</li>
                </ul>
                <p style="font-size:15px; margin-top:8px;">오류: ${err.message}</p>
            </div>
        </div>`;
    deck.appendChild(slide);

    // 컨트롤바 최소 표시
    const ind = document.getElementById('slideIndicator');
    if (ind) ind.innerText = '0 / 0';
}

/* ?deck= 없이 열었을 때: 덱 선택 화면 */
function showDeckPicker() {
    document.body.classList.add('picker-mode');

    const cards = DECKS.map(d => `
        <a class="picker-card" href="?deck=${encodeURIComponent(d.folder)}">
            <span class="picker-card__title">${d.title}</span>
            <span class="picker-card__desc">${d.desc}</span>
        </a>`).join('');

    const picker = document.createElement('main');
    picker.className = 'deck-picker';
    picker.innerHTML = `
        <h1 class="picker-heading">발표자료</h1>
        <p class="picker-hint">볼 자료를 고르세요. 여러 개를 동시에 보려면 새 탭으로 여세요.</p>
        <div class="picker-list">${cards}</div>`;
    document.body.appendChild(picker);
}

window.addEventListener('DOMContentLoaded', () => {
    if (CURRENT_DECK) {
        document.title = CURRENT_DECK;
        loadSlides();
    } else {
        showDeckPicker();
    }
});
