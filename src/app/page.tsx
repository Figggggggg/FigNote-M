import { WelcomeCard } from "@/components/welcome-card";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center gap-8 px-4 py-12">
      <header className="flex flex-col items-center gap-2 text-center">
        <p className="text-sm font-medium text-accent">Stage 1 · 工程底座与仓库准入</p>
        <h1 className="text-3xl font-semibold tracking-tight">Multica 记事本 Demo</h1>
        <p className="max-w-xl text-base text-muted">
          Next.js + Tailwind CSS v4 + HeroUI v3 的最小可运行基线。
        </p>
      </header>
      <WelcomeCard />
    </main>
  );
}
