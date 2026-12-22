import { PlaygroundGallery } from './PlaygroundGallery.jsx';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Reveal, RollUnit, useReveal, useTextRoll, pace, scrollTravel, usePageParallax } from './motion.jsx';
import { PlateStudy } from './PlateStudy.jsx';
import './styles.css';

const asset = (name) => `${import.meta.env.BASE_URL}assets/${name}.png`;
const homePath = import.meta.env.BASE_URL;
const aboutPath = `${homePath}about`;
const playgroundPath = `${homePath}playground`;
const platePath = `${homePath}work/plate`;
const contactPath = `${homePath}contact`;
import {published} from './database.js'
let email,services,software,profile,content
const menuLinks = [
  { label: 'Work', href: '#top' },
  { label: 'About', href: aboutPath },
  { label: 'Playground', href: playgroundPath },
  { label: 'Contact', href: contactPath },
];


function Navigation({ page = 'home', path, light = false, darkLogo = false }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const dialog = useRef(null);
  const sequence = useRef(null);
  const isHome = page === 'home';
  const currentLink = isHome ? '#top' : page === 'about' ? aboutPath : path;
  const homeLink = isHome ? '#top' : homePath;

  useLayoutEffect(() => {
    if (!open) return;
    const element = dialog.current;
    const smoother = window.ScrollSmoother?.get();
    smoother?.paused(true);
    const media = window.gsap?.matchMedia();
    media?.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = window.gsap.timeline({ defaults: { ease: 'power4.inOut' } });
      sequence.current = tl;
      tl.fromTo(element, {clipPath: 'polygon(0 0,100% 0,100% 0,0 0)'},
        {clipPath: 'polygon(0 0,100% 0,100% 175%,0 100%)', duration: 2 * pace}, 0)
        .from(element.querySelector('.menu-layout'), {rotation: -15, x: -100, y: -100,
          scale: 1.5, opacity: 0.25, duration: 2 * pace}, 0)
        .from(element.querySelectorAll('.reveal-unit'), {yPercent: 120, duration: 1.5 * pace,
          stagger: 0.05 * pace, ease: 'power4.out'}, 0.8 * pace);
      return () => { sequence.current = null; if (tl.reversed() && element.open) element.close(); };
    });
    return () => { media?.revert(); smoother?.paused(false); };
  }, [open]);

  function openMenu() {
    dialog.current.showModal();
    setOpen(true);
  }

  function dismissMenu() {
    const tl = sequence.current;
    if (!tl || !tl.time()) return closeMenu();
    tl.eventCallback('onReverseComplete', closeMenu).reverse();
  }

  function closeMenu() {
    window.ScrollSmoother?.get()?.paused(false);
    dialog.current?.close();
  }

  return (
    <>
      <nav className="header" aria-label="Main">
        <button ref={trigger} type="button" aria-expanded={open} aria-haspopup="dialog"
          aria-controls="site-menu" onClick={openMenu}><span className="bars" aria-hidden="true" />Menu</button>
        <a href={homeLink} className="logo" aria-label="Omar Adham, home">
          <img src={darkLogo ? `${homePath}assets/about-logo.svg` : isHome || light ? asset('logo') : `${homePath}assets/about-logo.svg`} alt="" width="134" height="46" />
        </a>
        <a href={contactPath}>Let’s talk<svg className="talk-arrow" aria-hidden="true" width="15" height="15" viewBox="0 0 16 16"><path d="M2 14 14 2M3 2h11v11" fill="none" stroke="currentColor" strokeWidth="2"/></svg></a>
      </nav>
      {createPortal(<dialog ref={dialog} id="site-menu" className="site-menu" aria-label="Menu" onCancel={event => {
        event.preventDefault();
        dismissMenu();
      }} onClose={() => {
        setOpen(false);
        trigger.current.focus({ preventScroll: true });
      }}>
        <div className="menu-layout">
          <button className="menu-close" type="button" onClick={dismissMenu}>Close</button>
          <a className="menu-logo" href={homeLink} aria-label="Omar Adham, home" onClick={closeMenu}>
            <img src={`${import.meta.env.BASE_URL}assets/menu-logo.svg`} alt="" width="112" height="38" />
          </a>
          <nav className="menu-nav" aria-label="Portfolio">
            <ul className="menu-links">
              {menuLinks.map(({ label, href }) => (
                <li key={href}>
                  <a href={!isHome && href === '#top' ? `${homePath}${href}` : href}
                    aria-current={href === currentLink ? (isHome ? 'location' : 'page') : undefined}
                    onClick={closeMenu}><RollUnit>{label}</RollUnit></a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="menu-preview">
            <img src={asset('menu-preview')} alt="" width="816" height="1456" />
          </div>
          <p className="menu-socials">{['Behance','LinkedIn','Instagram'].map((k,i)=><React.Fragment key={k}>{i>0?' — ':''}{profile[k.toLowerCase()]?<a href={profile[k.toLowerCase()]}>{k}</a>:k}</React.Fragment>)}</p>
        </div>
      </dialog>, document.body)}
    </>
  );
}

function useHeadlineFonts(displayFont = '800 1em "Corbert ExtraBold Compact"') {
  const [headlineReady, setHeadlineReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([
      document.fonts.load(displayFont),
      document.fonts.load('italic 1em "Instrument Serif Web"'),
    ]).then(() => {
      if (mounted) setHeadlineReady(true);
    });
    return () => { mounted = false; };
  }, [displayFont]);

  return headlineReady;
}

function HomeHero() {
  const headlineReady = useHeadlineFonts('900 1em "Corbert Compact"');
  return (
    <header className="home-hero" id="top">
      <Navigation darkLogo />
      <Reveal as="h1" className="home-headline" split="letter" immediate ready={headlineReady} lines={profile.headline.split('\n').map(line=>line.split('*').map((text,i)=>({text:text.trim(),style:i%2?'home-accent':undefined})).filter(x=>x.text))} />
    </header>
  );
}

function PhotoHero() {
  const headlineReady = useHeadlineFonts();
  const title = useRef(null);
  useTextRoll(title, headlineReady, 'words', 1.2, 0.05);
  return (
    <header className="hero about-photo-hero" id="top">
      <img className="hero-image" src={profile.hero} alt="" fetchPriority="high" />
      <div className="hero-scrim" />
      <Navigation page="about" light />
      <div className="hero-headline">
        <h1 ref={title} data-split="words" className={`hero-title reveal ${headlineReady ? 'revealed' : ''}`}>
          <span className="hero-line">
            <RollUnit>Pretty</RollUnit>{' '}
            <RollUnit>is</RollUnit>{'     '}
            <RollUnit className="hero-easy">easy.</RollUnit>
          </span>
          {' '}
          <span className="hero-line">
            <RollUnit>I</RollUnit>{' '}
            <RollUnit>make</RollUnit>{' '}
            <RollUnit>it</RollUnit>
            <span className="hero-space"> </span>
            <RollUnit><em>work,</em></RollUnit>
            <span className="hero-space-serif"> </span>
            <RollUnit>too.</RollUnit>
          </span>
        </h1>
      </div>
    </header>
  );
}

function About() {
  const images = useRef(null);

  useEffect(() => {
    const frames = Array.from(images.current.children);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    function updateReveal() {
      frame = 0;
      const viewportHeight = document.documentElement.clientHeight;
      for (const photo of frames) {
        const { top, height } = photo.getBoundingClientRect();
        // Map the photo entering the viewport to its center reaching the viewport center.
        const distance = viewportHeight / 2 + height / 2;
        const progress = Math.min(1, Math.max(0, (viewportHeight - top) / (distance * pace)));
        const remaining = reducedMotion.matches ? 0 : 1 - progress;
        photo.style.setProperty('--photo-inset', `${remaining * 50}%`);
        photo.style.setProperty('--photo-scale', 1 + remaining * 0.09);
      }
    }

    function scheduleReveal() {
      if (!frame) frame = requestAnimationFrame(updateReveal);
    }

    const resizeObserver = new ResizeObserver(scheduleReveal);
    resizeObserver.observe(images.current);
    window.addEventListener('scroll', scheduleReveal, { passive: true });
    window.addEventListener('portfolio-scroll', scheduleReveal);
    window.addEventListener('resize', scheduleReveal);
    window.addEventListener('pageshow', scheduleReveal);
    reducedMotion.addEventListener('change', scheduleReveal);
    updateReveal();
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener('scroll', scheduleReveal);
      window.removeEventListener('portfolio-scroll', scheduleReveal);
      window.removeEventListener('resize', scheduleReveal);
      window.removeEventListener('pageshow', scheduleReveal);
      reducedMotion.removeEventListener('change', scheduleReveal);
    };
  }, []);

  return (
    <div className="about-page">
      <PhotoHero />
      <main>
        <div className="about-images" ref={images}>
          <div className="about-photo about-portrait">
            <img src={profile.portrait} alt="Omar in a black hoodie against a deep blue backdrop" />
          </div>
          <div className="about-photo about-interior">
            <img src={profile.interior} alt="Omar standing beside a green vintage car in a sunlit room" />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Intro() {
  return (
    <section className="intro" id="about" aria-labelledby="intro-title">
      <img className="eye" src={asset('eye')} alt="" />
      <div id="intro-title" className="intro-copy">
        <Reveal as="h2" className="intro-title display" split="letter" lines={[
          [{ text: 'IT’S NEVER' }, { text: 'just', style: 'serif', splitLetters: true }],
          [{ text: 'A WEBSITE.' }],
        ]} />
        <Reveal as="p" className="eyebrow" split="letter" lines={[[{ text: profile.tagline }]]} />
      </div>
    </section>
  );
}

function SoftwareStrip() {
  const [strip, visible] = useReveal(false, 90);
  useTextRoll(strip, visible, 'words', 1.35, 0.1);

  return (
    <ul ref={strip} aria-label="Software I use" className={`software-strip reveal${visible ? ' revealed' : ''}`}>
      {software.map(({ title:name, image:icon, id }) => (
        <li key={id}>
          <RollUnit>
            <span className="software-mark">
              <img src={icon} width="40" height="40" alt={name} />
              <span aria-hidden="true">{name}</span>
            </span>
          </RollUnit>
        </li>
      ))}
    </ul>
  );
}

// Touch has no persistent hover. Keep one preview active in the reading area.
function useProjectPreviews(grid) {
  useEffect(() => {
    const cards = [...grid.current.querySelectorAll('.project-card')].filter(card => card.querySelector('video'));
    const mobile = matchMedia('(hover: none), (pointer: coarse), (max-width: 760px)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let hovered, focused, playing, frame;
    function update() {
      frame = 0;
      let next;
      if (!document.hidden && !reduced.matches && !document.querySelector('dialog[open]')) {
        const center = window.innerHeight / 2;
        let best = center * 0.68;
        for (const card of cards) {
          const clip = card.querySelector('video');
          const box = clip.parentElement.getBoundingClientRect();
          if (box.bottom <= 0 || box.top >= innerHeight) continue;
          if (card === (focused || hovered)) { next = clip; break; }
          const distance = Math.abs((box.top + box.bottom) / 2 - center);
          if (mobile.matches && distance < best) {
            next = clip;
            best = distance;
          }
        }
      }
      if (playing === next) return;
      playing?.pause();
      playing = next;
      if (next) {
        next.muted = true;
        next.play().catch(() => {}); // Keep the still cover if playback is restricted.
      }
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    const events = new AbortController();
    const listen = (target, event, fn = schedule) => target.addEventListener(event, fn, { passive: true, signal: events.signal });
    for (const card of cards) {
      listen(card, 'pointerenter', e => { if (e.pointerType !== 'touch') { hovered = card; update(); } });
      listen(card, 'pointerleave', () => { hovered = null; schedule(); });
      listen(card, 'focus', () => { if (card.matches(':focus-visible')) { focused = card; update(); } });
      listen(card, 'blur', () => { focused = null; schedule(); });
    }
    for (const event of ['scroll', 'portfolio-scroll', 'resize', 'pageshow']) listen(window, event);
    listen(mobile, 'change');
    listen(reduced, 'change');
    listen(document, 'visibilitychange', update);
    listen(document, 'touchend', () => {
      if (playing?.paused && !document.hidden && !reduced.matches) playing.play().catch(() => {});
    });
    const dialogs = new MutationObserver(update);
    document.querySelectorAll('dialog').forEach(el => dialogs.observe(el, {attributeFilter: ['open']}));
    update();
    return () => {
      dialogs.disconnect();
      events.abort();
      cancelAnimationFrame(frame);
      playing?.pause();
    };
  }, [grid]);
}

function Project({ title, image, imageSrc, imageHeight, alt, children, href, ariaLabel, hoverVideo, wide = false }) {
  const [cover, visible] = useReveal(false, 80);

  const [previewPlaying, setPreviewPlaying] = useState(false);
  const Wrapper = href ? 'a' : 'div';

  return (
    <article className={`project${wide ? ' project-wide' : ''}`}>
      <Wrapper href={href} className="project-card" aria-label={href ? (ariaLabel ?? `View ${title} case study`) : undefined}>
        <div ref={cover} className={`project-media ${visible ? 'is-visible' : ''}`}>
          {image ? <img className="project-cover" src={imageSrc ?? asset(image)} alt={alt} width="660" height={imageHeight} loading="lazy" /> : children}
          {hoverVideo && <video className={`project-hover-video${previewPlaying ? ' is-playing' : ''}`}
            src={hoverVideo} muted loop playsInline preload={visible && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'metadata' : 'none'} aria-hidden="true"
            onPlaying={event => setPreviewPlaying(!event.currentTarget.paused)}
            onPause={() => setPreviewPlaying(false)} onError={() => setPreviewPlaying(false)} />}
        </div>
        <Reveal as="h2" split="letter" className="project-title display" lines={[[{ text: title }]]} />
      </Wrapper>
    </article>
  );
}

function PlatePreview() {
  return (
    <div className="plate-preview" aria-hidden="true">
      <img className="plate-preview-meal" src={`${homePath}assets/plate-preview-meal.png`} alt="" loading="lazy" />
      <div className="plate-preview-phone">
        <div className="plate-preview-screen">
          <span className="plate-preview-island" />
          <img className="plate-preview-screen-meal" src={`${homePath}assets/plate-preview-meal.png`} alt="" loading="lazy" />
          <strong className="plate-preview-headline">Eat Smart,<br /><em>Feel Better</em></strong>
          <p className="plate-preview-copy">Struggling to find meals that suit your digestive needs? Our app helps! Eat with confidence and feel your best every day! Our app helps you discover and customize meals tailored to your specific digestive issues.</p>
          <span className="plate-preview-select">Select Your Digestive Concern <span>⌄</span></span>
          <span className="plate-preview-button">Get Started</span>
        </div>
      </div>
    </div>
  );
}

function DwellixPreview() {
  return (
    <div className="dwellix-preview" aria-hidden="true">
      <div className="dwellix-window dwellix-window-home">
        <div className="dwellix-window-bar"><span /><span /><span /></div>
        <div className="dwellix-home-page">
          <img src={`${homePath}assets/dwellix-home-hero.jpg`} alt="" loading="lazy" />
          <div className="dwellix-page-nav"><b>Dwellix</b><span>Home</span><span>About Us</span><span>Collection</span><span>Services</span><span>Contact Us</span></div>
          <img className="dwellix-home-title" src={`${homePath}assets/dwellix-home-title.svg`} alt="" />
          <p className="dwellix-home-copy">Step into a realm of sophistication, where every home tells a story of timeless elegance. Picture yourself in spaces crafted for comfort and style, where every detail speaks of luxury.</p>
        </div>
      </div>
      <div className="dwellix-window dwellix-window-about">
        <div className="dwellix-window-bar"><span /><span /><span /></div>
        <div className="dwellix-about-page">
          <img className="dwellix-about-photo" src={`${homePath}assets/dwellix-about-hero.jpg`} alt="" loading="lazy" />
          <span className="dwellix-about-shade" />
          <div className="dwellix-page-nav"><b>Dwellix</b><span>Home</span><span>About Us</span><span>Collection</span><span>Services</span><span>Contact Us</span></div>
          <img className="dwellix-about-title" src={`${homePath}assets/dwellix-about-title.svg`} alt="" />
        </div>
      </div>
    </div>
  );
}

function Work() {
  const grid = useRef(null);
  useProjectPreviews(grid);
  return (
    <section ref={grid} className="work" id="work" aria-label="Projects">
      {content.projects.map(r=>{
        const art=r.image==='/assets/plate.png'?<PlatePreview/>:r.image==='/assets/dwellix-home-hero.jpg'?<DwellixPreview/>:null
        return <Project key={r.id} imageHeight={r.image==='/assets/coast-wide.jpg'?768:undefined} ariaLabel={r.link==='/work/dwellix'?r.title+' project, coming soon':undefined} title={r.title} href={r.link||undefined} wide={r.wide} hoverVideo={r.video} image={!art} imageSrc={r.image} alt={r.alt}>{art}</Project>
      })}
    </section>
  );
}

function Services() {
  const section = useRef(null);
  const dialog = useRef(null);
  const [active, setActive] = useState(services[0].label);
  const [detail, setDetail] = useState(null);
  const [loadPreviews, setLoadPreviews] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(any-hover: hover) and (min-width: 850px)');
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setLoadPreviews(true);
      observer.disconnect();
      media.removeEventListener('change', watchDesktop);
    }, { rootMargin: '480px 0px' });

    function watchDesktop() {
      if (media.matches) observer.observe(section.current);
      else observer.disconnect();
    }

    watchDesktop();
    media.addEventListener('change', watchDesktop);
    return () => {
      observer.disconnect();
      media.removeEventListener('change', watchDesktop);
    };
  }, []);

  useLayoutEffect(() => {
    const layout = section.current.querySelector('.services-layout');
    const slot = layout.querySelector('.service-preview-slot');

    function keepPreviewInView() {
      if (!slot.clientHeight) return;
      const bounds = layout.getBoundingClientRect();
      const center = bounds.top + bounds.height / 2;
      const halfHeight = slot.clientHeight / 2;
      const viewportCenter = Math.min(window.innerHeight - halfHeight - 16, Math.max(halfHeight + 16, center));
      const previewCenter = Math.min(bounds.bottom - halfHeight, Math.max(bounds.top + halfHeight, viewportCenter));
      slot.style.setProperty('--service-preview-offset', `${previewCenter - center}px`);
    }

    const media = window.gsap?.matchMedia();
    media?.add('(prefers-reduced-motion: no-preference)', () => {
      const travel = scrollTravel;
      const drift = () => window.innerWidth <= 760 ? 2 : Math.min(16, window.innerWidth * 0.02);
      const timeline = window.gsap.timeline({
        defaults: { ease: 'none', duration: 1 },
        onUpdate: keepPreviewInView,
        scrollTrigger: {
          trigger: section.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });
      timeline.fromTo(layout, { y: () => -travel() }, { y: travel }, 0);
      timeline.fromTo(layout.querySelectorAll('.service-row'),
        { y: index => (2 - index) * drift() },
        { y: index => (index - 2) * drift() },
        0,
      );
    });
    keepPreviewInView();
    window.addEventListener('portfolio-scroll', keepPreviewInView);
    window.addEventListener('scroll', keepPreviewInView, { passive: true });
    window.addEventListener('resize', keepPreviewInView);
    return () => {
      media?.revert();
      window.removeEventListener('portfolio-scroll', keepPreviewInView);
      window.removeEventListener('scroll', keepPreviewInView);
      window.removeEventListener('resize', keepPreviewInView);
    };
  }, []);

  useLayoutEffect(() => {
    if (!detail) return;
    const smoother = window.ScrollSmoother?.get();
    smoother?.paused(true);
    dialog.current.showModal();
    return () => smoother?.paused(false);
  }, [detail]);

  return (
    <section ref={section} id="services" className="services" aria-label="Services">
      <div className="services-layout">
        <p className="services-touch-hint">Select a service to preview</p>
        <ul>
          {services.map(service => (
            <li key={service.label} className="service-row" id={service.label === 'AI Visuals' ? 'playground' : undefined}>
              <button type="button" className={service.label === active ? 'active' : ''} aria-haspopup="dialog"
                onPointerEnter={event => {
                  if (event.pointerType !== 'touch') setActive(service.label);
                }}
                onFocus={event => {
                  if (event.currentTarget.matches(':focus-visible')) setActive(service.label);
                }}
                onClick={() => setDetail(service)}>
                <Reveal className="display" lines={[[{ text: service.label }]]} />
              </button>
            </li>
          ))}
        </ul>
        <div className="service-preview-slot" aria-hidden="true">
          {services.map(service => (
            <img key={service.label} className={`service-preview${service.label === active ? ' is-active' : ''}`}
              src={service.preview} alt="" width={service.width} height={service.height}
              loading={loadPreviews ? 'eager' : 'lazy'} />
          ))}
        </div>
      </div>
      {createPortal(
        <dialog ref={dialog} className="service-dialog" aria-labelledby="service-dialog-title"
          onClose={() => setDetail(null)}
          onClick={event => {
            if (event.target === event.currentTarget) event.currentTarget.close();
          }}>
          {detail && (
            <div className="service-dialog-content">
              <header>
                <h3 id="service-dialog-title" className="display">{detail.label}</h3>
                <button type="button" onClick={() => dialog.current.close()}>Close</button>
              </header>
              <img src={detail.preview} alt={detail.alt}
                width={detail.width} height={detail.height} />
            </div>
          )}
        </dialog>,
        document.body,
      )}
    </section>
  );
}

function Playground() {
  const headlineReady = useHeadlineFonts();
  return (
    <div className="playground-page">
      <Navigation page="playground" path={playgroundPath} />
      <main className="playground-main">
        <Reveal as="h1" className="playground-title" split="letter" immediate ready={headlineReady}
          lines={[[{ text: 'PLAYGROUND' }]]} />
        <PlaygroundGallery records={content.gallery} dwellix={<DwellixPreview />} />
      </main>
      <Footer playground />
    </div>
  );
}

function Footer({ playground = false }) {
  const cairoTime = playground && new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit',
  }).format(new Date());
  return (
    <footer id="contact" className="footer">
      {playground && <div className="playground-footer-info">
        <span>(03) Contact</span><span>Cairo, EG — {cairoTime}</span>
      </div>}
      <Reveal as="p" className="footer-prompt" split="letter" lines={[[{ text: profile.prompt }]]} />
      <a className="footer-cta" href={`mailto:${email}`}>
        <Reveal className="display" lines={[[{ text: 'Say' }, { text: 'hello', style: 'serif' }, { text: '→', style: 'arrow' }]]} />
      </a>
      <div className="footer-meta">
        <a className="display" href={`mailto:${email}`}>{email}</a>
        <span className="eyebrow">© 2026</span>
        <span className="eyebrow">{['Behance','LinkedIn','Instagram'].map((k,i)=><React.Fragment key={k}>{i>0?' — ':''}{profile[k.toLowerCase()]?<a href={profile[k.toLowerCase()]}>{k}</a>:k}</React.Fragment>)}</span>
      </div>
    </footer>
  );
}

