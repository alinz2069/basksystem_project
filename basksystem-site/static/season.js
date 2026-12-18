(() => {
  // ===== 設定區 =====
  const SEASON_MONTHS = {
    spring: [3, 4, 5],
    summer: [6, 7, 8],
    autumn: [9, 10, 11],
    winter: [12, 1, 2],
  };
  const DEFAULT_MODE = 'both'; // 'ambient'（環境粒子）| 'click'（點擊生長）| 'both'

  const FX = {
    spring: { icon: '🌱', fall: ['🌸', '🌱'], speed: 0.7, drift: 0.6 },
    summer: { icon: '🌳', fall: ['✨', '🍃'], speed: 0.4, drift: 0.4 },
    autumn: { icon: '🍁', fall: ['🍁', '🍂'], speed: 1.0, drift: 1.0 },
    winter: { icon: '❄️', fall: ['❄️', '❅'], speed: 0.8, drift: 0.5 },
  };
  // ==================

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // 預覽用網址參數：?fx=ambient|click|both  &season=spring|summer|autumn|winter
  const q = new URLSearchParams(location.search);
  const month = new Date().getMonth() + 1;
  const autoSeason = Object.keys(SEASON_MONTHS).find(s => SEASON_MONTHS[s].includes(month));
  const season = FX[q.get('season')] ? q.get('season') : autoSeason;
  const mode = ['ambient', 'click', 'both'].includes(q.get('fx')) ? q.get('fx') : DEFAULT_MODE;
  const S = FX[season];
  const useAmbient = mode !== 'click';
  const useClick = mode !== 'ambient';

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

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.random() * a.length | 0];
  const ambient = [], grows = [];

  // 環境粒子：從頂部緩緩飄落
  const spawnAmbient = () => ambient.push({
    ch: pick(S.fall), x: rnd(0, innerWidth), y: -20,
    vx: rnd(-.4, .4) * S.drift, vy: rnd(.5, 1.2) * S.speed,
    size: rnd(12, 20), a: rnd(.5, .9), ph: rnd(0, 6.28),
  });

  // 點擊：圖示從點擊處「長出來」再淡出
  if (useClick) addEventListener('click', e =>
    grows.push({ ch: S.icon, x: e.clientX, y: e.clientY, t0: performance.now(), dur: 1800, size: 48 }));

  ctx.textAlign = 'center';
  (function loop(now) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);

    if (useAmbient) {
      if (Math.random() < .08 && ambient.length < 60) spawnAmbient();
      for (let i = ambient.length - 1; i >= 0; i--) {
        const p = ambient[i];
        p.x += p.vx + Math.sin(now / 900 + p.ph) * .3; p.y += p.vy;
        if (p.y > innerHeight + 20) { ambient.splice(i, 1); continue; }
        ctx.globalAlpha = p.a; ctx.font = `${p.size}px serif`; ctx.textBaseline = 'middle';
        ctx.fillText(p.ch, p.x, p.y);
      }
    }

    for (let i = grows.length - 1; i >= 0; i--) {
      const g = grows[i], t = (now - g.t0) / g.dur;
      if (t >= 1) { grows.splice(i, 1); continue; }
      const k = Math.min(t / .4, 1), ease = 1 - (1 - k) ** 3;      // 前 40% 長大
      ctx.globalAlpha = t < .6 ? 1 : 1 - (t - .6) / .4;            // 後 40% 淡出
      ctx.font = `${g.size * (.2 + .8 * ease)}px serif`; ctx.textBaseline = 'bottom';
      ctx.fillText(g.ch, g.x, g.y);                                // 以點擊處為「地面」往上長
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(loop);
  })(performance.now());
})();
