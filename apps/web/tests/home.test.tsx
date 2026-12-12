import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "../src/app/page";

describe("Storefront HomePage", () => {
  it("renders foundational stych&co storefront content with accessible landmarks", () => {
    render(<HomePage />);

    expect(screen.getByRole("main")).toBeDefined();
    expect(screen.getByRole("heading", { level: 1, name: "stych&co" })).toBeDefined();
    expect(screen.getByText("Customer Storefront")).toBeDefined();
    expect(screen.getByText("Part 01 — Project Foundation")).toBeDefined();
  });
});
