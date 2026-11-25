import { AppHeader } from "@/components/app-header";
import { Hero } from "@/components/hero";
import { ShikoFlow } from "@/components/shiko-flow";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col px-4 pb-16 sm:max-w-lg">
      <AppHeader />
      <Hero />
      <ShikoFlow />
    </main>
  );
}
