'use client';
import {useEffect, useRef} from 'react';
import {useLang} from './lang';
import {liftInTurn} from './lift';
import {scenes, topOf} from './one-scroll';
import {piecePath} from './puzzle';
import './empower-chat.css';

// Services page, "Who do we empower, you ask?": the question is a dark bubble and the
// three answers come in under it, each one a puzzle piece locking into the one above.
// The one under the mouse lifts out, and every few seconds one does it by itself (lift.ts).
// Without JS or with reduced motion everything is simply there.
export function EmpowerChat({title, items}: {title: string; items: string[][]}) {
  const root = useRef<HTMLDivElement>(null), {ar} = useLang();

  // The outlines follow the real size of each bubble, so they are drawn after layout.
  useEffect(() => {
    const talk = root.current;
    if (!talk) return;
    const bubbles = Array.from(talk.querySelectorAll<HTMLElement>('.ec-b'));
    const draw = () => {
      const box = bubbles.map(b => ({x: b.offsetLeft, w: b.offsetWidth, h: b.offsetHeight}));
      const tab = innerWidth <= 760 ? 20 : 30;
      // where each joint sits: inside the stretch the two bubbles share
      const joint = box.slice(1).map((b, i) => {
        const from = Math.max(box[i].x, b.x), to = Math.min(box[i].x + box[i].w, b.x + b.w);
        return from + (to - from) * (i ? ar ? .18 : .82 : .5);
      });
      bubbles.forEach((b, i) => {
        const {x, w, h} = box[i], svg = b.querySelector('svg')!;
        svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        svg.firstElementChild!.setAttribute('d', piecePath(w, h, {t: i ? -1 : 0, b: i < box.length - 1 ? 1 : 0}, tab,
          {t: i ? joint[i - 1] - x : undefined, b: i < joint.length ? joint[i] - x : undefined}));
      });
    };
    draw();
    const size = new ResizeObserver(draw);
    bubbles.forEach(b => size.observe(b));

    let seen: IntersectionObserver | undefined;
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      talk.classList.add('is-animated');
      seen = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('is-in'); seen!.unobserve(e.target); }
      }), {rootMargin: innerWidth <= 760 ? '0px 0px 40px 0px' : '0px 0px -22% 0px'});
      bubbles.forEach(b => seen!.observe(b));
    }
    const lift = liftInTurn(talk, bubbles, b => b.classList.contains('is-in'));
    // a screenful at a time, from the question to the end of the last answer; a short rest is seen on the way to the footer
    const sec = talk.parentElement!, noScenes = scenes(sec, () => {
      if (!talk.classList.contains('is-animated')) return [];
      const top = topOf(sec), end = Math.max(top, top + sec.offsetHeight - innerHeight), out = [{y: top, t: 1}];
      for (let y = top; end - y > innerHeight * .2;) out.push({y: y = Math.min(end, y + innerHeight * .8), t: .8});
      return out;
    });
    return () => { noScenes(); lift.stop(); size.disconnect(); seen?.disconnect(); talk.classList.remove('is-animated'); };
  }, [ar]);

  return (
    <section className="ec" aria-labelledby="ec-title">
      <div ref={root} className="ec-talk">
        <div className="ec-b ec-ask"><div className="ec-lift"><Shape /><h2 id="ec-title">{title}</h2></div></div>
        {items.map(([name, body]) => <div key={name} className="ec-b ec-ans"><div className="ec-lift"><Shape /><h3>{name}</h3><p>{body}</p></div></div>)}
      </div>
    </section>
  );
}
const Shape = () => <svg aria-hidden="true" focusable="false"><path /></svg>;
