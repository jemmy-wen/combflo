/* CombFlo — LINE Tag 廣告成效追蹤（獨立檔，不用改其他 JS）
 *
 * 瀏覽（pv）：開任一頁送一次。
 * 轉換（cv）：本次有按送出聯絡表單，而且感謝畫面出現（代表寫入成功）才送，和 GA4 的 generate_lead 同一個判斷。
 * 追蹤事件不帶任何表單內容、作答內容或 Email。
 *
 * 只在 ingsist.com 上運作；本機或 vercel.app 預覽不會送資料。
 * 本機測試：網址加 ?cfl_debug=1，指令只排進 window._ltq 並印在主控台，不會送到 LINE。
 */
(() => {
  const TAG_ID = 'f5b12048-53db-4099-a6d7-44719e445322';
  const live = /(^|\.)ingsist\.com$/.test(location.hostname);
  const debug = !live && /[?&]cfl_debug=1/.test(location.search);
  if (!live && !debug) return;

  /* LINE Tag Base Code（LINE 後台原始內容，請勿修改）；debug 模式只建立佇列，不載入 LINE 的程式 */
  if (live) {
    (function(g,d,o){
      g._ltq=g._ltq||[];g._lt=g._lt||function(){g._ltq.push(arguments)};
      var h='https://d.line-scdn.net';
      var s=d.createElement('script');s.async=1;
      s.src=o||h+'/n/line_tag/public/release/v1/lt.js';
      var t=d.getElementsByTagName('script')[0];t.parentNode.insertBefore(s,t);
    })(window, document);
  } else {
    window._ltq = window._ltq || [];
    window._lt = window._lt || function () {
      window._ltq.push(arguments);
      console.log('[cf-line]', JSON.stringify(Array.from(arguments)));
    };
  }
  window._lt('init', { customerType: 'lap', tagId: TAG_ID });
  window._lt('send', 'pv', [TAG_ID]);

  // 轉換：只有盤點頁有聯絡表單
  const form = document.querySelector('[data-form]');
  const thanks = document.querySelector('[data-thanks]');
  if (!form || !thanks) return;

  let submitted = false;
  let converted = false;
  document.addEventListener('submit', e => { if (e.target === form) submitted = true; }, true);
  new MutationObserver(() => {
    if (thanks.hidden || !submitted || converted) return; // 回訪者直接看到感謝畫面時不算
    submitted = false;
    converted = true;
    window._lt('send', 'cv', { type: 'Conversion' }, [TAG_ID]);
  }).observe(thanks, { attributes: true, attributeFilter: ['hidden'] });
})();
