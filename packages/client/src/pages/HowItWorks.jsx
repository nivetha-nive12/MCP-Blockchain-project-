import React from 'react';
import { BookOpen, UserCheck, ShieldCheck, Award, CreditCard, ArrowRight, ArrowLeft, RefreshCw, Layers, Database, Activity, HelpCircle } from 'lucide-react';

const HowItWorks = () => {
  const goHome = () => { window.location.hash = '#/' };

  const steps = [
    {
      icon: <BookOpen className="text-blue-400" size={32} />,
      title: "Registry Enrollment",
      description: "Institutions apply for official registration on the National Registry Authority (NRA) blockchain. Once approved, they can manage their own faculty and academic catalogs.",
      role: "INSTITUTIONS",
      color: "blue"
    },
    {
      icon: <UserCheck className="text-emerald-400" size={32} />,
      title: "Staff Authorization",
      description: "Registered institutions authorize 'Course Coordinators' as staff nodes. These nodes have specific permissions to verify certificates and manage course mappings.",
      role: "FACULTY",
      color: "emerald"
    },
    {
      icon: <CreditCard className="text-indigo-400" size={32} />,
      title: "Credit Publication",
      description: "Institutions publish their course catalogs and credit mappings directly to the blockchain, creating a decentralized and transparent system of academic worth.",
      role: "ADMIN",
      color: "indigo"
    },
    {
      icon: <Activity className="text-amber-400" size={32} />,
      title: "Learner Submission",
      description: "Learners upload their earned certificates and academic proofs to their personal dashboard, linking their wallet to their institutional achievements.",
      role: "LEARNERS",
      color: "amber"
    },
    {
      icon: <ShieldCheck className="text-rose-400" size={32} />,
      title: "Decentralized Audit",
      description: "Coordinators review submissions against institutional records. Upon verification, they sign a transaction that permanently records the credit transfer on the ledger.",
      role: "COORDINATORS",
      color: "rose"
    },
    {
      icon: <Award className="text-purple-400" size={32} />,
      title: "Diploma Issuance",
      description: "Once the necessary credit threshold is reached, the Degree Awarding Institution (DAI) issues a blockchain-backed diploma with a unique, verifiable hash.",
      role: "DAI / SYSTEM",
      color: "purple"
    }
  ];

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-blue-500/30 overflow-x-hidden relative">
      {/* Ambient glows */}
      <div className="fixed top-[-5%] left-[-5%] w-[700px] h-[700px] bg-blue-600/5 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="fixed bottom-[-5%] right-[-5%] w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Header */}
      <nav className="bg-[#0F172A]/80 backdrop-blur-xl border-b border-white/5 sticky top-0 z-50 px-10 h-20 flex items-center shadow-2xl">
        <div className="max-w-7xl mx-auto flex w-full justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-blue-600/20 border border-blue-500/30 rounded-xl flex items-center justify-center text-blue-400 font-black text-xs">ABC</div>
            <span className="text-lg font-black text-white tracking-tight uppercase italic">Operations Guide</span>
          </div>
          <button onClick={goHome} className="p-2.5 bg-white/5 text-slate-500 rounded-xl hover:bg-rose-500/10 hover:text-rose-400 transition-all border border-white/5">
            <ArrowLeft size={18} />
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-10 py-20 relative z-10">
        <header className="text-center mb-32 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="flex justify-center mb-8">
            <div className="bg-blue-500/10 border border-blue-500/20 px-4 py-2 rounded-full flex items-center gap-2">
              <HelpCircle size={14} className="text-blue-400" />
              <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Protocol Architecture</span>
            </div>
          </div>
          <h1 className="text-6xl font-black text-white mb-6 tracking-tighter uppercase italic leading-none">Operational<br />Workflow</h1>
          <p className="max-w-2xl mx-auto text-slate-500 text-lg font-medium opacity-70">
            The ABC Blockchain ecosystem is built on a series of secure, cryptographic trust-handoffs between academic stakeholders.
          </p>
        </header>

        <div className="space-y-12 relative">
          {/* Vertical connector line */}
          <div className="absolute left-1/2 top-10 bottom-10 w-[2px] bg-gradient-to-b from-blue-500/0 via-blue-500/50 to-indigo-500/0 hidden lg:block"></div>

          {steps.map((step, i) => (
            <div key={i} className={`flex flex-col lg:flex-row items-center gap-12 lg:gap-24 relative ${i % 2 !== 0 ? 'lg:flex-row-reverse' : ''}`}>
              <div className="flex-1 text-center lg:text-left">
                <div className={`inline-flex items-center gap-3 px-4 py-1.5 rounded-xl mb-6 border transition-all duration-500 hover:scale-105
                                    ${step.color === 'blue' ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' :
                    step.color === 'emerald' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                      step.color === 'indigo' ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' :
                        step.color === 'amber' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
                          step.color === 'rose' ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' :
                            'bg-purple-500/10 border-purple-500/20 text-purple-400'}`}>
                  <span className="text-[10px] font-black uppercase tracking-widest leading-none">Primary Actor: {step.role}</span>
                </div>
                <h2 className="text-3xl font-black text-white mb-4 uppercase italic tracking-tight">{step.title}</h2>
                <p className="text-slate-500 text-lg leading-relaxed font-medium">
                  {step.description}
                </p>
              </div>

              {/* Center circle */}
              <div className={`w-28 h-28 rounded-full border-4 border-[#020617] bg-[#0F172A] shadow-[0_0_40px_rgba(37,99,235,0.2)] flex items-center justify-center relative z-20 shrink-0 transition-transform duration-500 hover:scale-110
                                ${step.color === 'blue' ? 'text-blue-400 ring-2 ring-blue-500/20' :
                  step.color === 'emerald' ? 'text-emerald-400 ring-2 ring-emerald-500/20' :
                    step.color === 'indigo' ? 'text-indigo-400 ring-2 ring-indigo-500/20' :
                      step.color === 'amber' ? 'text-amber-400 ring-2 ring-amber-500/20' :
                        step.color === 'rose' ? 'text-rose-400 ring-2 ring-rose-500/20' :
                          'text-purple-400 ring-2 ring-purple-500/20'}`}>
                {step.icon}
                <div className="absolute -top-3 -left-3 w-8 h-8 bg-white text-[#020617] rounded-lg flex items-center justify-center font-black text-[12px]">0{i + 1}</div>
              </div>

              <div className="flex-1 hidden lg:block">
                {/* Visual space filler for grid alignment */}
                <div className="p-10 rounded-[3rem] bg-[#0F172A]/20 border border-white/5 flex items-center justify-center opacity-30 hover:opacity-100 transition-opacity duration-500">
                  <Layers size={48} className={`
                                        ${step.color === 'blue' ? 'text-blue-900' :
                      step.color === 'emerald' ? 'text-emerald-900' :
                        step.color === 'indigo' ? 'text-indigo-900' :
                          step.color === 'amber' ? 'text-amber-900' :
                            step.color === 'rose' ? 'text-rose-900' :
                              'text-purple-900'}`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        <section className="mt-48 text-center bg-gradient-to-t from-blue-600/10 to-transparent p-24 rounded-[5rem] border border-blue-500/5 relative overflow-hidden group">
          <div className="absolute inset-0 bg-blue-600/5 blur-[200px] -z-10 group-hover:bg-blue-600/10 transition-all duration-700"></div>
          <span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.5em] mb-6 block opacity-60">System Security</span>
          <h2 className="text-4xl font-black text-white mb-8 uppercase italic tracking-tight">Trust but Cryptographically Verify</h2>
          <p className="max-w-3xl mx-auto text-slate-500 text-lg mb-12 leading-relaxed font-medium">
            Every single action on the ABC platform is backed by a MetaMask signature. We don't just record academic progress; we secure your future with institutional-grade cryptography.
          </p>
          <div className="flex justify-center gap-16">
            <div className="text-center">
              <p className="text-2xl font-black text-white mb-1 uppercase tracking-tight italic">Zero</p>
              <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em]">Data Tampering</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-black text-white mb-1 uppercase tracking-tight italic">Instant</p>
              <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em]">Credential Sync</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-black text-white mb-1 uppercase tracking-tight italic">Universal</p>
              <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em]">Identity Nodes</p>
            </div>
          </div>
        </section>

        <footer className="text-center mt-32 border-t border-white/5 pt-12 pb-20">
          <p className="text-[10px] text-slate-700 font-black uppercase tracking-[0.8em]">Developed by ABC National Registration Authority Node</p>
        </footer>
      </main>
    </div>
  );
};

export default HowItWorks;
