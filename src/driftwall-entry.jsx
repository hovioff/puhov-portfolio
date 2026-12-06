import React from "react";
import { createRoot } from "react-dom/client";
import DriftWall from "./DriftWall.jsx";

export function mountDriftWall(container, items, options = {}) {
  const root = createRoot(container);
  const gap = 14;
  const columns = 2;
  const tileWidth = options.tileWidth || Math.min(270, Math.max(32, Math.round(container.clientWidth * 0.54)));
  const radius = Math.max(8, Math.round(tileWidth * 0.085));
  root.render(React.createElement(DriftWall, {
    items,
    columns,
    tileWidth,
    tileHeight: Math.round(tileWidth * 4 / 3),
    gap,
    radius,
    tilt: 16,
    turn: -14,
    perspective: 1200,
    depth: 120,
    speed: 24,
    direction: "up",
    variance: 0.45,
    parallax: 0,
    lift: 0,
    fade: 1,
    dim: 1,
    overlayColor: "transparent",
    style: { height: "100%" }
  }));
  return () => root.unmount();
}
