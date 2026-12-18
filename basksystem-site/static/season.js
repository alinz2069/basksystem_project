(() => {
  // ===== 設定區 =====
  const SEASON_MONTHS = {
    spring: [3, 4, 5],
    summer: [6, 7, 8],
    autumn: [9, 10, 11],
    winter: [12, 1, 2],
  };
  const ICONS = { spring: '🌱', summer: '☀️', autumn: '🍁', winter: '❄️' };
  const SIZE = 18;      // 圖示最終大小（px）
  const DURATION = 1600; // 整個動畫時長（毫秒）
  // ==================

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // 預覽用：網址加 ?season=spring|summer|autumn|winter
  const q = new URLSearchParams(location.search);
  const month = new Date().getMonth() + 1;
  const autoSeason = Object.keys(SEASON_MONTHS).find(s => SEASON_MONTHS[s].includes(month));
  const season = ICONS[q.get('season')] ? q.get('season') : autoSeason;
  const icon = ICONS[season];

  // 畫布（支援高清螢幕）
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const fit = () => {
    const dpr = devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit(); addEventListener('resize', fit);

  // 判斷點擊位置是否落在文字上
  const onText = (x, y) => {
    let node = null;
    if (document.caretPositionFromPoint) {
      const c = document.caretPositionFromPoint(x, y);
      node = c && c.offsetNode;
    } else if (document.caretRangeFromPoint) {
      const r = document.caretRangeFromPoint(x, y);
      node = r && r.startContainer;
    }
    if (!node || node.nodeType !== 3) return false;
    const range = document.createRange();
    range.selectNodeContents(node);
    const pad = 4;
    return [...range.getClientRects()].some(r =>
      x >= r.left - pad && x <= r.right + pad &&
      y >= r.top - pad && y <= r.bottom + pad);
  };

  const grows = [];
  let running = false;

  function loop(now) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (let i = grows.length - 1; i >= 0; i--) {
      const g = grows[i], t = (now - g.t0) / DURATION;
      if (t >= 1) { grows.splice(i, 1); continue; }
      const k = Math.min(t / .4, 1), ease = 1 - (1 - k) ** 3;  // 前 40%：長大
      ctx.globalAlpha = t < .6 ? 1 : 1 - (t - .6) / .4;        // 後 40%：淡出
      ctx.font = `${SIZE * (.25 + .75 * ease)}px serif`;
      ctx.fillText(icon, g.x, g.y);
    }
    ctx.globalAlpha = 1;
    if (grows.length) requestAnimationFrame(loop);
    else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  addEventListener('click', e => {
    // 點到連結、按鈕、圖示、圖片等：不觸發
    if (e.target.closest('a, button, input, textarea, select, label, svg, img, summary, [role="button"]')) return;
    // 點到文字：不觸發
    if (onText(e.clientX, e.clientY)) return;
    grows.push({ x: e.clientX, y: e.clientY, t0: performance.now() });
    if (!running) { running = true; requestAnimationFrame(loop); }
  });
})();
