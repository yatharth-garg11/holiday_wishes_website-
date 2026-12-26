import React, { Suspense } from "react";
import { Sparkles } from "lucide-react";
import { SkyBackdrop } from "@/components/SkyBackdrop";
import { SkyExperience } from "@/components/SkyExperience";

interface SkyPageProps {
  params: Promise<{ skyId: string }>;
}

async function SkyLoader({ params }: SkyPageProps) {
  const { skyId } = await params;
  return <SkyExperience skyId={skyId} />;
}

export default function SkyPage({ params }: SkyPageProps) {
  return (
    <Suspense
      fallback={
        <div className="relative flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
          <SkyBackdrop />
          <div className="relative z-10 flex flex-col items-center gap-3">
            <Sparkles className="h-7 w-7 animate-pulse text-[#38bdf8]" />
            <p className="font-display text-lg text-[#e0f2fe]">Opening sky…</p>
          </div>
        </div>
      }
    >
      <SkyLoader params={params} />
    </Suspense>
  );
}
