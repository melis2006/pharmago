import { createFileRoute } from "@tanstack/react-router";
import { PhoneCall } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BackButton } from "@/components/BackButton";
import { CallAmbulance, OperatorInfo, UrgentOrderForm } from "@/components/Emergency";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/emergency")({
  head: () => seo("Emergency", "Call an ambulance or place an urgent phone order for medicines."),
  component: Emergency,
});

function Emergency() {
  const [ordering, setOrdering] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ordering) formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [ordering]);
  return (
    <div className="min-h-screen bg-destructive-soft px-5 pb-10">
      <div className="sticky top-0 z-10 -mx-5 bg-destructive-soft px-5 py-3">
        <BackButton />
      </div>
      <div className="mx-auto mt-5 max-w-2xl text-center">
        <h1 className="text-4xl font-bold text-destructive md:text-5xl">Emergency</h1>
        <p className="mt-2 text-xl">Choose what you need. Stay calm.</p>
        <div className="mt-8 grid gap-6">
          <div>
            <CallAmbulance />
          </div>
          <OperatorInfo />
          <div ref={formRef} className="grid scroll-mt-20 gap-4">
            {!ordering && (
              <button
                onClick={() => setOrdering(true)}
                className="flex min-h-32 items-center justify-center gap-4 rounded-3xl border-4 border-destructive bg-card p-6 text-3xl font-bold text-destructive shadow-xl hover:bg-destructive-soft"
              >
                <PhoneCall className="h-14 w-14 shrink-0" aria-hidden /> Make urgent phone-call
                order
              </button>
            )}
            {ordering && <UrgentOrderForm onClose={() => setOrdering(false)} />}
          </div>
        </div>
      </div>
    </div>
  );
}
