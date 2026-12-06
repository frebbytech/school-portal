import React from "react";
import { render, screen } from "@testing-library/react";
import FitToWidth, { fitScale } from "./FitToWidth";

describe("FitToWidth", () => {
  it("shrinks to fit, never grows, and never gets unreadably small", () => {
    expect(fitScale(415, 830)).toBeCloseTo(0.5, 1);
    expect(fitScale(1200, 797)).toBe(1);
    expect(fitScale(100, 797)).toBe(0.3);
    expect(fitScale(0, 797)).toBe(1);
  });

  it("renders its content", () => {
    render(
      <FitToWidth naturalWidth={830}>
        <p>report card</p>
      </FitToWidth>
    );
    expect(screen.getByText("report card")).toBeInTheDocument();
  });
});
