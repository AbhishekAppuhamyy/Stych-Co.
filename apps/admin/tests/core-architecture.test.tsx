import { ApiClientError } from "@stychco/shared";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button, FormField, Input } from "../src/components/ui";
import { createAdminQueryClient, shouldRetryAdminQuery } from "../src/lib/query-client";
import { useAdminUiStore } from "../src/store/uiStore";

describe("Admin Part 03 core architecture", () => {
  afterEach(() => {
    useAdminUiStore.getState().reset();
  });

  it("manages admin Zustand UI state and resets cleanly", () => {
    expect(useAdminUiStore.getState().sidebarCollapsed).toBe(false);
    useAdminUiStore.getState().toggleSidebar();
    expect(useAdminUiStore.getState().sidebarCollapsed).toBe(true);
    useAdminUiStore.getState().reset();
    expect(useAdminUiStore.getState().sidebarCollapsed).toBe(false);
  });

  it("isolates admin QueryClient instances and blocks 4xx retries", () => {
    const a = createAdminQueryClient();
    const b = createAdminQueryClient();
    a.setQueryData(["admin-k"], 1);
    expect(b.getQueryData(["admin-k"])).toBeUndefined();

    expect(
      shouldRetryAdminQuery(
        0,
        new ApiClientError({ message: "Forbidden", status: 403, code: "FORBIDDEN" }),
      ),
    ).toBe(false);
    expect(
      shouldRetryAdminQuery(
        0,
        new ApiClientError({ message: "Timeout", status: 503, code: "SERVICE_UNAVAILABLE" }),
      ),
    ).toBe(true);
  });

  it("renders accessible admin Button loading state and FormField error alert", () => {
    render(
      <div>
        <FormField id="sku" label="SKU" error="SKU is required" required>
          <Input id="sku" aria-invalid="true" />
        </FormField>
        <Button loading>Save</Button>
      </div>,
    );

    expect(screen.getByRole("alert").textContent).toBe("SKU is required");
    const btn = screen.getByRole("button");
    expect(btn.hasAttribute("disabled")).toBe(true);
    expect(btn.getAttribute("aria-busy")).toBe("true");
  });
});
