"use client";

import { PASSWORD_POLICY } from "@stychco/shared";
import { Check } from "lucide-react";

export interface PasswordRequirementsProps {
  value: string;
}

export function PasswordRequirements({ value }: Readonly<PasswordRequirementsProps>) {
  const hasMinLength = value.length >= PASSWORD_POLICY.MIN_LENGTH;
  const withinMaxLength = value.length <= PASSWORD_POLICY.MAX_LENGTH;
  const hasVariety = new Set(value).size >= 4;

  const items = [
    {
      label: `At least ${PASSWORD_POLICY.MIN_LENGTH} characters (spaces and Unicode allowed)`,
      met: hasMinLength && withinMaxLength,
    },
    {
      label: "Uses a mix of at least 4 distinct characters",
      met: hasVariety,
    },
  ];

  return (
    <ul
      aria-label="Password requirements"
      className="space-y-1.5 border-l border-[var(--color-border)] pl-3.5 text-[12px] leading-[1.5]"
    >
      {items.map((item) => (
        <li
          key={item.label}
          className={`flex items-center gap-2 transition-colors duration-150 ${
            item.met ? "text-[var(--color-success)]" : "text-[var(--color-muted-fg)]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
              item.met
                ? "border-[var(--color-success)] bg-[var(--color-success)] text-white"
                : "border-[var(--color-border)]"
            }`}
          >
            {item.met ? <Check className="h-2.5 w-2.5" strokeWidth={2.5} /> : null}
          </span>
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
