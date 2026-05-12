"use client";
import Dashboard from "@/components/Dashboard";

// Force dynamic rendering to avoid build-time static generation issues
export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <main className="relative min-h-screen bg-slate-50">
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[10%] left-[10%] w-[30%] h-[30%] bg-[#2dce89] rounded-full mix-blend-multiply filter blur-[120px] opacity-20 animate-blob"></div>
        <div className="absolute top-[5%] right-[10%] w-[35%] h-[35%] bg-sky-300 rounded-full mix-blend-multiply filter blur-[120px] opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-[10%] left-[30%] w-[40%] h-[40%] bg-emerald-200 rounded-full mix-blend-multiply filter blur-[120px] opacity-20 animate-blob animation-delay-4000"></div>
      </div>
      
      <div className="relative z-10 w-full h-full pb-10">
        <Dashboard />
      </div>
    </main>
  );
}
