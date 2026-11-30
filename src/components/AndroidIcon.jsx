import React from "react";
import { Drawables } from "./common/AndroidIcons";

export default function AndroidIcon({ name, size = 20, className = "", color = "currentColor", ...props }) {
  const SvgComponent = Drawables[name];
  if (SvgComponent) {
    return <SvgComponent size={size} className={className} color={color} {...props} />;
  }

  return (
    <span
      aria-hidden="true"
      className={`android-icon ${className}`}
      style={{
        width: size,
        height: size,
        maskImage: `url(${import.meta.env.BASE_URL}android-icons/${name}.svg)`,
        WebkitMaskImage: `url(${import.meta.env.BASE_URL}android-icons/${name}.svg)`,
      }}
      {...props}
    />
  );
}
