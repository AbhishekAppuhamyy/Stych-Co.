import { API_VERSION } from "@stychco/shared";

export default function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16 text-center">
      <section aria-labelledby="admin-heading" className="max-w-xl space-y-4">
        <p className="text-xs font-medium tracking-[0.25em] text-neutral-400 uppercase">
          Part 01 — Project Foundation
        </p>
        <h1 id="admin-heading" className="text-4xl font-semibold tracking-tight sm:text-5xl">
          stych&amp;co
        </h1>
        <p className="text-lg text-neutral-300">Administration</p>
        <p className="text-xs text-neutral-500" data-api-version={API_VERSION}>
          API Contract {API_VERSION}
        </p>
      </section>
    </main>
  );
}
