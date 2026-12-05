import React from 'react';
import { createRoot } from 'react-dom/client';
import { ReactLenis } from 'lenis/react';
import 'lenis/dist/lenis.css';
import AnimatedBackground from './components/AnimatedBackground.jsx';
import App from './App.jsx';
import { ScrollRevealEffects } from './components/InteractiveEffects.jsx';
import './styles.css';
import './theme.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ReactLenis root options={{ autoRaf: false, allowNestedScroll: true, anchors: true, respectReducedMotion: true }}>
      <AnimatedBackground />
      <ScrollRevealEffects />
      <App />
    </ReactLenis>
  </React.StrictMode>,
);