const contactFields = [
  { name: 'name', label: 'Name', placeholder: 'Your name', autoComplete: 'name', required: true },
  { name: 'email', label: 'Email', placeholder: 'you@email.com', type: 'email', autoComplete: 'email', required: true },
  { name: 'interest', label: 'Interest', placeholder: 'Product / Brand / AI visuals' },
  { name: 'message', label: 'Message', placeholder: 'Tell me about the project', required: true },
];

function Contact() {
  const headlineReady = useHeadlineFonts();
  const closeLink = useRef(null);
  const [draftOpened, setDraftOpened] = useState(false);
  const referrer = document.referrer ? new URL(document.referrer) : null;
  const previousPage = referrer?.origin === window.location.origin && referrer.pathname.replace(/\/+$/, '') !== contactPath
    ? referrer.href : null;

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === 'Escape' && !event.defaultPrevented) closeLink.current?.click();
    }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  function openEmailDraft(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = data.get('name').trim();
    const interest = data.get('interest').trim();
    const subject = interest ? `Portfolio inquiry — ${interest}` : 'Portfolio inquiry';
    const body = [`Name: ${name}`, `Email: ${data.get('email').trim()}`, `Interest: ${interest || '—'}`, '', data.get('message').trim()].join('\r\n');
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setDraftOpened(true);
  }

  return (
    <div className="contact-page">
      <header className="contact-header">
        <a className="contact-logo" href={homePath} aria-label="Omar Adham, home">
          <img src={`${homePath}assets/menu-logo.svg`} alt="" width="112" height="38" />
        </a>
        <a ref={closeLink} href={previousPage || homePath}>Close</a>
      </header>
      <main className="contact-main">
        <Reveal as="h1" className="contact-title" split="letter" immediate ready={headlineReady} lines={[
          [{ text: 'LET’S WORK' }],
          [{ text: 'together', style: 'serif', splitLetters: true }],
        ]} />
        <form className="contact-form" onSubmit={openEmailDraft} aria-label="Project inquiry">
          {contactFields.map(({ name, label, ...attributes }, index) => (
            <label className="contact-field" key={name} style={{ '--contact-delay': `${110 + index * 95}ms` }}>
              <span>{label}</span>
              {name === 'message' ? <textarea name={name} rows="1" {...attributes} /> : <input name={name} {...attributes} />}
            </label>
          ))}
          <div className="contact-submit">
            <button type="submit">Send <span aria-hidden="true">→</span></button>
            <p role="status">{draftOpened && 'Send the draft from your email app.'}</p>
          </div>
        </form>
      </main>
      <footer className="contact-footer"><a href={`mailto:${email}`}>{email}</a></footer>
    </div>
  );
}

