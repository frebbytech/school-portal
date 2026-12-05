import React, { useLayoutEffect, useRef, useState } from "react";
import PropTypes from "prop-types";

// Shows a fixed-width page (such as an A4 report card) shrunk to fit a narrow screen, so
// a phone sees the whole card instead of scrolling sideways. The page itself is not
// changed, so printing still uses its real size.
export const fitScale = (available, natural) =>
  !available || !natural ? 1 : Math.min(1, Math.max(0.3, available / natural));

const FitToWidth = ({ naturalWidth, children }) => {
  const box = useRef(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const update = () => setScale(fitScale(el.clientWidth, naturalWidth));
    update();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [naturalWidth]);

  return (
    <div ref={box} style={{ width: "100%", overflow: "hidden" }}>
      <div style={{ zoom: scale, width: naturalWidth }}>{children}</div>
    </div>
  );
};

FitToWidth.propTypes = { naturalWidth: PropTypes.number.isRequired, children: PropTypes.node };

export default FitToWidth;
