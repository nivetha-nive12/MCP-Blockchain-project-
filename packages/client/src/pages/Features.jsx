import React from 'react';
import { Shield, Award, Users, Search, Activity, Zap, Lock, Globe, Database, ArrowLeft } from 'lucide-react';

const Features = () => {
  const goHome = () => { window.location.hash = '#/' };

  const featureList = [
    {
      icon: <Shield className="text-blue-400" size={24} />,
      title: "Blockchain Security",
      description: "Immutable record-keeping ensures that academic records and certificates cannot be tampered with or forged.",
      color: "blue"
    },
    {
      icon: <Award className="text-emerald-400" size={24} />,
      title: "Smart Verification",
      description: "Automated verification protocols for certificates with instant validation against institutional signatures.",
      color: "emerald"
    },
    {
      icon: <Globe className="text-indigo-400" size={24} />,
      title: "Global Portability",
      description: "Academic credits that follow the learner across borders and institutions, stored in a decentralized registry.",
      color: "indigo"
    },
    {
      icon: <Database className="text-amber-400" size={24} />,
      title: "Unified Credit Ledger",
      description: "A single source of truth for all earned credits, simplifying the transfer process between educational nodes.",
      color: "amber"
    },
    {
      icon: <Users className="text-rose-400" size={24} />,
      title: "Role-Based Governance",
      description: "Tailored dashboards for Learners, Institutions, and Coordinators ensuring streamlined academic workflows.",
      color: "rose"
    },
    {
      icon: <Zap className="text-purple-400" size={24} />,
      title: "Instant Issuance",
      description: "Issue diplomas and certificates in seconds once criteria are met, reducing administrative overhead.",
      color: "purple"
    }
  ];

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-blue-500/30 overflow-x-hidden relative">
      {/* Ambient background effects */}
      <div className="fixed top-[-10%] right-[-5%] w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="fixed bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none"></div>

      {/* Navigation */}
      <nav className="bg-[#0F172A]/80 backdrop-blur-xl border-b border-white/5 sticky top-0 z-50 px-10 h-20 flex items-center shadow-2xl">
        <div className="max-w-7xl mx-auto flex w-full justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-blue-600/20 border border-blue-500/30 rounded-xl flex items-center justify-center text-blue-400 font-black text-xs">ABC</div>
            <span className="text-lg font-black text-white tracking-tight uppercase italic">Academic Blockchain</span>
          </div>
          <button onClick={goHome} className="p-2.5 bg-white/5 text-slate-500 rounded-xl hover:bg-rose-500/10 hover:text-rose-400 transition-all border border-white/5">
            <ArrowLeft size={18} />
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-10 py-20 relative z-10">
        <header className="text-center mb-24 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.5em] mb-4 block opacity-60">System Capabilities</span>
          <h1 className="text-6xl font-black text-white mb-6 tracking-tighter uppercase italic leading-none">Advanced<br />Platform Features</h1>
          <p className="max-w-2xl mx-auto text-slate-500 text-lg font-medium opacity-70">
            The ABC Blockchain platform leverages cutting-edge Web3 technology to revolutionize academic credentialing and credit management.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {featureList.map((f, i) => (
            <div key={i} className="bg-[#0F172A]/40 backdrop-blur-xl p-10 rounded-[3rem] border border-white/5 hover:border-blue-500/30 hover:-translate-y-2 transition-all duration-500 group">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-8 border transition-all duration-500 group-hover:scale-110 
                                ${f.color === 'blue' ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' :
                  f.color === 'emerald' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                    f.color === 'indigo' ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' :
                      f.color === 'amber' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
                        f.color === 'rose' ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' :
                          'bg-purple-500/10 border-purple-500/20 text-purple-400'}`}>
                {f.icon}
              </div>
              <h3 className="text-xl font-black text-white mb-4 uppercase italic tracking-tight">{f.title}</h3>
              <p className="text-slate-500 text-sm leading-relaxed font-medium">
                {f.description}
              </p>
            </div>
          ))}
        </div>

        <section className="mt-32 bg-gradient-to-br from-blue-600/10 to-transparent backdrop-blur-xl p-16 rounded-[4rem] border border-blue-500/10 relative overflow-hidden">
          <div className="absolute top-[-20%] right-[-10%] w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[80px]"></div>
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl font-black text-white mb-6 uppercase italic tracking-tight">Future-Proofed<br />Education</h2>
              <p className="text-slate-400 text-lg mb-10 leading-relaxed font-medium">
                Our architecture is designed to integrate with global educational standards, ensuring that credits earned today remain relevant and verifiable for decades to come.
              </p>
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full">
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ERC-721 Standard</span>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full">
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Metadata Persistence</span>
                </div>
              </div>
            </div>
            <div className="bg-[#020617] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl">
              <div className="flex items-center justify-between mb-8">
                <h4 className="text-xs font-black text-white uppercase tracking-[0.3em]">System Integrity Log</h4>
                <Activity size={16} className="text-blue-500 animate-pulse" />
              </div>
              <div className="space-y-4">
                {[
                  { msg: "Node Synchronization Complete", status: "Success", time: "2ms" },
                  { msg: "Institutional Cert Check Active", status: "Active", time: "0ms" },
                  { msg: "MetaMask Proxy Uplinked", status: "Secured", time: "12ms" },
                  { msg: "Distributed Registry Health", status: "Optimal", time: "1ms" },
                ].map((log, i) => (
                  <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 font-mono">
                    <div className="flex items-center gap-3">
                      <div className="w-1 h-1 bg-blue-500 rounded-full"></div>
                      <span className="text-[10px] text-slate-400 uppercase">{log.msg}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-[9px] text-blue-400 font-black">{log.status}</span>
                      <span className="text-[9px] text-slate-700">{log.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <footer className="text-center mt-32 border-t border-white/5 pt-12 pb-20">
          <p className="text-[10px] text-slate-700 font-black uppercase tracking-[0.8em]">Property of ABC National Registration Authority</p>
        </footer>
      </main>
    </div>
  );
};

export default Features;
