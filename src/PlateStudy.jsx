import React, { useEffect, useRef } from 'react';
import { Reveal, useReveal, pace } from './motion.jsx';
import './plate.css';

const base = import.meta.env.BASE_URL;
const files = base + 'assets/plate/';

function StudyImage({ file, alt, caption }) {
  const [ref, visible] = useReveal(false, 92);
  return (
    <figure>
      <div ref={ref} className={`study-image project-media ${visible ? 'is-visible' : ''}`}>
        <img className="project-cover" src={files + file} alt={alt} loading="lazy" />
      </div>
      {caption && <Reveal as="figcaption" className="plate-label" lines={[[{ text: caption }]]} />}
    </figure>
  );
}

function Premise() {
  const copy = useRef(null);
  useEffect(() => {
    const { gsap, SplitText } = window;
    if (!gsap || !SplitText) return;
    let mounted = true;
    const media = gsap.matchMedia();
    document.fonts.ready.then(() => {
      if (!mounted) return;
      media.add('(prefers-reduced-motion: no-preference)', () => {
        let completed = false;
        const split = SplitText.create(copy.current, {
          type: 'words,lines', mask: 'lines', linesClass: 'premise-line', autoSplit: true,
          onSplit(instance) {
            if (completed) return;
            return gsap.from(instance.lines, {
              yPercent: 120, stagger: 0.1 * pace, duration: 0.5 * pace,
              scrollTrigger: {
                trigger: copy.current, start: 'clamp(top center)', end: 'clamp(bottom center)',
                scrub: true, once: true, onLeave: () => { completed = true; },
              },
            });
          },
        });
        return () => split.revert();
      });
    });
    return () => { mounted = false; media.revert(); };
  }, []);
  return <section className="plate-premise">
    <p ref={copy}>A FOOD ORDERING APP THAT SHOWS WHAT’S IN YOUR MEAL <em>before</em> IT REACHES THE BAG.</p>
  </section>;
}

function NextProject({next}) {
  const section = useRef(null);
  const portrait = useRef(null);
  useEffect(() => {
    if (!window.gsap) return;
    const media = window.gsap.matchMedia();
    media.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      const area = section.current;
      const image = portrait.current;
      const title = area.querySelector('a');
      const options = { duration: 0.45 * pace, ease: 'power3.out' };
      const xTo = window.gsap.quickTo(image, 'x', options);
      const yTo = window.gsap.quickTo(image, 'y', options);
      let pointer;
      let shown = false;
      function update() {
        if (!pointer) return;
        const bounds = area.getBoundingClientRect();
        const x = pointer.clientX - bounds.left;
        const y = pointer.clientY - bounds.top;
        if (y < 0 || y > bounds.height || x < 0 || x > bounds.width) return reset();
        const clamp = window.gsap.utils.clamp;
        const gap = Math.max(14, area.clientWidth * 0.012);
        const imageWidth = image.offsetWidth;
        const imageHeight = image.offsetHeight;
        let targetX = x < area.clientWidth / 2 ? x - imageWidth - gap : x + gap;
        let targetY = clamp(0, area.clientHeight - imageHeight, y - imageHeight / 2);
        targetX = clamp(0, area.clientWidth - imageWidth, targetX);

        const heading = title.getBoundingClientRect();
        const headingLeft = heading.left - bounds.left;
        const headingRight = heading.right - bounds.left;
        const headingTop = heading.top - bounds.top;
        const headingBottom = heading.bottom - bounds.top;
        if (targetX < headingRight + gap && targetX + imageWidth > headingLeft - gap &&
            targetY < headingBottom + gap && targetY + imageHeight > headingTop - gap) {
          targetY = headingBottom + gap + imageHeight <= area.clientHeight
            ? headingBottom + gap
            : Math.max(0, headingTop - imageHeight - gap);
        }

        if (!shown) {
          window.gsap.set(image, { x: targetX - image.offsetLeft, y: targetY - image.offsetTop });
          shown = true;
          image.classList.add('is-hovered');
          return;
        }
        xTo(targetX - image.offsetLeft);
        yTo(targetY - image.offsetTop);
      }
      function move(event) {
        if (event.pointerType === 'touch') return;
        pointer = event;
        update();
      }
      function reset() { pointer = null; shown = false; image.classList.remove('is-hovered'); }
      area.addEventListener('pointermove', move);
      area.addEventListener('pointerleave', reset);
      window.addEventListener('portfolio-scroll', update);
      window.addEventListener('resize', update);
      return () => {
        reset();
        area.removeEventListener('pointermove', move);
        area.removeEventListener('pointerleave', reset);
        window.removeEventListener('portfolio-scroll', update);
        window.removeEventListener('resize', update);
      };
    });
    return () => media.revert();
  }, []);
  return <section className="plate-next" ref={section} aria-label="Next project">
    <a href={next.link}>
      <Reveal className="plate-label" lines={[[{ text: 'Next project' }]]} />
      <Reveal as="h2" split="letter" lines={[[{ text: next.title.toUpperCase() }]]} />
    </a>
    <div ref={portrait} className="next-portrait"><img src={base + 'assets/about-portrait.png'} alt="" /></div>
  </section>;
}

export function PlateStudy({title,next}) {
  return <main className="plate-study">
    <Reveal as="h1" className="plate-title" split="letter" immediate lines={[[{ text: title.toUpperCase() }]]} />
    <section className="plate-cover" aria-label="Plate app overview">
      <StudyImage file="cover.jpg" alt="Two screens from Plate’s food ordering app" />
    </section>
    <Premise />
    <div className="plate-pair">
      <StudyImage file="ingredients.jpg" alt="Bowl of chickpeas, greens and sliced vegetables" caption="Ingredients first" />
      <StudyImage file="total.jpg" alt="Prepared meal with avocado, chickpeas and tomatoes" caption="Total always visible" />
    </div>
    {next&&<NextProject next={next}/>}
  </main>;
}
