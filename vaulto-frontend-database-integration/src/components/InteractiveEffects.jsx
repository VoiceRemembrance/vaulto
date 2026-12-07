import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLenis } from 'lenis/react';

gsap.registerPlugin(ScrollTrigger);

export function ScrollRevealEffects() {
  const lenis = useLenis();

  useLayoutEffect(() => {
    if (!lenis) return undefined;
    const tick = time => lenis.raf(time * 1000);
    const updateScrollTriggers = () => ScrollTrigger.update();
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.add(tick);
    lenis.on('scroll', updateScrollTriggers);

    let stage = null;
    let stageMedia = null;
    let stageContent = null;
    let backgroundMedia = null;
    let refreshTimer = 0;
    let rebuildTimer = 0;
    const pendingReveals = new Map();
    const clearPending = () => {
      pendingReveals.forEach((entry, element) => {
        entry.targets.forEach(target => target.removeAttribute('data-scroll-reveal'));
        element.removeAttribute('data-scroll-reveal');
      });
      pendingReveals.clear();
    };
    const addReveal = (targets, trigger, stagger = 0) => {
      const elements = gsap.utils.toArray(targets).filter(element => !element.dataset.scrollReveal);
      if (!elements.length) return;
      elements.forEach(element => { element.dataset.scrollReveal = 'pending'; });
      const animation = gsap.fromTo(elements,
        { autoAlpha: 0, y: 18, scale: 0.99 },
        {
          autoAlpha: 1, y: 0, scale: 1, duration: 0.56, stagger, ease: 'power3.out',
          clearProps: 'opacity,visibility,transform',
          onComplete: () => elements.forEach(element => {
            element.removeAttribute('data-scroll-reveal');
            pendingReveals.delete(element);
          }),
          scrollTrigger: { trigger, start: 'top 88%', once: true },
        },
      );
      const entry = { animation, targets: elements };
      elements.forEach(element => pendingReveals.set(element, entry));
    };
    const buildStage = () => {
      const nextStage = document.querySelector('.page-stage');
      const nextContent = nextStage?.firstElementChild || null;
      if (nextStage === stage && nextContent === stageContent) return;
      stageMedia?.revert();
      clearPending();
      stage = nextStage;
      stageContent = nextContent;
      stageMedia = null;
      if (!stage) return;
      stageMedia = gsap.matchMedia(stage);
      stageMedia.add('(prefers-reduced-motion: no-preference)', () => {
        stage.classList.add('has-scroll-motion');
        stage.querySelectorAll('.auth-inner, .preview').forEach(element => addReveal(element, element));
        return clearPending;
      });
      stageMedia.add('(prefers-reduced-motion: no-preference)', () => {
        const overview = stage.querySelector('.content:not(.analytics-page)');
        const analytics = stage.querySelector('.analytics-page');
        const timelines = [];
        const scrub = (trigger, end, build) => {
          if (!trigger) return;
          const timeline = gsap.timeline({ scrollTrigger: { trigger, start: 'top 85%', end: `+=${end}`, scrub: 1, invalidateOnRefresh: true } });
          build(timeline);
          timelines.push(timeline);
        };

        if (overview) {
          const heading = overview.querySelector('.welcome h1');
          const income = overview.querySelector('.income-card');
          const title = overview.querySelector('.section-title h2');
          const buckets = [...overview.querySelectorAll('.bucket-grid .bucket')].slice(0, 4);
          const analyticsSection = overview.querySelector('.dashboard-analytics-section');
          const activity = overview.querySelector('.activity-panel');

          scrub(overview, 850, timeline => {
            if (heading) timeline.fromTo(heading, { y: 18, scale: .975 }, { y: -14, scale: 1.02, ease: 'none' }, 0);
            if (income) timeline.fromTo(income, { y: 20, scale: .975 }, { y: -12, scale: 1.015, ease: 'none' }, .1);
            buckets.forEach((card, index) => timeline.fromTo(card,
              { y: 26 + (index > 0 ? 8 : 0), scale: .96, rotation: index % 2 ? 1 : -1 },
              { y: index === 0 ? 0 : -6, scale: index === 0 ? 1 : 1.015, rotation: 0, ease: 'none' }, .22 + index * .075));
            if (title) timeline.fromTo(title, { y: 14, scale: .985 }, { y: -10, scale: 1.015, ease: 'none' }, .36);
            const rings = buckets.flatMap(card => [...card.querySelectorAll('.ring-val')]);
            rings.forEach(ring => {
              const circumference = Number(ring.style.strokeDasharray) || 220;
              const targetOffset = Number(ring.style.strokeDashoffset) || 0;
              timeline.fromTo(ring, { strokeDashoffset: circumference }, { strokeDashoffset: targetOffset, ease: 'none' }, .18);
            });
            const bars = buckets.flatMap(card => [...card.querySelectorAll('.track i')]);
            bars.forEach(bar => {
              const target = bar.getBoundingClientRect().width;
              const parent = bar.parentElement.getBoundingClientRect().width || 1;
              timeline.fromTo(bar, { scaleX: 0 }, { scaleX: target / parent, transformOrigin: 'left center', ease: 'none' }, .22);
            });
          });

          if (analyticsSection) {
            const analyticsHead = analyticsSection.querySelector('.dashboard-analytics-head');
            const mainChartCard = analyticsSection.querySelector('.dashboard-main-chart');
            const sideCards = [...analyticsSection.querySelectorAll('.dashboard-side-card')];
            const pieBox = analyticsSection.querySelector('.pie-box');
            const pieItems = [...analyticsSection.querySelectorAll('.pie-legend li')];

            scrub(analyticsSection, 580, timeline => {
              if (analyticsHead) timeline.fromTo(analyticsHead, { y: 20, autoAlpha: .75 }, { y: 0, autoAlpha: 1, ease: 'none' }, 0);
              if (mainChartCard) timeline.fromTo(mainChartCard, { y: 32, scale: .975 }, { y: 0, scale: 1, ease: 'none' }, .06);
              sideCards.forEach((card, index) => timeline.fromTo(card,
                { y: 28, x: 14, scale: .975 },
                { y: 0, x: 0, scale: 1, ease: 'none' }, .12 + index * .1));
              if (pieBox) timeline.fromTo(pieBox, { scale: .88, rotation: -10 }, { scale: 1, rotation: 0, ease: 'none' }, .2);
              pieItems.forEach((item, index) => timeline.fromTo(item, { x: 12, autoAlpha: .55 }, { x: 0, autoAlpha: 1, ease: 'none' }, .24 + index * .05));
            });
          }

          if (activity) {
            scrub(activity, 520, timeline => {
              timeline.fromTo(activity, { y: 24, scale: .985 }, { y: 0, scale: 1, ease: 'none' }, 0);
            });
          }

          const dynamicEntries = [];
          const bindDynamicNodes = () => {
            for (let i = dynamicEntries.length - 1; i >= 0; i--) {
              if (!dynamicEntries[i].node.isConnected) {
                dynamicEntries[i].timeline.kill();
                dynamicEntries.splice(i, 1);
              }
            }
            if (analyticsSection) {
              const curves = [...analyticsSection.querySelectorAll('.recharts-area-curve, .recharts-line-curve')];
              curves.forEach((curve, index) => {
                if (curve.dataset.vaultoCurveBound === '1') return;
                const length = curve.getTotalLength?.() || 0;
                const card = curve.closest('.chart-card');
                if (length <= 0 || !card) return;
                curve.dataset.vaultoCurveBound = '1';
                const curveTimeline = gsap.timeline({
                  scrollTrigger: { trigger: card, start: 'top 92%', end: 'top 48%', scrub: 0.8, invalidateOnRefresh: true },
                });
                curveTimeline.fromTo(
                  curve,
                  { strokeDasharray: length, strokeDashoffset: length },
                  { strokeDashoffset: 0, ease: 'none' },
                  Math.min(0.25, index * 0.04),
                );
                timelines.push(curveTimeline);
                dynamicEntries.push({ node: curve, timeline: curveTimeline });
              });
            }
            if (activity) {
              const rows = [...activity.querySelectorAll('.activity-row')].slice(0, 8);
              rows.forEach((row, index) => {
                if (row.dataset.vaultoRowBound === '1') return;
                row.dataset.vaultoRowBound = '1';
                const rowTimeline = gsap.timeline({
                  scrollTrigger: { trigger: row, start: 'top 95%', end: 'top 62%', scrub: 0.75, invalidateOnRefresh: true },
                });
                rowTimeline.fromTo(row, { x: index % 2 ? 16 : -16, y: 12 }, { x: 0, y: 0, ease: 'none' }, 0);
                timelines.push(rowTimeline);
                dynamicEntries.push({ node: row, timeline: rowTimeline });
              });
            }
          };

          bindDynamicNodes();
          overview._bindDynamicNodes = bindDynamicNodes;
        }
        if (analytics) {
          const cards = [...analytics.querySelectorAll('.chart-card')];
          cards.forEach((card, index) => scrub(card, 900, timeline => {
            timeline.fromTo(card, { y: 32, scale: .97 }, { y: -8, scale: 1.015, ease: 'none' }, 0);
            const paths = [...card.querySelectorAll('.recharts-line-curve, .recharts-area-curve')];
            paths.forEach(path => {
              const length = path.getTotalLength?.() || 1;
              gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
              timeline.to(path, { strokeDashoffset: 0, ease: 'none' }, .2 + index * .08);
            });
            const legend = card.querySelector('.recharts-legend-wrapper');
            if (legend) timeline.fromTo(legend, { x: 20, autoAlpha: .7 }, { x: 0, autoAlpha: 1, ease: 'none' }, .68);
          }));
        }
        return () => {
          timelines.forEach(timeline => timeline.kill());
          if (overview) delete overview._bindDynamicNodes;
          stage.querySelectorAll('[data-vaulto-curve-bound], [data-vaulto-row-bound]').forEach(el => {
            el.removeAttribute('data-vaulto-curve-bound');
            el.removeAttribute('data-vaulto-row-bound');
          });
          stage.classList.remove('has-scroll-motion');
        };
      });
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 60);
    };

    const buildBackgroundParallax = () => {
      backgroundMedia?.revert();
      backgroundMedia = gsap.matchMedia();
      backgroundMedia.add('(prefers-reduced-motion: no-preference)', () => {
        const trailFlow = gsap.timeline({
          scrollTrigger: {
            trigger: document.documentElement,
            start: 0,
            end: 'max',
            scrub: 0.65,
            invalidateOnRefresh: true,
          },
        });
        trailFlow.to('.trail-flow-1', { strokeDashoffset: -760, ease: 'none' }, 0)
          .to('.trail-flow-2', { strokeDashoffset: 680, ease: 'none' }, 0)
          .to('.trail-flow-3', { strokeDashoffset: -540, ease: 'none' }, 0)
          .to('.trail-flow-4', { strokeDashoffset: -620, ease: 'none' }, 0)
          .to('.trail-flow-5', { strokeDashoffset: 560, ease: 'none' }, 0)
          .to('.background-vignette', { y: -70, scale: 1.05, ease: 'none' }, 0);
      });
      backgroundMedia.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
        const parallax = gsap.timeline({
          scrollTrigger: {
            trigger: document.documentElement,
            start: 0,
            end: 'max',
            scrub: 0.75,
            invalidateOnRefresh: true,
          },
        });
        parallax.to('.trail-layer-far', { y: -48, x: 24, ease: 'none' }, 0)
          .to('.trail-layer-mid', { y: -96, x: -34, rotation: -1.4, transformOrigin: 'center center', ease: 'none' }, 0)
          .to('.trail-layer-near', { y: -145, x: 42, rotation: 1.6, transformOrigin: 'center center', ease: 'none' }, 0)
          .to('.nexora-orbits', { y: 72, x: 32, rotation: 2.2, ease: 'none' }, 0)
          .to('.star-far', { y: -36, ease: 'none' }, 0)
          .to('.star-mid', { y: -78, rotation: 18, ease: 'none' }, 0)
          .to('.star-near', { y: -124, rotation: -24, ease: 'none' }, 0)
          .to('.background-noise', { y: -28, ease: 'none' }, 0)
          .to('.background-grid', { y: -48, ease: 'none' }, 0);
      });
    };

    buildStage();
    buildBackgroundParallax();
    const containsStage = node => node instanceof Element && (node.matches('.page-stage') || Boolean(node.querySelector('.page-stage')));
    const mutations = new MutationObserver(records => {
      const pageChanged = records.some(record => [...record.addedNodes, ...record.removedNodes].some(containsStage));
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        const overviewEl = document.querySelector('.page-stage .content:not(.analytics-page)');
        overviewEl?._bindDynamicNodes?.();
        ScrollTrigger.refresh();
      }, 80);
      if (pageChanged) {
        window.clearTimeout(rebuildTimer);
        rebuildTimer = window.setTimeout(buildStage, 40);
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    const revealFocusedContent = event => {
      const element = event.target instanceof Element ? event.target.closest('[data-scroll-reveal="pending"]') : null;
      const entry = element && pendingReveals.get(element);
      if (!entry) return;
      entry.animation.scrollTrigger?.kill();
      entry.animation.kill();
      gsap.set(entry.targets, { clearProps: 'opacity,visibility,transform' });
      entry.targets.forEach(target => {
        target.removeAttribute('data-scroll-reveal');
        pendingReveals.delete(target);
      });
    };
    document.addEventListener('focusin', revealFocusedContent);

    return () => {
      mutations.disconnect();
      window.clearTimeout(refreshTimer);
      window.clearTimeout(rebuildTimer);
      document.removeEventListener('focusin', revealFocusedContent);
      stageMedia?.revert();
      backgroundMedia?.revert();
      clearPending();
      lenis.off('scroll', updateScrollTriggers);
      gsap.ticker.remove(tick);
    };
  }, [lenis]);

  return null;
}

