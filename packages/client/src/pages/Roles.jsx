
import React from 'react';
import { Shield, GraduationCap, Building2, UserCheck, Landmark, Award, ArrowRight, Zap, Database, Globe } from 'lucide-react';

const RoleCard = ({ title, subtitle, onClick, icon: Icon, color }) => (
  <div
    onClick={onClick}
    className="group cursor-pointer p-8 rounded-[2.5rem] bg-[#0F172A] border border-white/5 shadow-[0_20px_40px_-10px_rgba(0,0,0,0.5)] hover:shadow-[0_35px_70px_-15px_rgba(0,0,0,0.7)] hover:border-white/20 transition-all transform hover:-translate-y-2 relative overflow-hidden h-full flex flex-col justify-between"
  >
    {/* Dynamic Background Glow */}
    <div className={`absolute top-0 right-0 w-48 h-48 bg-${color}-500/5 rounded-full blur-[60px] -translate-y-1/2 translate-x-1/2 group-hover:bg-${color}-500/15 transition-colors duration-700`}></div>

    <div className="relative z-10">
      <div className={`w-14 h-14 bg-${color}-500/10 text-${color}-400 rounded-2xl flex items-center justify-center mb-6 border border-${color}-500/20 group-hover:scale-110 group-hover:rotate-6 transition-all duration-700 shadow-inner`}>
        <Icon size={28} />
      </div>
      <div>
        <h3 className="text-xl font-black text-white mb-3 tracking-tighter uppercase group-hover:text-emerald-400 transition-colors leading-none">{title}</h3>
        <p className="text-[12px] text-slate-400 font-bold leading-relaxed italic opacity-70 mb-6">{subtitle}</p>
      </div>
    </div>

    <div className="flex items-center justify-between relative z-10 pt-4 border-t border-white/5 mt-auto">
      <span className={`text-[9px] font-black uppercase tracking-[0.4em] text-${color}-500/70 group-hover:text-${color}-400 transition-colors`}>Identity Terminal</span>
      <div className={`w-8 h-8 bg-${color}-500/20 rounded-full text-${color}-400 flex items-center justify-center transform translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-500 shadow-lg border border-${color}-500/30`}>
        <ArrowRight size={14} />
      </div>
    </div>
  </div>
);

export default function Roles() {
  const go = (path) => () => { window.location.hash = `#/${path}`; };
  const goHome = () => { window.location.hash = '#/'; };

  return (
    <main className="min-h-screen bg-[#020617] px-8 py-16 font-sans selection:bg-emerald-500/30 overflow-x-hidden relative">
      {/* Background Atmosphere */}
      <div className="absolute top-0 left-0 w-full h-[1000px] bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none"></div>
      <div className="absolute -top-64 -right-64 w-[800px] h-[800px] bg-emerald-500/5 rounded-full blur-[150px] pointer-events-none"></div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Animated Digital Header */}
        <div className="flex flex-col items-center text-center mb-16 px-4">
          <div className="flex items-center gap-6 mb-8 group cursor-default">
            <div className="h-0.5 w-12 bg-gradient-to-r from-transparent to-emerald-500/50 group-hover:w-20 transition-all duration-700"></div>
            <span className="text-[12px] font-black text-emerald-500/70 uppercase tracking-[0.6em] italic animate-pulse">Node Selection Protocol v5.0.2</span>
            <div className="h-0.5 w-12 bg-gradient-to-l from-transparent to-emerald-500/50 group-hover:w-20 transition-all duration-700"></div>
          </div>
          <h2 className="text-6xl font-black text-white tracking-tighter mb-8 max-w-4xl leading-[0.9] drop-shadow-[0_0_30px_rgba(255,255,255,0.1)]">
            SECURE ACCESS <span className="text-emerald-500 decoration-4 underline-offset-8">GATEWAY.</span>
          </h2>
          <p className="text-slate-400 max-w-2xl font-black italic text-xl px-8 leading-relaxed opacity-60">
            "Authorize your connection to the **Consolidated Academic Ledger** by selecting your institutional access level."
          </p>
        </div>

        {/* Roles Grid - High Tech Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-20">
          <RoleCard
            title="NRA Admin"
            subtitle="Global Governance Matrix. Audit verified institutions and regulatory standards."
            onClick={go('nra')}
            icon={Shield}
            color="blue"
          />
          <RoleCard
            title="Learner"
            subtitle="Personal Asset Hub. Accumulate credits and manage your academic trajectory."
            onClick={go('learner')}
            icon={GraduationCap}
            color="emerald"
          />
          <RoleCard
            title="Institution"
            subtitle="Educational Node. Deploy curriculum and manage registered scholar directories."
            onClick={go('institution')}
            icon={Building2}
            color="indigo"
          />
          <RoleCard
            title="Coordinator"
            subtitle="Execution Specialist. Standardize and verify credit-bearing certifications."
            onClick={go('coordinator')}
            icon={UserCheck}
            color="purple"
          />
          <RoleCard
            title="ABC Bank"
            subtitle="Central Reservoir. Monitor macro credit flow and system liquidity protocols."
            onClick={go('bank')}
            icon={Landmark}
            color="violet"
          />
          <RoleCard
            title="DAI Authority"
            subtitle="Academic Mint. Authorize and deploy blockchain-verified degree credentials."
            onClick={go('dai')}
            icon={Award}
            color="amber"
          />
        </div>

        {/* Dynamic System Stats Ledger */}
        <div className="bg-[#0F172A] rounded-[5rem] p-16 border border-white/5 shadow-[0_60px_120px_-30px_rgba(0,0,0,1)] flex flex-col lg:row justify-between items-center gap-16 relative overflow-hidden group/footer">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.02] to-transparent opacity-0 group-hover/footer:opacity-100 -translate-x-full group-hover/footer:translate-x-full transition-all duration-[2000ms]"></div>

          <div className="flex flex-col lg:flex-row items-center gap-20">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-3xl flex items-center justify-center border border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                <Database size={28} className="animate-pulse" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 block mb-1">Global Database Status</p>
                <p className="text-xl font-black text-white uppercase tracking-tighter">Synchronized Registry</p>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-blue-500/10 text-blue-500 rounded-3xl flex items-center justify-center border border-blue-500/20 shadow-[0_0_20px_rgba(59,130,246,0.2)]">
                <Globe size={28} className="hover:rotate-180 transition-transform duration-1000" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 block mb-1">Network Identity Node</p>
                <p className="text-xl font-black text-white uppercase tracking-tighter">Verified Participation</p>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-amber-500/10 text-amber-500 rounded-3xl flex items-center justify-center border border-amber-500/20 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
                <Zap size={28} className="animate-bounce" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 block mb-1">Consensus Protocol</p>
                <p className="text-xl font-black text-white uppercase tracking-tighter">Ethers-Mainnet V2</p>
              </div>
            </div>
          </div>

          <button
            onClick={goHome}
            className="px-12 py-6 bg-white text-[#020617] font-black rounded-3xl uppercase text-xs tracking-[0.4em] hover:bg-emerald-500 hover:text-white hover:scale-105 active:scale-95 transition-all duration-500 cursor-pointer shadow-2xl relative z-10"
          >
            System Override
          </button>
        </div>
      </div>
    </main>
  );
}
