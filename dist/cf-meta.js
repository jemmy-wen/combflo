/* CombFlo — Meta Pixel 廣告成效追蹤（獨立檔，不用改其他 JS）
 *
 * PageView：開任一頁送一次。
 * CombfloCheckStart（自訂）：按開始／重新開始盤點，每次開頁只算一次。
 * CombfloCheckComplete（自訂）：答完盤點。
 * Lead：本次有按送出聯絡表單，而且感謝畫面出現（代表寫入成功）才送，和 GA4 的 generate_lead 同一個判斷。
 * 事件不帶任何表單內容、作答內容或 Email；Meta 的自動蒐集（autoConfig）已關閉。
 *
 * 只在 ingsist.com 上運作；本機或 vercel.app 預覽不會送資料。
 * 本機測試：網址加 ?cfp_debug=1，指令只印在主控台，不會送到 Meta。
 */
(() => {
  const PIXEL_ID = '1174156221714786';
  const live = /(^|\.)ingsist\.com$/.test(location.hostname);
  const debug = !live && /[?&]cfp_debug=1/.test(location.search);
  if (!live && !debug) return;

  /* Meta Pixel 基本程式碼；debug 模式不載入 Meta 的程式 */
  if (live) {
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
  } else {
    window.fbq = function () { console.log('[cf-meta]', JSON.stringify(Array.from(arguments))); };
  }
  window.fbq('set', 'autoConfig', false, PIXEL_ID); // 要放在 init 之前
  window.fbq('init', PIXEL_ID);
  window.fbq('track', 'PageView');

  const sent = new Set();
  function once(method, name) {
    if (sent.has(name)) return;
    sent.add(name);
    window.fbq(method, name);
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-start], [data-restart]')) once('trackCustom', 'CombfloCheckStart');
  }, true);

  if (document.body.classList.contains('page-check')) {
    new MutationObserver(() => {
      if (document.body.dataset.screen === 'loading') once('trackCustom', 'CombfloCheckComplete');
    }).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
  }

  const form = document.querySelector('[data-form]');
  const thanks = document.querySelector('[data-thanks]');
  if (!form || !thanks) return;
  let submitted = false;
  document.addEventListener('submit', e => { if (e.target === form) submitted = true; }, true);
  new MutationObserver(() => {
    if (thanks.hidden || !submitted) return; // 回訪者直接看到感謝畫面時不算
    submitted = false;
    once('track', 'Lead');
  }).observe(thanks, { attributes: true, attributeFilter: ['hidden'] });
})();
