/* BlackHole.js — agujero negro independiente (canvas 2D, sin librerías).
   No modifica nada de tu juego: solo expone window.BlackHole.

   USO:
     const bh = BlackHole.create({ src:'blackhole.png', x:12500, y:0, radius:150 });
     // cada cuadro:     bh.update(dt);                 // dt en segundos
     //                  bh.draw(ctx, pantallaX, pantallaY, zoom);
     // gravedad:        const g = bh.pull(naveX, naveY); // {dist, ax, ay, captured}
*/
(function (root) {
  'use strict';
  // Medidas de blackhole.png (esfera negra y disco inclinado)
  const HOLE = { w: 1659, h: 875, cx: 858, cy: 402, r: 185, tilt: -0.404 };

  function create(o) {
    o = o || {};
    const img = new Image();
    let ok = false;
    img.onload = function () { ok = true; };
    img.src = o.src || 'blackhole.png';

    const bh = {
      x: o.x || 0, y: o.y || 0,
      radius: o.radius || 150,                  // radio del horizonte (negro) en unidades del mundo
      tilt: o.tilt != null ? o.tilt : HOLE.tilt, // inclinación del disco (radianes)
      speed: o.speed || 1,                       // velocidad de giro
      pullRange: o.pullRange || (o.radius || 150) * 14,
      t: 0
    };

    // Partículas de gas que giran sin parar sobre el disco
    const P = [];
    for (let i = 0; i < 170; i++) {
      P.push({ a: Math.random() * 6.2832, r: 1.3 + Math.pow(Math.random(), 1.5) * 2.0, s: .7 + Math.random() * .6, h: Math.random() });
    }

    bh.update = function (dt) { bh.t += (dt || 0) * bh.speed; };

    function swirl(ctx, sx, sy, R, front) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(bh.tilt);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = 0; i < P.length; i++) {
        const p = P[i], w = .5 / Math.pow(p.r, 1.5) * p.s;      // más cerca = más rápido
        const a = p.a + bh.t * w * 2.4, s = Math.sin(a);
        if ((s > 0) !== front) continue;
        const k = (p.r - 1.3) / 2.0, rr = p.r * R, a2 = a - w * .5;
        const x1 = Math.cos(a) * rr, y1 = s * rr * .30, x2 = Math.cos(a2) * rr, y2 = Math.sin(a2) * rr * .30;
        ctx.strokeStyle = 'rgba(255,' + Math.round(235 - 120 * k) + ',' + Math.round(170 - 140 * k) + ',' + ((.5 - .32 * k) * (.55 + .45 * p.h)).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1, R * .02 * (1.2 - k));
        ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x1, y1); ctx.stroke();
      }
      ctx.restore();
    }

    // Dibuja el agujero negro centrado en (sx, sy) de la pantalla. zoom = escala del mundo a pantalla.
    bh.draw = function (ctx, sx, sy, zoom) {
      const R = bh.radius * (zoom || 1);
      if (R < .5) return;
      // resplandor
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(sx, sy, R * .9, sx, sy, R * 4.4);
      g.addColorStop(0, 'rgba(255,150,50,.34)'); g.addColorStop(.35, 'rgba(255,110,30,.12)'); g.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = g; ctx.fillRect(sx - R * 4.4, sy - R * 4.4, R * 8.8, R * 8.8);
      ctx.restore();
      swirl(ctx, sx, sy, R, false);                       // gas por detrás
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(sx, sy, R * .98, 0, 6.2832); ctx.fill(); // esfera negra
      const s = R / HOLE.r;
      ctx.save();
      ctx.translate(sx, sy); ctx.rotate(bh.tilt - HOLE.tilt);
      ctx.globalAlpha = .94 + .06 * Math.sin(bh.t * 1.7);  // respiración suave
      if (ok) ctx.drawImage(img, -HOLE.cx * s, -HOLE.cy * s, HOLE.w * s, HOLE.h * s);
      ctx.restore();
      swirl(ctx, sx, sy, R, true);                        // gas por delante
    };

    // Atracción: devuelve aceleración hacia el agujero y si la nave fue "capturada"
    bh.pull = function (px, py) {
      const dx = bh.x - px, dy = bh.y - py, d = Math.hypot(dx, dy) || 1;
      if (d > bh.pullRange) return { dist: d, ax: 0, ay: 0, captured: false };
      const k = Math.pow(1 - d / bh.pullRange, 2) * 900;
      return { dist: d, ax: dx / d * k, ay: dy / d * k, captured: d < bh.radius * 1.1 };
    };
    return bh;
  }
  root.BlackHole = { create: create, HOLE: HOLE };
})(typeof window !== 'undefined' ? window : this);
