/* CombFlo — 背景音樂與靜音按鈕（獨立檔，頁面加一行 <script src="bgm.js"></script> 即可）
 *
 * 瀏覽器不允許有聲音的自動播放，所以音樂在訪客第一次點擊／按鍵／觸控時才開始。
 * 按鈕永遠顯示「現在實際有沒有在播」：還沒開始播時顯示靜音圖示，點它就會播放。
 * 訪客主動按靜音後會記在 localStorage，下次來不會自動播放。
 * 按鈕會放在 .fab 後面，CSS 讓它疊在 .fab 上方。
 * 音檔已預先降低約 10dB（iOS Safari 不能用程式調音量），檔案在 assets/audio/bgm.m4a。
 * 曲目：Pixabay「maksymmalko」作品 379533，Pixabay Content License。
 */
(() => {
  const SRC = 'assets/audio/bgm.m4a';
  const KEY = 'combflo.bgm.muted';
  const FADE_MS = 1200;

  let muted = false; // 訪客主動按了靜音
  try { muted = localStorage.getItem(KEY) === '1'; } catch { /* private mode */ }
  let playing = false; // 實際正在出聲

  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'none'; // 開始播放前不下載
  audio.src = SRC;

  // ---- Button ----------------------------------------------------------
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'bgm-btn';
  btn.innerHTML =
    '<svg viewBox="0 0 16 16" width="24" height="24" aria-hidden="true" shape-rendering="crispEdges" fill="currentColor">' +
      '<rect x="1" y="6" width="3" height="4"/><rect x="4" y="5" width="1" height="6"/>' +
      '<rect x="5" y="4" width="1" height="8"/><rect x="6" y="3" width="2" height="10"/>' +
      '<g class="bgm-wave"><rect x="10" y="6" width="1" height="4"/>' +
        '<rect x="12" y="4" width="1" height="1"/><rect x="13" y="5" width="1" height="6"/><rect x="12" y="11" width="1" height="1"/></g>' +
      '<g class="bgm-x"><rect x="10" y="5" width="1" height="1"/><rect x="11" y="6" width="1" height="1"/><rect x="12" y="7" width="2" height="2"/>' +
        '<rect x="14" y="9" width="1" height="1"/><rect x="15" y="10" width="1" height="1"/><rect x="15" y="5" width="1" height="1"/>' +
        '<rect x="14" y="6" width="1" height="1"/><rect x="11" y="9" width="1" height="1"/><rect x="10" y="10" width="1" height="1"/></g>' +
    '</svg>';
  const fab = document.querySelector('.fab');
  if (fab) fab.after(btn); else document.body.append(btn);

  function render() {
    btn.setAttribute('aria-pressed', String(!playing)); // pressed = 靜音中
    btn.classList.toggle('playing', playing);
    const label = playing ? '背景音樂靜音' : '播放背景音樂';
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
  render();

  // ---- Volume fade (iOS ignores volume; the file is pre-attenuated) -----
  let fadeId = 0;
  function fadeTo(target, done) {
    const id = ++fadeId;
    const from = audio.volume;
    const t0 = performance.now();
    (function step(now) {
      if (id !== fadeId) return;
      const k = Math.min(1, Math.max(0, (now - t0) / FADE_MS)); // rAF 時間戳可能比 t0 早一點
      audio.volume = from + (target - from) * k;
      if (k < 1) requestAnimationFrame(step); else done?.();
    })(t0);
  }

  // ---- Playback --------------------------------------------------------
  let wanted = false; // 已經開始過、切回分頁時要接著播
  function play() {
    if (muted) return;
    wanted = true;
    if (!audio.paused) { playing = true; render(); fadeTo(1); return; } // 正在淡出時又按開啟
    audio.volume = 0;
    audio.play().then(() => {
      playing = true;
      render();
      fadeTo(1);
      stopWaiting();
    }).catch(() => { /* 不算有效的使用者手勢（例如觸控捲動），等下一次 */ });
  }
  function pause() {
    playing = false;
    render();
    fadeTo(0, () => audio.pause());
  }

  // 第一次互動就開始播放。pointerdown 讓滑鼠按下去的瞬間就開始；
  // 手機觸控要等手指離開（pointerup / touchend）瀏覽器才算數。
  const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
  function onGesture(e) {
    if (e.target.closest?.('.bgm-btn')) return; // 按鈕自己處理
    if (e.type === 'keydown' && (e.key === 'Escape' || e.key === 'Tab')) return;
    play();
  }
  function stopWaiting() { GESTURES.forEach(t => document.removeEventListener(t, onGesture, true)); }
  if (!muted) GESTURES.forEach(t => document.addEventListener(t, onGesture, true));

  btn.addEventListener('click', () => {
    muted = playing; // 正在播 → 靜音；沒在播 → 播放
    try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch { /* ignore */ }
    if (muted) { wanted = false; stopWaiting(); pause(); } else play();
  });

  // 切到別的分頁時暫停，回來再接著播
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { fadeId++; audio.pause(); playing = false; render(); }
    else if (wanted && !muted) play();
  });
})();
