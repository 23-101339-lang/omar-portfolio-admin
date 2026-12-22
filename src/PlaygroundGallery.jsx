import { PlaygroundArt } from './PlaygroundArt.jsx';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useReveal } from './motion.jsx';

const base = import.meta.env.BASE_URL + 'assets/';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const paths = {
  close: 'M5 5l14 14 M19 5L5 19',
  next: 'M3 12h18 M13 4l8 8-8 8',
  previous: 'M21 12H3 M11 4l-8 8 8 8',
};
function Icon({ type }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d={paths[type]} /></svg>;
}

function Tile({ items,index, open, active, children }) {
  const { photo, video, name } = items[index];
  const [tile, visible] = useReveal(false, 90);
  const clip = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const player = clip.current;
    if (!player || !visible || !active) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false;
    function sync() {
      if (inView && !document.hidden && !motion.matches) {
        player.play().catch(() => {}); // The cover remains available if autoplay is blocked.
      } else {
        player.pause();
        if (motion.matches) setReady(false);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    observer.observe(player);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      player.pause();
    };
  }, [active, visible]);

  return (
    <div ref={tile} className={'project-media playground-tile' + (visible ? ' is-visible' : '') + (index === 2 ? ' playground-portrait' : '')}>
      <div className="playground-tile-content project-cover" aria-hidden="true">
        {photo ? <img src={photo} alt="" loading="lazy" /> : children}
        {video && <video ref={clip} className={'pg-reel pg-' + name.toLowerCase() + (ready ? ' ready' : '')}
          src={visible ? video : undefined} muted loop playsInline preload="metadata"
          onPlaying={() => setReady(true)} onError={() => setReady(false)} />}
      </div>
      <button className="pg-hit" type="button" aria-label={'Open ' + name} onClick={() => open(index)} />

    </div>
  );
}

function ElasticCircle() {
  const [tile, visible] = useReveal(false, 90);
  const surface = useRef(null);
  function track(event) {
    const el = surface.current;
    const box = el.getBoundingClientRect();
    const radius = box.width * 0.273;
    const limit = (v, size) => Math.min(size - radius, Math.max(radius, v)) - size / 2;
    el.style.setProperty('--dx', limit(event.clientX - box.left, box.width) + 'px');
    el.style.setProperty('--dy', limit(event.clientY - box.top, box.height) + 'px');
  }
  function release() {
    const el = surface.current;
    el.style.removeProperty('--dx');
    el.style.removeProperty('--dy');
    if (!reduced()) {
      el.getAnimations().forEach(animation => animation.cancel());
      el.animate([{scale:'1'}, {scale:'.78 1.14'}, {scale:'1.12 .9'}, {scale:'1'}],
        {duration: 570, easing: 'ease-out'});
    }
  }
  return <div ref={tile} className={'project-media playground-tile pg-specimen' + (visible ? ' is-visible' : '')}>
    <button type="button" aria-label="Move the circle or press to bounce" className="pg-hit"
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); track(e); }}
      onPointerMove={e => { if (e.buttons || (e.pointerType === 'mouse' && !reduced())) track(e); }}
      onPointerLeave={e => { if (!e.buttons) release(); }} onPointerCancel={release} onPointerUp={release}
      onClick={event => { if (event.detail === 0) release(); }}>
      <span ref={surface} className="pg-field" aria-hidden="true">
        {[0,1,2,3,4].map(i => <span key={i} style={{'--i': i}} />)}
      </span>
    </button>
  </div>;
}

function ViewerVideo({ video, name }) {
  const clip = useRef(null);
  const [playing, setPlaying] = useState(false);
  function toggle() {
    const player = clip.current;
    if (player.paused) player.play().catch(() => {});
    else player.pause();
  }
  return <video ref={clip} src={video} muted playsInline loop autoPlay={!reduced()}
    role="button" tabIndex={0} aria-label={(playing ? 'Pause ' : 'Play ') + name}
    onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
    onClick={toggle} onKeyDown={event => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        toggle();
      }
    }} />;
}

function Viewer({ items,index, change, close }) {
  const dialog = useRef(null);
  const { name, photo, video } = items[index];
  const step = delta => change((index + delta + items.length) % items.length);
  useLayoutEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} className="pg-viewer" aria-label={name}
    onCancel={close} onClick={e => { if (e.target === dialog.current) close(); }}
    onKeyDown={e => {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    }}>
    <button type="button" className="pg-control pg-close" onClick={close} aria-label="Close"><Icon type="close" /></button>
    {photo ? <img key={photo} src={photo} alt={name} /> :
      <ViewerVideo key={video} video={video} name={name} />}
    <div className="pg-nav">
      <button type="button" className="pg-control" onClick={() => step(-1)} aria-label="Previous"><Icon type="previous" /></button>
      <span aria-live="polite">0{index + 1} / 0{items.length}</span>
      <button type="button" className="pg-control" onClick={() => step(1)} aria-label="Next"><Icon type="next" /></button>
    </div>
  </dialog>;
}

export function PlaygroundGallery({ dwellix,records }) {
  const items=records.map(r=>({name:r.title,photo:r.video?null:r.image,video:r.video}))
  function tile(i){
   const r=records[i]
   if(!r)return null
   return <Tile key={r.id} {...props} index={i}>{r.image==='/assets/dwellix-home-hero.jpg'?dwellix:<img src={r.image} alt="" loading="lazy"/>}</Tile>
  }
  const [current, setCurrent] = useState(null);
  const props = { items,active: current === null, open: setCurrent };
  return <section className="playground-gallery" aria-label="Playground gallery">
    {tile(0)}
    <ElasticCircle />
    <div className="playground-experiments">
      <PlaygroundArt variant="field" />
      <PlaygroundArt variant="fan" />
    </div>
    {tile(1)}{tile(2)}
    {records.length>3&&<div className="playground-photos">{records.slice(3).map((_,i)=>tile(i+3))}</div>}
    {current !== null && <Viewer items={items} index={current} change={setCurrent} close={() => setCurrent(null)} />}
  </section>;
}
