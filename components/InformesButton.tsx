"use client";

import { useLead } from "./LeadModal";

export default function InformesButton({ programa, label = "Solicitar informes", className = "" }: { programa?: string; label?: string; className?: string }) {
  const { abrir } = useLead();
  return (
    <button onClick={() => abrir(programa)} className={className}>
      {label}
    </button>
  );
}
