"use client";
import { useState } from "react";

interface NavbarProps {
  userEmail: string;
  onLogout: () => void;
  role?: string;
}

export default function Navbar({ userEmail, onLogout, role }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 w-full backdrop-blur-xl bg-white/70 border-b border-white/20 shadow-sm transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Left: Logo & App Name */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#2dce89]/20 rounded-xl flex items-center justify-center text-2xl font-bold text-[#2dce89] shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] border border-[#2dce89]/10">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M7 11L12 6L17 11M7 13L12 18L17 13" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="text-2xl font-black tracking-tight text-[#1a202c]">SmartWaste</span>
          </div>

          {/* Center: Nav Links (Desktop) */}

          {/* Right: User Profile & Logout */}
          <div className="flex items-center gap-4">
            {userEmail ? (
              <>
                <div className="hidden lg:flex flex-col items-end mr-2">
                  <span className="text-[10px] uppercase tracking-widest text-slate-400 font-extrabold">Authenticated</span>
                  <span className="text-[#1a202c] font-bold text-sm">{userEmail}</span>
                </div>
                <button
                  className="bg-[#2dce89] hover:bg-[#25b877] text-white font-bold py-2.5 px-6 rounded-xl shadow-[0_4px_14px_0_rgba(45,206,137,0.39)] transition-all hover:-translate-y-0.5 active:translate-y-0"
                  onClick={onLogout}
                >
                  Log Out
                </button>
              </>
            ) : (
              <a
                href="/"
                className="bg-[#2dce89]/15 hover:bg-[#2dce89]/25 text-[#20a368] hover:text-[#198553] font-bold py-2.5 px-6 rounded-xl transition-all mr-2"
              >
                Back to Home
              </a>
            )}
            {/* Hamburger (Mobile) */}
            <button
              className="md:hidden ml-2 p-2.5 rounded-xl bg-slate-100/80 hover:bg-slate-200 transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <svg width="24" height="24" fill="none" stroke="#1a202c" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-xl border-b border-white/20 animate-in slide-in-from-top duration-300">
          <div className="flex flex-col gap-2 px-4 py-6">
            <div className="mt-4 pt-4 border-t border-slate-100 px-4">
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest mb-1">Signed in as</p>
              <p className="text-[#1a202c] font-bold truncate">{userEmail}</p>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
