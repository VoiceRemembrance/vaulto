import { useEffect, useRef } from 'react';
import { useLenis } from 'lenis/react';

// Subtle 4-point star sparkles placed around dashboard margins with depth parallax layers.
const starSparkles = [
  { x: '4.5%', y: '17%', size: 13, opacity: 0.48, delay: -1.2, dur: 5.4, layer: 'mid' },
  { x: '92.5%', y: '14%', size: 15, opacity: 0.56, delay: -2.8, dur: 6.2, layer: 'near' },
  { x: '7.5%', y: '49%', size: 10, opacity: 0.36, delay: -0.6, dur: 4.8, layer: 'far' },
  { x: '95%', y: '44%', size: 12, opacity: 0.44, delay: -3.5, dur: 5.8, layer: 'mid' },
  { x: '5.5%', y: '81%', size: 14, opacity: 0.46, delay: -2.1, dur: 6.6, layer: 'near' },
  { x: '89%', y: '74%', size: 11, opacity: 0.38, delay: -4.2, dur: 5.2, layer: 'far' },
  { x: '26%', y: '10%', size: 9, opacity: 0.32, delay: -1.9, dur: 6.8, layer: 'far' },
  { x: '74%', y: '88%', size: 12, opacity: 0.42, delay: -3.1, dur: 5.6, layer: 'mid' },
  { x: '94%', y: '91%', size: 16, opacity: 0.62, delay: -0.9, dur: 4.9, layer: 'near' },
  { x: '49%', y: '92%', size: 10, opacity: 0.34, delay: -2.4, dur: 6.1, layer: 'far' },
];

// Fine crimson ember sparks drifting gently across the dark canvas.
const embers = [
  { x: '12%', y: '32%', size: 3, delay: -1, duration: 7 },
  { x: '27%', y: '16%', size: 2, delay: -3, duration: 9 },
  { x: '79%', y: '28%', size: 3, delay: -2, duration: 8 },
  { x: '88%', y: '66%', size: 2.5, delay: -5, duration: 6.5 },
  { x: '68%', y: '74%', size: 2, delay: -4, duration: 8.5 },
  { x: '22%', y: '64%', size: 2.5, delay: -6, duration: 7.5 },
  { x: '53%', y: '24%', size: 2, delay: -2.5, duration: 9.5 },
  { x: '93%', y: '38%', size: 3, delay: -4.5, duration: 7 },
];

function FlowingRedTrails() {
  return (
    <svg
      className="flowing-trails"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="trail-crimson-main" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EF3B3A" stopOpacity="0" />
          <stop offset="22%" stopColor="#EF3B3A" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#FF6B6B" stopOpacity="0.92" />
          <stop offset="82%" stopColor="#C81E24" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#EF3B3A" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="trail-crimson-soft" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#EF3B3A" stopOpacity="0" />
          <stop offset="25%" stopColor="#DC2626" stopOpacity="0.48" />
          <stop offset="55%" stopColor="#FF7A7A" stopOpacity="0.72" />
          <stop offset="85%" stopColor="#991B1B" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#EF3B3A" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="trail-ribbon-aura" x1="0%" y1="15%" x2="100%" y2="85%">
          <stop offset="0%" stopColor="#B91C1C" stopOpacity="0" />
          <stop offset="35%" stopColor="#EF3B3A" stopOpacity="0.18" />
          <stop offset="68%" stopColor="#DC2626" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#7F1D1D" stopOpacity="0" />
        </linearGradient>
        <filter id="trail-ribbon-blur" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
      </defs>

      {/* Far layer: wide soft crimson ambient energy ribbons */}
      <g className="trail-layer trail-layer-far">
        <path
          className="trail-ribbon"
          d="M -140 160 C 260 30, 520 420, 890 330 C 1190 255, 1360 520, 1590 740"
          fill="none"
          stroke="url(#trail-ribbon-aura)"
          strokeWidth="26"
          strokeLinecap="round"
          filter="url(#trail-ribbon-blur)"
        />
        <path
          className="trail-ribbon"
          d="M 1570 110 C 1210 240, 1010 530, 620 625 C 310 700, 110 810, -140 930"
          fill="none"
          stroke="url(#trail-ribbon-aura)"
          strokeWidth="22"
          strokeLinecap="round"
          filter="url(#trail-ribbon-blur)"
        />
      </g>

      {/* Mid layer: luminous flowing red light trails driven by scroll progress */}
      <g className="trail-layer trail-layer-mid">
        <path
          className="trail-halo"
          d="M -110 210 C 225 90, 485 390, 845 310 C 1165 240, 1315 470, 1560 660"
          fill="none"
          stroke="url(#trail-crimson-main)"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          className="trail-flow trail-flow-1"
          d="M -110 210 C 225 90, 485 390, 845 310 C 1165 240, 1315 470, 1560 660"
          fill="none"
          stroke="url(#trail-crimson-main)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="460 190 260 170"
        />

        <path
          className="trail-halo"
          d="M 1545 160 C 1195 290, 990 540, 600 630 C 300 700, 90 785, -120 895"
          fill="none"
          stroke="url(#trail-crimson-soft)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          className="trail-flow trail-flow-2"
          d="M 1545 160 C 1195 290, 990 540, 600 630 C 300 700, 90 785, -120 895"
          fill="none"
          stroke="url(#trail-crimson-soft)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray="360 170 220 180"
        />

        <path
          className="trail-flow trail-flow-3"
          d="M -90 735 C 275 615, 580 785, 960 685 C 1245 610, 1385 415, 1565 275"
          fill="none"
          stroke="url(#trail-crimson-main)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="320 210 180 190"
        />
      </g>

      {/* Near layer: crisp fine crimson threads & orbital glow nodes */}
      <g className="trail-layer trail-layer-near">
        <path
          className="trail-flow trail-flow-4"
          d="M -95 232 C 230 115, 495 408, 855 326 C 1170 256, 1320 484, 1560 682"
          fill="none"
          stroke="url(#trail-crimson-main)"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeDasharray="240 230 150 240"
        />
        <path
          className="trail-flow trail-flow-5"
          d="M 1540 184 C 1185 312, 975 556, 585 648 C 290 718, 80 798, -120 912"
          fill="none"
          stroke="url(#trail-crimson-soft)"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeDasharray="210 240 130 220"
        />
        <circle className="orbit-spark" cx="845" cy="310" r="2.8" />
        <circle className="orbit-spark orbit-spark-2" cx="600" cy="630" r="2.4" />
        <circle className="orbit-spark" cx="1290" cy="465" r="2.2" />
      </g>
    </svg>
  );
}

