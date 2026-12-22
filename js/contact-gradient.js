import { mountGradientBlinds } from './gradient-blinds.bundle.js?v=20261207-02';

const root = document.querySelector('#contactGradientRoot');
if (root) {
  mountGradientBlinds(root, {
    gradientColors: ['#a7b6d2', '#d2dced', '#94a9cc'],
    angle: 0,
    blindCount: 16,
    blindMinWidth: 42,
    spotlightRadius: 0.58,
    spotlightOpacity: 0.38,
    shine: 0.2,
    relief: 0.24,
    glow: 0.14,
    sway: 0.2,
    speed: 1.1,
    hoverTilt: 0.45,
    clickEffect: 'none',
    interactive: false,
    idle: 'drift',
    noise: 0.025,
    lightMode: true,
    mixBlendMode: 'lighten',
    className: 'contact-gradient-blinds',
  });
}