function NotFound({ path }) {
  const headlineReady = useHeadlineFonts();

  const content = useRef(null);
  useTextRoll(content, headlineReady);
  return (
    <div className="not-found-page">
      <Navigation page="not-found" path={path} />
      <main ref={content} className={`not-found-content ${headlineReady ? 'revealed' : ''}`}>
        <h1 className="not-found-code">
          <span className="sr-only">404</span>
          <RollUnit aria-hidden="true">4</RollUnit>
          <span className="not-found-arch" aria-hidden="true">
            <img src={profile.portrait} alt="" width="816" height="1456" />
          </span>
          <RollUnit aria-hidden="true">4</RollUnit>
        </h1>
        <p className="not-found-message"><RollUnit>Page not found</RollUnit></p>
        <a className="not-found-return" href={homePath}>
          <RollUnit>Back home <span aria-hidden="true">→</span></RollUnit>
        </a>
      </main>
    </div>
  );
}

function useSmoothScroll() {
  useLayoutEffect(() => {
    const { gsap, ScrollTrigger, ScrollSmoother } = window;
    if (!gsap || !ScrollTrigger || !ScrollSmoother) return;
    gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let smoother;
    let refreshFrame = 0;
    let mounted = true;

    function notifyScroll() {
      window.dispatchEvent(new Event('portfolio-scroll'));
    }

    function syncMotion() {
      const position = smoother?.scrollTop() ?? window.scrollY;
      smoother?.kill();
      smoother = undefined;
      document.documentElement.classList.toggle('has-smooth-scroll', !reducedMotion.matches);
      if (!reducedMotion.matches) {
        smoother = ScrollSmoother.create({
          wrapper: '#smooth-wrapper',
          content: '#smooth-content',
          smooth: pace,
          smoothTouch: 0.95,
          onUpdate: notifyScroll,
        });
        smoother.scrollTop(position);
      }
      notifyScroll();
    }

    function refresh() {
      if (!mounted || refreshFrame) return;
      refreshFrame = requestAnimationFrame(() => {
        refreshFrame = 0;
        ScrollTrigger.refresh();
      });
    }

    function findTarget(hash) {
      try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
      catch { return document.getElementById(hash.slice(1)); }
    }

    function scrollToHash() {
      const target = findTarget(window.location.hash);
      if (target && smoother) smoother.scrollTo(target, false, 'top top');
    }

    function followAnchor(event) {
      if (!smoother || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href]');
      if (!link || link.target || link.hasAttribute('download')) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
      const target = findTarget(url.hash);
      if (!target) return;
      event.preventDefault();
      if (location.hash !== url.hash) history.pushState(null, '', url.hash);
      smoother.scrollTo(target, true, 'top top');
    }

    syncMotion();
    refresh();
    scrollToHash();
    document.fonts.ready.then(refresh);
    document.addEventListener('load', refresh, true);
    document.addEventListener('click', followAnchor);
    window.addEventListener('hashchange', scrollToHash);
    reducedMotion.addEventListener('change', syncMotion);
    return () => {
      mounted = false;
      cancelAnimationFrame(refreshFrame);
      document.removeEventListener('load', refresh, true);
      document.removeEventListener('click', followAnchor);
      window.removeEventListener('hashchange', scrollToHash);
      reducedMotion.removeEventListener('change', syncMotion);
      smoother?.kill();
      document.documentElement.classList.remove('has-smooth-scroll');
    };
  }, []);
}

