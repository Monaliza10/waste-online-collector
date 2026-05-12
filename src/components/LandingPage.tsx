import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 relative overflow-hidden flex flex-col">
      {/* Background blobs */}
      <div className="absolute top-0 -left-10 w-96 h-96 bg-emerald-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob"></div>
      <div className="absolute top-0 -right-4 w-96 h-96 bg-sky-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob animation-delay-2000"></div>
      <div className="absolute -bottom-8 left-40 w-96 h-96 bg-indigo-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob animation-delay-4000"></div>

      {/* Simple Header */}
      <nav className="relative z-50 w-full backdrop-blur-xl bg-white/70 border-b border-white/20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#2dce89]/20 rounded-xl flex items-center justify-center text-2xl font-bold text-[#2dce89] shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] border border-[#2dce89]/10">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M7 11L12 6L17 11M7 13L12 18L17 13" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className="text-2xl font-black tracking-tight text-[#1a202c]">SmartWaste</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/dashboard" className="bg-[#2dce89]/15 hover:bg-[#2dce89]/25 text-[#20a368] hover:text-[#198553] font-bold py-2.5 px-6 rounded-xl transition-all">
                Log In
              </Link>
              <Link href="/dashboard" className="bg-[#1a202c] hover:bg-slate-800 text-white font-bold py-2.5 px-6 rounded-xl shadow-lg shadow-slate-900/20 transition-all hover:-translate-y-0.5">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 text-center pt-20 pb-32">
        <div className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold text-[#20a368] bg-[#2dce89]/15 border border-[#2dce89]/20 mb-8 shadow-sm">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="flex-shrink-0 -ml-0.5">
            <path d="M14.5 3 Q14.5 10.5 22 10.5 Q14.5 10.5 14.5 18 Q14.5 10.5 7 10.5 Q14.5 10.5 14.5 3Z" fill="#FDF08A" stroke="#1A202C" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M7 4 Q7 8 11 8 Q7 8 7 12 Q7 8 3 8 Q7 8 7 4Z" fill="#67E8F9" stroke="#1A202C" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M8 15 Q8 18 11 18 Q8 18 8 21 Q8 18 5 18 Q8 18 8 15Z" fill="#F472B6" stroke="#1A202C" strokeWidth="1.5" strokeLinejoin="round"/>
          </svg>
          The Future of Waste Management
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 max-w-4xl leading-[1.1]">
          Smarter, Cleaner, <br className="hidden sm:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2dce89] to-emerald-400">
            Greener Communities.
          </span>
        </h1>
        <p className="mt-8 text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
          SmartWaste Collector Online is the ultimate platform connecting citizens with local waste management.
          Report issues, track collections, and communicate effortlessly in real-time.
        </p>
        
        <div className="mt-12 flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link href="/dashboard" className="bg-[#2dce89] hover:bg-[#25b877] text-white font-bold py-4 px-8 rounded-2xl shadow-[0_8px_30px_rgb(45,206,137,0.3)] transition-all hover:-translate-y-1 hover:shadow-[0_12px_40px_rgb(45,206,137,0.4)] flex items-center gap-2 text-lg">
            Start Collecting
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </Link>
        </div>

        {/* Features / Showcase */}
        <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto w-full text-left">
          <div className="bg-white/60 backdrop-blur-xl border border-white/40 p-8 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_40px_rgb(0,0,0,0.08)] transition-all duration-300">
            <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 mb-6">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">Precise Locations</h3>
            <p className="text-slate-600 leading-relaxed">Pinpoint exact waste locations on our interactive map. Upload photos and detailed descriptions instantly.</p>
          </div>
          <div className="bg-white/60 backdrop-blur-xl border border-white/40 p-8 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_40px_rgb(0,0,0,0.08)] transition-all duration-300">
            <div className="w-12 h-12 bg-sky-100 rounded-2xl flex items-center justify-center text-sky-600 mb-6">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8-10z"></path></svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">Role-based Access</h3>
            <p className="text-slate-600 leading-relaxed">Dedicated portals for citizens, collectors, and admins. Secure authentication powered by modern standards.</p>
          </div>
          <div className="bg-white/60 backdrop-blur-xl border border-white/40 p-8 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_8px_40px_rgb(0,0,0,0.08)] transition-all duration-300">
            <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mb-6">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">Real-time Chat</h3>
            <p className="text-slate-600 leading-relaxed">Stay connected with direct messaging between collectors and users to ensure seamless pickups.</p>
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-slate-200 bg-white/50 py-8 text-center text-sm text-slate-500 mt-auto">
        <p>&copy; {new Date().getFullYear()} SmartWaste Collector Online System. All rights reserved.</p>
      </footer>
    </div>
  );
}