/**
 * Tracks pointer coordinates over any element with `.spotlight-card`
 * to drive the soft dusty-mauve radial hover spotlight without per-card listeners.
 */
export function useCardSpotlight() {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) return undefined;

    let activeCard = null;
    let rafId = 0;
    let lastEvent = null;

    const update = () => {
      rafId = 0;
      if (!lastEvent) return;
      const target = lastEvent.target instanceof Element
        ? lastEvent.target.closest('.spotlight-card')
        : null;

      if (activeCard && activeCard !== target) {
        activeCard.removeAttribute('data-hovered');
      }
      activeCard = target;

      if (target) {
        const rect = target.getBoundingClientRect();
        const x = lastEvent.clientX - rect.left;
        const y = lastEvent.clientY - rect.top;
        target.style.setProperty('--mx', `${x.toFixed(1)}px`);
        target.style.setProperty('--my', `${y.toFixed(1)}px`);
        target.setAttribute('data-hovered', 'true');
      }
    };

    const handleMove = event => {
      lastEvent = event;
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    const handleLeave = () => {
      if (activeCard) {
        activeCard.removeAttribute('data-hovered');
        activeCard = null;
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('pointerleave', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerleave', handleLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (activeCard) activeCard.removeAttribute('data-hovered');
    };
  }, []);
}