function App() {
  useSmoothScroll();
  usePageParallax();
  useEffect(() => {
    // Vite serves the same HTML shell for direct visits, before React renders the targets.
    const id = window.location.hash.slice(1);
    if (id && !window.ScrollSmoother?.get()) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, []);

  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const project=content.projects.find(x=>x.link===path)
  if (project && path === homePath + 'work/dwellix') {
    document.title = project.title+' — Omar Adham';
    return <div className="plate-page"><Navigation page="dwellix" />
      <main className="dwellix-study">
        <h1 className="display">{project.title}</h1>
        <p>Case study coming soon</p>
        <img src={homePath + 'assets/services/ui-ux.jpg'} alt="Dwellix website design on a cottage backdrop" />
        <a href={homePath + '#work'}>← Back to selected work</a>
      </main><Footer /></div>;
  }
  if (project && path === platePath) {
    document.title = project.title+' — Omar Adham';
    return <div className="plate-page"><Navigation page="plate" /><PlateStudy title={project.title} next={content.projects.find(x=>x.link && x.link!==path)} /><Footer /></div>;
  }
  if (path === aboutPath) {
    document.title = 'About — Omar Adham';
    return <About />;
  }
  if (path === playgroundPath) {
    document.title = 'Playground — Omar Adham';
    return <Playground />;
  }
  if (path === contactPath) {
    document.title = 'Contact — Omar Adham';
    return <Contact />;
  }
  if (path !== (homePath.replace(/\/$/, '') || '/')) {
    document.title = '404 — Page not found | Omar Adham';
    return <NotFound path={path} />;
  }
  return <><div className="home-opening"><HomeHero /><main><Intro /><Work />{services.length>0&&<Services />}{software.length>0&&<SoftwareStrip />}</main></div><Footer /></>;
}

// Render the portfolio with native scrolling if the optional motion chunk is unavailable.
const root=createRoot(document.getElementById('root'))
async function boot(){
 if(/^\/admin(?:\/|$)/.test(location.pathname)){
   document.title='Portfolio Admin — Omar Adham'
   const {default:Admin}=await import('./Admin.jsx')
   root.render(<Admin/>)
   return
 }
 const [data,engine]=await Promise.all([published(),import('./animation-engine.js').catch(()=>null)])
 if(engine){Object.assign(window,engine);document.documentElement.classList.add('motion-ready')}
 function bind(d){
   content=d
   profile=d.profile[0]
   if(!profile)throw Error('Missing profile')
   email=profile.email
   services=d.services.map(r=>({...r,label:r.title,preview:r.image}))
   software=d.skills.map(r=>({...r,title:r.title.replace(/^Adobe (Photoshop|Illustrator)$/,'$1')}))
 }
 bind(data)
 let revision=0
 root.render(<App key={revision}/>)
 window.addEventListener('focus',async()=>{
   try{
     const next=await published()
     if(JSON.stringify(next)!==JSON.stringify(content)){bind(next);root.render(<App key={++revision}/>)}
   }catch{}
 })
}
boot().catch(()=>root.render(<div role="alert">Unable to load this page. <button onClick={()=>location.reload()}>Try again</button></div>))
