import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../src/App";

describe("Admin App", () => {
  it("renders foundational stych&co administration content with accessible landmarks", () => {
    render(<App />);

    expect(screen.getByRole("main")).toBeDefined();
    expect(screen.getByRole("heading", { level: 1, name: "stych&co" })).toBeDefined();
    expect(screen.getByText("Administration")).toBeDefined();
    expect(screen.getByText("Part 01 — Project Foundation")).toBeDefined();
  });
});
