import React from "react";
import { createRoot } from "react-dom/client";
import GradientBlinds from "./GradientBlinds.jsx";
import FolderFloat from "./FolderFloat.jsx";

export function mountGradientBlinds(container, props = {}) {
  const root = createRoot(container);
  root.render(
    <GradientBlinds
      {...props}
      style={{ width: "100%", height: "100%", ...(props.style || {}) }}
    />
  );
  return () => root.unmount();
}

const mount = document.getElementById("gradientBlindsRoot");
if (mount) {
  createRoot(mount).render(
    <GradientBlinds
      gradientColors={["#f77743", "#ff9b67", "#c94d2b"]}
      angle={0}
      blindCount={16}
      blindMinWidth={42}
      spotlightRadius={0.58}
      spotlightOpacity={0.68}
      shine={0.42}
      relief={0.42}
      glow={0.38}
      sway={0.24}
      speed={1.4}
      hoverTilt={0.45}
      clickEffect="none"
      interactive={false}
      idle="drift"
      noise={0.08}
      className="home-gradient-blinds"
    />
  );
}

const footerGradientMount = document.getElementById("siteFooterGradientRoot");
if (footerGradientMount) {
  createRoot(footerGradientMount).render(
    <GradientBlinds
      gradientColors={["#f77743", "#ff9b67", "#c94d2b"]}
      angle={0}
      blindCount={16}
      blindMinWidth={42}
      spotlightRadius={0.58}
      spotlightOpacity={0.68}
      shine={0.42}
      relief={0.42}
      glow={0.38}
      sway={0.24}
      speed={1.4}
      hoverTilt={0.45}
      clickEffect="none"
      interactive={false}
      idle="drift"
      noise={0.08}
      className="home-gradient-blinds"
    />
  );
}

const portfolioGradientMount = document.getElementById("portfolioGradientRoot");
if (portfolioGradientMount) {
  createRoot(portfolioGradientMount).render(
    <GradientBlinds
      gradientColors={["#849dcc", "#b8c8e4", "#7188b7"]}
      angle={0}
      blindCount={16}
      blindMinWidth={42}
      spotlightRadius={0.58}
      spotlightOpacity={0.68}
      shine={0.42}
      relief={0.42}
      glow={0.38}
      sway={0.24}
      speed={1.4}
      hoverTilt={0.45}
      clickEffect="none"
      interactive={false}
      idle="drift"
      noise={0.08}
      lightMode
      className="portfolio-heading-blinds"
    />
  );
}

const portfolioCountGradientMount = document.getElementById("portfolioCountGradientRoot");
if (portfolioCountGradientMount) {
  createRoot(portfolioCountGradientMount).render(
    <GradientBlinds
      gradientColors={["#55575c", "#777a80", "#484a4f"]}
      lightColor="#999ca2"
      angle={0}
      blindCount={16}
      blindMinWidth={42}
      spotlightRadius={0.58}
      spotlightOpacity={0.38}
      shine={0.2}
      relief={0.24}
      glow={0.14}
      sway={0.2}
      speed={1.1}
      hoverTilt={0.45}
      clickEffect="none"
      interactive={false}
      idle="drift"
      noise={0.025}
      className="all-projects-gradient-effect"
    />
  );
}

const folderMount = document.getElementById("serviceFolderRoot");
if (folderMount) {
  createRoot(folderMount).render(
    <FolderFloat
      items={["Карточки товара", "Группы ВК", "Экспресс-баннеры", "И другое"]}
      label="Чем я занимаюсь?"
      sublabel="Нажми, чтобы открыть"
      trigger="click"
      closeOnSelect={false}
      physics={false}
      folderColor="#202124"
      frontColor="#111214"
      paperColor="#f5f5f5"
      itemColor="#ffffff"
      itemTextColor="#202124"
      labelColor="#ffffff"
      width={250}
      height={185}
      radius={16}
      spread={145}
      lift={22}
      tilt={5}
      flapAngle={32}
      restAngle={12}
      className="home-service-folder"
    />
  );
}
