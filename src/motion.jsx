import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

export const pace = 1.15;

export function RollUnit({ children, className = '', style, ...props }) {
  return (
    <span className={`text-mask ${className}`} style={style} {...props}>
      <span className="reveal-unit">{children}</span>
    </span>
  );
}

export function useTextRoll(ref, active, mode = 'words', duration = 1.5, stagger = mode === 'chars' ? 0.027 : 0.05) {
  useLayoutEffect(() => {
    if (!active || !ref.current) return;
    const units = ref.current.querySelectorAll('.reveal-unit');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timeline;
    function play() {
      timeline?.kill();
      if (!window.gsap) return;
      window.gsap.killTweensOf(units);
      window.gsap.set(units, { clearProps: 'transform' });
      if (motion.matches) return;
      timeline = window.gsap.timeline();
      timeline.fromTo(units, { yPercent: 150 }, {
        yPercent: 0,
        duration: duration * pace,
        stagger: stagger * pace,
        ease: 'power4.out',
        onComplete: () => window.gsap.set(units, { clearProps: 'transform' }),
      });
    }
    play();
    motion.addEventListener('change', play);
    return () => {
      timeline?.kill();
      motion.removeEventListener('change', play);
      window.gsap?.set(units, { clearProps: 'transform' });
    };
  }, [ref, active, duration, stagger]);
}

export function useReveal(immediate = false, threshold = 95) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(immediate);
  useEffect(() => {
    if (immediate) return;
    const element = ref.current;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0, rootMargin: `0px 0px -${100 - threshold}% 0px` });
    observer.observe(element);
    return () => observer.disconnect();
  }, [immediate, threshold]);
  return [ref, visible];
}

export function Reveal({ as: Tag = 'span', lines, split = 'word', className = '', immediate = false, ready = true }) {
  const [ref, visible] = useReveal(immediate);
  useTextRoll(ref, visible && ready, split === 'letter' ? 'chars' : 'words');
  return (
    <Tag ref={ref} data-split={split === 'letter' ? 'chars' : 'words'} className={`reveal ${visible && ready ? 'revealed' : ''} ${className}`}>
      <span className="sr-only">{lines.map(line => line.map(part => part.text).join(' ')).join(' ')}</span>
      <span aria-hidden="true">
        {lines.map((line, row) => (
          <span className="reveal-line" key={row}>
            {line.flatMap(part => part.text.split(' ').map(text => ({ ...part, text }))).map((word, number) => (
              <React.Fragment key={number}>
                {number > 0 && ' '}
                <span className={`reveal-word ${word.style || ''}`}>
                  {(split === 'letter' && (!word.style || word.splitLetters) ? Array.from(word.text) : [word.text]).map((unit, position) => (
                    <RollUnit key={position}>{unit}</RollUnit>
                  ))}
                </span>
              </React.Fragment>
            ))}
          </span>
        ))}
      </span>
    </Tag>
  );
}


// Keep section travel proportional to both the layout and the visible screen.
export const scrollTravel = () => Math.min(window.innerWidth <= 760 ? 21 : 120, window.innerWidth * 0.075, window.innerHeight * 0.14);

export function usePageParallax() {
  useLayoutEffect(() => {
    const { gsap, ScrollTrigger } = window;
    if (!gsap || !ScrollTrigger) return;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      // Measure a stationary parent and move its children. The inner text
      // masks, media reveals, and hover controls keep their own transforms.
      function drift(section, layers, start = 'top bottom', end = 'bottom top') {
        const trigger = document.querySelector(section);
        if (!trigger) return;
        const timeline = gsap.timeline({
          defaults: { ease: 'none', duration: 1 },
          scrollTrigger: { trigger, start, end, scrub: 1, invalidateOnRefresh: true },
        });
        for (const [selector, from, to] of layers) {
          const targets = trigger.querySelectorAll(selector);
          if (!targets.length) continue;
          timeline.fromTo(targets,
            { y: () => scrollTravel() * from },
            { y: () => scrollTravel() * to }, 0);
        }
      }

      drift('.home-hero', [
        ['.home-headline .reveal-line', 0, 1.35],
      ], 'top top');
      drift('.intro', [
        ['.eye', -0.9, 0.9],
        ['.intro-copy', -0.58, 0.58],
      ]);
      drift('.work', [
        ['.project-card', -0.6, 0.6],
        ['.project-title', -0.09, 0.09],
      ], 'top bottom', 'top -100%');
      drift('.software-strip', [['li', -0.45, 0.45]]);

      drift('.about-photo-hero', [
        ['.hero-image, .hero-scrim, .hero-headline', 0, 0.72],
      ], 'top top');
      drift('.about-images', [
        ['.about-portrait', -0.44, 0.44],
        ['.about-interior', -0.68, 0.68],
      ]);

      drift('.playground-title', [['.reveal-line', 0, 0.45]], 'clamp(top top)');
      drift('.playground-main', [['.playground-gallery', 0, 1.35]], 'clamp(top top)');
      drift('.plate-title', [['.reveal-line', 0, 0.5]], 'clamp(top top)');
      drift('.plate-cover', [['figure', -0.56, 0.56]], 'clamp(top bottom)');
      drift('.plate-premise', [['p', -0.74, 0.74]]);
      drift('.plate-pair', [
        ['figure:first-child', -0.55, 0.55],
        ['figure:last-child', -0.82, 0.82],
      ]);
      drift('.plate-next', [['a', -0.56, 0.56]]);

      // Short pages can fit entirely in the viewport. Leave form controls
      // stationary and let only their heading move when scrolling is possible.
      drift('.contact-main', [['.contact-title', 0, 0.28]], 'top top');
      drift('.not-found-content', [['.not-found-code', 0, 0.25]], 'top top');
      drift('.footer', [
        ['.footer-prompt, .footer-cta', -0.85, 0],
        ['.footer-meta', -0.35, 0],
      ], 'top bottom', 'clamp(bottom top)');
    });
    return () => media.revert();
  }, []);
}
