import "@testing-library/jest-dom/vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ForgotPasswordForm } from "@/app/(auth)/forgot-password/ForgotPasswordForm";
import { LoginForm } from "@/app/(auth)/login/LoginForm";
import { RegisterForm } from "@/app/(auth)/register/RegisterForm";
import { VerifyEmailPanel } from "@/app/(auth)/verify-email/VerifyEmailPanel";
import { PasswordField } from "@/components/auth/PasswordField";
import { PasswordRequirements } from "@/components/auth/PasswordRequirements";
import { clearCsrfToken, ensureCsrfToken, peekCsrfToken } from "@/lib/auth/csrf";
import { getSafeRedirectPath } from "@/lib/auth/redirect";

const mockPush = vi.fn();
const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  useSearchParams: () => mockSearchParams,
}));

function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

afterEach(() => {
  cleanup();
  clearCsrfToken();
  mockPush.mockReset();
  mockReplace.mockReset();
  mockSearchParams = new URLSearchParams();
  vi.restoreAllMocks();
});

describe("Part 04.3 Customer Authentication UI & Security Utilities", () => {
  it("validates safe internal redirect paths and rejects open-redirect or auth-loop destinations", () => {
    expect(getSafeRedirectPath("/collections/new?sort=asc")).toBe("/collections/new?sort=asc");
    expect(getSafeRedirectPath("https://evil.example/phish")).toBe("/");
    expect(getSafeRedirectPath("//evil.example")).toBe("/");
    expect(getSafeRedirectPath("/\\evil.example")).toBe("/");
    expect(getSafeRedirectPath("javascript:alert(1)")).toBe("/");
    expect(getSafeRedirectPath("/login")).toBe("/");
    expect(getSafeRedirectPath("/register")).toBe("/");
    expect(getSafeRedirectPath("/reset-password?token=abc")).toBe("/");
    expect(getSafeRedirectPath(null)).toBe("/");
  });

  it("manages CSRF tokens strictly in memory with single-flight deduplication and zero browser storage", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { csrfToken: "csrf_mem_tok_123" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const [t1, t2] = await Promise.all([ensureCsrfToken(), ensureCsrfToken()]);
    expect(t1).toBe("csrf_mem_tok_123");
    expect(t2).toBe("csrf_mem_tok_123");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(peekCsrfToken()).toBe("csrf_mem_tok_123");
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("toggles password visibility accessibly and evaluates live password requirements", () => {
    render(
      <div>
        <PasswordField id="pw-test" label="Password" />
        <PasswordRequirements value="short" />
      </div>,
    );

    const input = screen.getByLabelText("Password") as HTMLInputElement;
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(input.type).toBe("password");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(toggle);
    expect(input.type).toBe("text");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(/At least 15 characters/i)).toBeInTheDocument();
  });

  it("validates LoginForm and RegisterForm inline with accessible alerts", async () => {
    const { unmount } = renderWithQuery(<LoginForm />);
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getAllByRole("alert").length).toBeGreaterThanOrEqual(1);
    });
    unmount();

    renderWithQuery(<RegisterForm />);
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "customer@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "short" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "mismatch" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/password must be at least 15 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });

  it("requires explicit user confirmation on VerifyEmailPanel and does not auto-consume token on render", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    mockSearchParams = new URLSearchParams("token=synthetic_verify_token_1234567890");

    renderWithQuery(<VerifyEmailPanel />);

    expect(screen.getByRole("button", { name: /verify email address/i })).toBeInTheDocument();
    // Critical security requirement: rendering the page must NOT trigger a POST automatically
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("renders ForgotPasswordForm and validates email before submitting", async () => {
    renderWithQuery(<ForgotPasswordForm />);
    fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
  });
});
