import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export type AuthCampaignVariant = "sign-in" | "register" | "recovery";

const CAMPAIGN_ASSETS: Record<
  AuthCampaignVariant,
  { src: string; alt: string; caption: string; objectPosition: string }
> = {
  "sign-in": {
    src: "/images/auth/sign-in.jpg",
    alt: "Model in an oversized black wool coat and charcoal trousers in a minimalist architectural studio",
    caption: "STUDIO ARCHIVE · MONOCHROME TAILORING",
    objectPosition: "object-[50%_20%]",
  },
  register: {
    src: "/images/auth/register.jpg",
    alt: "Model in an oversized warm ivory cotton shirt and stone-grey wide trousers in a sunlit gallery",
    caption: "ESSENTIAL SILHOUETTES · CONTEMPORARY WARDROBE",
    objectPosition: "object-[50%_18%]",
  },
  recovery: {
    src: "/images/auth/recovery.jpg",
    alt: "Model in an oatmeal knit sweater and charcoal overcoat against a warm limestone wall",
    caption: "ACCOUNT ACCESS · STYCH&CO",
    objectPosition: "object-[50%_20%]",
  },
};

export interface AuthSplitShellProps {
  variant: AuthCampaignVariant;
  heading: string;
  subheading?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthSplitShell({
  variant,
  heading,
  subheading,
  children,
  footer,
}: Readonly<AuthSplitShellProps>) {
  const asset = CAMPAIGN_ASSETS[variant];

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[var(--color-surface)] text-[var(--color-fg)] lg:grid lg:grid-cols-[54%_46%]">
      {/* Desktop Left Editorial Campaign Panel (54%) */}
      <aside
        aria-label="stych&co editorial campaign photography"
        className="relative hidden min-h-screen overflow-hidden bg-[var(--color-secondary)] lg:block"
      >
        <Image
          src={asset.src}
          alt={asset.alt}
          fill
          priority
          sizes="54vw"
          className={`object-cover ${asset.objectPosition}`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/45 via-black/15 to-transparent"
        />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-10 py-8">
          <Link
            href="/"
            className="font-display text-2xl font-medium tracking-[0.14em] text-white lowercase drop-shadow-[0_1px_6px_rgba(0,0,0,0.28)] transition-opacity duration-150 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            stych&amp;co
          </Link>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between px-10 py-8">
          <p className="text-[11px] font-medium tracking-[0.22em] text-white/90 uppercase">
            {asset.caption}
          </p>
        </div>
      </aside>

      {/* Right Form Column (46% desktop, full width mobile/tablet) */}
      <div className="flex min-h-screen flex-col justify-between bg-[var(--color-surface)]">
        {/* Top Navigation Bar */}
        <header className="flex items-center justify-between border-b border-[var(--color-border)]/70 px-5 py-4 sm:px-8 lg:border-b-0 lg:px-12 lg:pt-8 lg:pb-0">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 text-[12px] font-medium tracking-[0.1em] text-[var(--color-muted-fg)] uppercase transition-colors duration-150 hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-ring)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to store</span>
          </Link>

          <Link
            href="/"
            className="font-display text-[22px] font-medium tracking-[0.12em] text-[var(--color-primary)] lowercase lg:hidden"
          >
            stych&amp;co
          </Link>
        </header>

        {/* Subtle Shallow Editorial Strip for Tablet / Larger Mobile (never full-screen above form) */}
        <div className="relative hidden h-40 w-full overflow-hidden bg-[var(--color-secondary)] sm:block lg:hidden">
          <Image
            src={asset.src}
            alt={asset.alt}
            fill
            sizes="100vw"
            className={`object-cover ${asset.objectPosition}`}
          />
        </div>

        {/* Main Centered Editorial Form Column */}
        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8 sm:py-12 lg:px-12 lg:py-12">
          <div className="auth-fade-in w-full max-w-[410px]">
            <div className="mb-8 space-y-2.5">
              <h1 className="font-display text-[32px] leading-[1.12] font-normal tracking-[-0.015em] text-[var(--color-primary)] sm:text-[36px] lg:text-[40px]">
                {heading}
              </h1>
              {subheading ? (
                <p className="text-[14px] leading-[1.6] text-[var(--color-muted-fg)]">
                  {subheading}
                </p>
              ) : null}
            </div>

            {children}

            {footer ? (
              <div className="mt-8 border-t border-[var(--color-border)] pt-6">{footer}</div>
            ) : null}
          </div>
        </main>

        {/* Minimal Footer */}
        <footer className="px-5 pt-2 pb-6 text-[11px] tracking-[0.08em] text-[var(--color-muted-fg)] sm:px-8 lg:px-12 lg:pb-8">
          <div className="mx-auto flex w-full max-w-[410px] items-center justify-between lg:max-w-none">
            <span>&copy; {new Date().getFullYear()} stych&amp;co</span>
            <span className="uppercase">Secure Account Access</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
