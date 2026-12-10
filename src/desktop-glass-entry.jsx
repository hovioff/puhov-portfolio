import React from 'react';
import { createRoot } from 'react-dom/client';
import FluidGlass from './FluidGlass';
const node = document.getElementById('desktopGlass');
const media = matchMedia('(min-width: 1200px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
let root;
function update() {
  if (media.matches && !root) {
    root = createRoot(node);
    root.render(<FluidGlass text="" shape="lens" size={180} interaction="follow" spin={0} maxDevicePixelRatio={1} />);
  } else if (!media.matches && root) {
    root.unmount();
    root = null;
  }
}
media.addEventListener('change', update);
update();
