import { zodResolver } from "@hookform/resolvers/zod";
import { ApiClientError, emailSchema } from "@stychco/shared";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { Button, Dialog, FormField, Input } from "../src/components/ui";
import { applyApiFormErrors } from "../src/lib/form";
import { makeQueryClient, shouldRetryQuery } from "../src/lib/query-client";
import { useUiStore } from "../src/store/uiStore";

const sampleSchema = z.object({
  email: emailSchema,
});

function SampleForm({ onValid }: { onValid: (data: { email: string }) => void }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({
    resolver: zodResolver(sampleSchema),
    defaultValues: { email: "" },
  });

  const submit = handleSubmit(async (data) => {
    try {
      await onValid(data);
    } catch (err) {
      applyApiFormErrors(err, setError, ["email"]);
    }
  });

  return (
    <form onSubmit={submit} noValidate>
      <FormField id="email" label="Email" error={errors.email?.message} required>
        <Input
          id="email"
          type="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
      </FormField>
      <Button type="submit" loading={isSubmitting}>
        Save
      </Button>
    </form>
  );
}

describe("Storefront Part 03 core architecture", () => {
  afterEach(() => {
    useUiStore.getState().reset();
  });

  it("manages Zustand client UI state and resets cleanly", () => {
    expect(useUiStore.getState().mobileMenuOpen).toBe(false);
    useUiStore.getState().toggleMobileMenu();
    useUiStore.getState().openModal("size-guide");
    expect(useUiStore.getState().mobileMenuOpen).toBe(true);
    expect(useUiStore.getState().activeModal).toBe("size-guide");

    useUiStore.getState().reset();
    expect(useUiStore.getState().mobileMenuOpen).toBe(false);
    expect(useUiStore.getState().activeModal).toBeNull();
  });

  it("isolates TanStack Query caches and enforces retry restrictions", () => {
    const clientA = makeQueryClient();
    const clientB = makeQueryClient();
    clientA.setQueryData(["test-key"], "value-a");
    expect(clientB.getQueryData(["test-key"])).toBeUndefined();

    expect(
      shouldRetryQuery(
        0,
        new ApiClientError({ message: "Bad", status: 400, code: "VALIDATION_ERROR" }),
      ),
    ).toBe(false);
    expect(
      shouldRetryQuery(
        0,
        new ApiClientError({ message: "Denied", status: 401, code: "UNAUTHORIZED" }),
      ),
    ).toBe(false);
    expect(
      shouldRetryQuery(
        0,
        new ApiClientError({ message: "Down", status: 503, code: "SERVICE_UNAVAILABLE" }),
      ),
    ).toBe(true);
    expect(
      shouldRetryQuery(
        2,
        new ApiClientError({ message: "Down", status: 503, code: "SERVICE_UNAVAILABLE" }),
      ),
    ).toBe(false);
  });

  it("renders accessible React Hook Form + Zod validation and maps server errors", async () => {
    const onValid = vi.fn().mockRejectedValueOnce(
      new ApiClientError({
        message: "Invalid data",
        status: 400,
        code: "VALIDATION_ERROR",
        details: [{ field: "email", message: "Email is already registered" }],
      }),
    );

    render(<SampleForm onValid={onValid} />);

    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("valid email");
    });

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: "customer@stychandco.lk" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("Email is already registered");
    });
  });

  it("supports accessible Dialog keyboard Escape interaction and ARIA attributes", () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Size Guide" description="Measurement reference">
        <p>Body content</p>
      </Dialog>,
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