function OrbitalArcs() {
  return (
    <svg
      className="nexora-orbits"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="crimson-arc" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#EF3B3A" stopOpacity="0" />
          <stop offset="35%" stopColor="#EF3B3A" stopOpacity="0.45" />
          <stop offset="65%" stopColor="#FF7A7A" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#EF3B3A" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="crimson-arc-subtle" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EF3B3A" stopOpacity="0" />
          <stop offset="50%" stopColor="#C81E24" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#EF3B3A" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse
        className="orbit-path orbit-path-1"
        cx="1120"
        cy="780"
        rx="560"
        ry="150"
        transform="rotate(-14 1120 780)"
        fill="none"
        stroke="url(#crimson-arc)"
        strokeWidth="1.15"
      />
      <ellipse
        className="orbit-path orbit-path-2"
        cx="1120"
        cy="780"
        rx="440"
        ry="110"
        transform="rotate(9 1120 780)"
        fill="none"
        stroke="url(#crimson-arc-subtle)"
        strokeWidth="1"
      />
      <circle className="orbit-spark" cx="760" cy="705" r="2.6" />
      <circle className="orbit-spark orbit-spark-2" cx="1310" cy="648" r="2.2" />
    </svg>
  );
}

export default function AnimatedBackground() {
  const backgroundRef = useRef(null);
  const progressBarRef = useRef(null);
  const lenis = useLenis();

  useEffect(() => {
    const background = backgroundRef.current;
    if (!background || !lenis) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileMotion = window.matchMedia('(max-width: 760px)');
    const updateScroll = instance => {
      if (document.hidden) return;
      const page = document.documentElement;
      const scrollable = page.scrollHeight - window.innerHeight;
      const rawScrollY = mobileMotion.matches ? 0 : instance.scroll;
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, rawScrollY / scrollable)) : 0;

      background.style.setProperty('--scroll-y', `${rawScrollY.toFixed(1)}px`);

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }
    };

    const applyMotionMode = () => {
      background.dataset.scrollDriver = reducedMotion.matches ? 'reduced' : 'active';
      updateScroll(lenis);
    };

    const handleVisibility = () => {
      document.body.classList.toggle('is-hidden', document.hidden);
      if (!document.hidden) updateScroll(lenis);
    };

    applyMotionMode();
    lenis.on('scroll', updateScroll);
    window.addEventListener('resize', applyMotionMode, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    reducedMotion.addEventListener?.('change', applyMotionMode);

    return () => {
      lenis.off('scroll', updateScroll);
      window.removeEventListener('resize', applyMotionMode);
      document.removeEventListener('visibilitychange', handleVisibility);
      reducedMotion.removeEventListener?.('change', applyMotionMode);
      document.body.classList.remove('is-hidden');
    };
  }, [lenis]);

  return (
    <>
      <div className="scroll-progress-track" aria-hidden="true">
        <div ref={progressBarRef} className="scroll-progress-bar" />
      </div>
      <div ref={backgroundRef} className="animated-background" data-scroll-driver="active" aria-hidden="true">
        <div className="background-vignette" />
        <div className="background-grid" />
        <div className="background-noise" />
        <FlowingRedTrails />
        <OrbitalArcs />

        <div className="ember-particles">
          {embers.map((ember, index) => (
            <span
              key={index}
              className="ember-dot"
              style={{
                '--ex': ember.x,
                '--ey': ember.y,
                '--esize': `${ember.size}px`,
                '--edelay': `${ember.delay}s`,
                '--edur': `${ember.duration}s`,
              }}
            />
          ))}
        </div>

        <div className="star-sparkles">
          {starSparkles.map((star, index) => (
            <span
              key={index}
              className={`star-sparkle star-${star.layer}`}
              style={{
                '--sx': star.x,
                '--sy': star.y,
                '--ssize': `${star.size}px`,
                '--sopacity': star.opacity,
                '--sdelay': `${star.delay}s`,
                '--sdur': `${star.dur}s`,
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M12 0 C13.2 8.2 15.8 10.8 24 12 C15.8 13.2 13.2 15.8 12 24 C10.8 15.8 8.2 13.2 0 12 C8.2 10.8 10.8 8.2 12 0 Z" />
              </svg>
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