/**
 * Smoothly animates numeric values when a view opens or totals change.
 */
export function AnimatedValue({ value, format, duration = 520 }) {
  const target = Number(value) || 0;
  const elementRef = useRef(null);
  const currentValueRef = useRef({ value: 0 });
  const latestTargetRef = useRef(target);
  const lastTargetRef = useRef(target);
  const hasEnteredRef = useRef(false);
  const tweenRef = useRef(null);
  const triggerRef = useRef(null);
  const [display, setDisplay] = useState(0);
  latestTargetRef.current = target;

  const animateTo = useCallback(nextValue => {
    tweenRef.current?.kill();
    tweenRef.current = gsap.to(currentValueRef.current, {
      value: nextValue,
      duration: duration / 1000,
      ease: 'power3.out',
      onUpdate: () => setDisplay(currentValueRef.current.value),
      onComplete: () => {
        currentValueRef.current.value = nextValue;
        setDisplay(nextValue);
      },
    });
  }, [duration]);

  useLayoutEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => {
      triggerRef.current?.kill();
      triggerRef.current = null;
      tweenRef.current?.kill();
      if (reducedMotion.matches) {
        hasEnteredRef.current = true;
        currentValueRef.current.value = latestTargetRef.current;
        setDisplay(latestTargetRef.current);
      } else if (!hasEnteredRef.current && elementRef.current) {
        triggerRef.current = ScrollTrigger.create({
          trigger: elementRef.current,
          start: 'top 92%',
          once: true,
          onEnter: () => {
            hasEnteredRef.current = true;
            animateTo(latestTargetRef.current);
          },
        });
      }
    };
    syncMotion();
    reducedMotion.addEventListener?.('change', syncMotion);
    return () => {
      reducedMotion.removeEventListener?.('change', syncMotion);
      triggerRef.current?.kill();
      tweenRef.current?.kill();
    };
  }, [animateTo]);

  useEffect(() => {
    if (lastTargetRef.current === target) return;
    lastTargetRef.current = target;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      currentValueRef.current.value = target;
      setDisplay(target);
    } else if (hasEnteredRef.current) {
      animateTo(target);
    }
  }, [target, animateTo]);

  const label = format ? format(target) : Math.round(target);
  return <span ref={elementRef} className="animated-value" aria-label={label} aria-live="off">{format ? format(Math.round(display)) : Math.round(display)}</span>;
}

/**
 * Floating Helios-style glass toast for instant visual confirmation.
 */
export function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null;
  return (
    <div className="helios-toast" role="status" aria-live="polite">
      <span className="helios-toast-icon">
        {toast.tone === 'sparkle' ? <Sparkles size={16} /> : <CheckCircle2 size={16} />}
      </span>
      <div className="helios-toast-copy">
        <b>{toast.title}</b>
        {toast.subtitle && <small>{toast.subtitle}</small>}
      </div>
      <button type="button" className="helios-toast-close" onClick={onDismiss} aria-label="Dismiss notification">
        <X size={14} />
      </button>
    </div>
  );
}
