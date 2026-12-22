import React, { useEffect, useRef } from 'react';
import { useReveal } from './motion.jsx';

const tau = Math.PI * 2;

// The strokes turn toward the pointer and shorten near its center.
function field(ctx, w, h, x, y, pulse) {
  ctx.strokeStyle = '#fffbec';
  ctx.lineWidth = w / 134;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const step = w / 23;
  for (let i = 1; i < 23; i++) {
    for (let j = -7; j <= 7; j++) {
      const px = step * i, py = h / 2 + j * step;
      const dx = px - x * w, dy = py - y * h;
      const r = Math.hypot(dx, dy) / w;
      const angle = Math.atan2(dy, dx) + 1.6 - r * 3 + pulse * Math.cos(r * 12);
      const len = step * Math.min(.34, r * 3);
      const a = Math.cos(angle) * len, b = Math.sin(angle) * len;
      ctx.moveTo(px - a, py - b);
      ctx.lineTo(px + a, py + b);
    }
  }
  ctx.stroke();
}

function fan(ctx, w, h, x, y, pulse) {
  ctx.fillStyle = '#131212';
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((x - .5) * tau + pulse * .55);
  const radius = h * .393;
  const petals = 18;
  for (let i = 0; i < petals; i++) {
    ctx.rotate(tau / petals);
    const length = radius * (.89 + .11 * Math.cos(3 * i * tau / petals + y * tau));
    ctx.beginPath();
    ctx.ellipse(length / 2, 0, length / 2, radius * (.053 + .105 * y), (y - .5) * .8, 0, tau);
    ctx.fill();
  }
  ctx.restore();
}

export function PlaygroundArt({ variant }) {
  const [tile, visible] = useReveal(false, 90);
  const canvas = useRef(null);
  const target = useRef({ x: .5, y: .5, pulse: 0 });
  const wake = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext('2d');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const draw = variant === 'field' ? field : fan;
    const point = { ...target.current };
    let frame, last = 0;
    function paint(time) {
      frame = null;
      const ease = motion.matches ? 1 : 1 - Math.exp(-Math.min(48, time - last) / 86);
      last = time;
      let moving = false;
      for (const key of ['x', 'y', 'pulse']) {
        const distance = target.current[key] - point[key];
        point[key] += distance * ease;
        if (Math.abs(distance) > .0005) moving = true;
      }
      if (target.current.pulse && point.pulse > .88) {
        target.current.pulse = 0;
        moving = true;
      }
      ctx.clearRect(0, 0, el.width, el.height);
      draw(ctx, el.width, el.height, point.x, point.y, point.pulse);
      if (moving) wake.current();
    }
    wake.current = () => { if (frame == null) frame = requestAnimationFrame(paint); };
    const observer = new ResizeObserver(([{ contentRect }]) => {
      const density = Math.min(devicePixelRatio, 2);
      el.width = Math.round(contentRect.width * density);
      el.height = Math.round(contentRect.height * density);
      wake.current();
    });
    observer.observe(el);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [variant]);

  function move(e) {
    const box = e.currentTarget.getBoundingClientRect();
    target.current.x = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
    target.current.y = Math.max(0, Math.min(1, (e.clientY - box.top) / box.height));
    wake.current();
  }
  function reset() {
    target.current.x = target.current.y = .5;
    wake.current();
  }
  return <div ref={tile} className={'project-media playground-tile pg-art pg-art-' + variant + (visible ? ' is-visible' : '')}>
    <button className="pg-hit" type="button" aria-label={variant === 'field' ? 'Move or press to ripple the lines' : 'Move or press to spin the flower'}
      onPointerDown={move} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}
      onClick={() => { target.current.pulse = 1; wake.current(); }}>
      <canvas ref={canvas} aria-hidden="true" />
    </button>
  </div>;
}
