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
      if (nextStage === stage) return;
      stageMedia?.revert();
      clearPending();
      stage = nextStage;
      stageMedia = null;
      if (!stage) return;
      stageMedia = gsap.matchMedia(stage);
      const addScrub = (targets, trigger, from, to, scrub = 0.65, stagger = 0) => {
        const elements = gsap.utils.toArray(targets);
        if (!elements.length) return;
        gsap.fromTo(elements, from, {
          ...to,
          ease: 'none',
          stagger,
          scrollTrigger: { trigger, start: 'top bottom', end: 'bottom top', scrub, invalidateOnRefresh: true },
        });
      };
      stageMedia.add('(prefers-reduced-motion: no-preference)', () => {
        stage.querySelectorAll('.welcome h1').forEach(heading => addReveal(heading, heading));
        stage.querySelectorAll('.income-card, .section-title, .activity-panel, .preview, .auth-inner').forEach(element => addReveal(element, element));
        stage.querySelectorAll('.bucket-grid').forEach(group => addReveal(group.children, group, 0.09));
        stage.querySelectorAll('.analytics-page > .chart-card').forEach(card => addReveal(card, card, 0));
        return clearPending;
      });
      stageMedia.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
        stage.querySelectorAll('.welcome h1, .section-title > div, .chart-head > div').forEach(heading => {
          addScrub(heading, heading,
            { '--scroll-shift-y': '14px', '--scroll-scale': 0.99 },
            { '--scroll-shift-y': '-14px', '--scroll-scale': 1.01 });
        });
        stage.querySelectorAll('.income-card, .activity-panel, .analytics-page > .chart-card').forEach(card => {
          addScrub(card, card,
            { '--scroll-shift-y': '18px', '--scroll-scale': 0.985 },
            { '--scroll-shift-y': '-18px', '--scroll-scale': 1.012 });
        });
        stage.querySelectorAll('.bucket-grid').forEach(group => {
          addScrub(group.children, group,
            { '--scroll-shift-y': '18px', '--scroll-scale': 0.985 },
            { '--scroll-shift-y': '-18px', '--scroll-scale': 1.012 }, 0.7, 0.08);
        });
      });
      stageMedia.add('(max-width: 760px) and (prefers-reduced-motion: no-preference)', () => {
        stage.querySelectorAll('.welcome h1, .section-title > div, .chart-head > div').forEach(heading => {
          addScrub(heading, heading,
            { '--scroll-shift-y': '6px', '--scroll-scale': 0.995 },
            { '--scroll-shift-y': '-6px', '--scroll-scale': 1.005 });
        });
        stage.querySelectorAll('.income-card, .activity-panel, .analytics-page > .chart-card, .bucket-grid .bucket').forEach(card => {
          addScrub(card, card,
            { '--scroll-shift-y': '8px', '--scroll-scale': 0.995 },
            { '--scroll-shift-y': '-8px', '--scroll-scale': 1.005 });
        });
      });
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 60);
    };

    const buildBackgroundParallax = () => {
      backgroundMedia?.revert();
      backgroundMedia = gsap.matchMedia();
      backgroundMedia.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
        const parallax = gsap.timeline({
          scrollTrigger: {
            trigger: document.documentElement,
            start: 0,
            end: 'max',
            scrub: 0.8,
            invalidateOnRefresh: true,
          },
        });
        parallax.to('.background-vignette', { y: -70, x: 32, ease: 'none' }, 0)
          .to('.background-grid', { y: 36, x: -14, ease: 'none' }, 0)
          .to('.nexora-orbits', { y: 58, x: 22, ease: 'none' }, 0)
          .to('.background-noise', { y: -24, ease: 'none' }, 0)
          .to('.ember-particles', { y: -48, x: -18, ease: 'none' }, 0)
          .to('.floating-dollars', { y: 76, x: 24, ease: 'none' }, 0);
      });
      backgroundMedia.add('(max-width: 760px) and (prefers-reduced-motion: no-preference)', () => {
        const parallax = gsap.timeline({
          scrollTrigger: {
            trigger: document.documentElement,
            start: 0,
            end: 'max',
            scrub: 0.8,
            invalidateOnRefresh: true,
          },
        });
        parallax.to('.background-vignette', { y: -30, x: 12, ease: 'none' }, 0)
          .to('.background-grid', { y: 16, x: -6, ease: 'none' }, 0)
          .to('.nexora-orbits', { y: 24, x: 8, ease: 'none' }, 0)
          .to('.ember-particles', { y: -20, x: -6, ease: 'none' }, 0)
          .to('.floating-dollars', { y: 32, x: 8, ease: 'none' }, 0);
      });
    };

    buildStage();
    buildBackgroundParallax();
    const containsStage = node => node instanceof Element && (node.matches('.page-stage') || Boolean(node.querySelector('.page-stage')));
    const mutations = new MutationObserver(records => {
      const pageChanged = records.some(record => [...record.addedNodes, ...record.removedNodes].some(containsStage));
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 80);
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
