
import React from 'react';
import { Shield, GraduationCap, Building2, UserCheck, Landmark, Award, ArrowRight, Zap, Database, Globe } from 'lucide-react';

const RoleCard = ({ title, subtitle, onClick, icon: Icon, color }) => (
  <div
    onClick={onClick}
    className="group cursor-pointer p-8 rounded-[2.5rem] bg-white border border-slate-100 shadow-sm hover:shadow-2xl transition-all transform hover:-translate-y-2 relative overflow-hidden"
  >
    <div className={`absolute top-0 right-0 p-12 bg-${color}-400/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-${color}-400/10 transition-colors`}></div>

    <div className="flex items-start gap-6 relative z-10">
      <div className={`w-16 h-16 bg-${color}-50 text-${color}-600 rounded-[1.25rem] flex items-center justify-center transition-transform group-hover:scale-110 group-hover:rotate-3`}>
        <Icon size={32} />
      </div>
      <div className="flex-1">
        <h3 className="text-xl font-black text-slate-900 mb-2 tracking-tight uppercase group-hover:text-slate-700">{title}</h3>
        <p className="text-sm text-slate-400 font-medium leading-relaxed">{subtitle}</p>
      </div>
    </div>

    <div className="mt-8 flex items-center justify-between relative z-10">
      <span className={`text-[10px] font-black uppercase tracking-[0.2em] text-${color}-600`}>Access Terminal</span>
      <div className={`p-2 bg-${color}-50 rounded-full text-${color}-600 transform translate-x-4 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all shadow-sm`}>
        <ArrowRight size={16} />
      </div>
    </div>
  </div>
);

export default function Roles() {
  const go = (path) => () => { window.location.hash = `#/${path}`; };
  const goHome = () => { window.location.hash = '#/'; };

  return (
    <main className="min-h-screen bg-[#F8FAFC] px-6 py-16 font-sans">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-16 px-4">
          <div className="flex items-center gap-2 mb-4">
            <span className="h-[1px] w-8 bg-slate-200"></span>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Identity Protocol v4.0</span>
            <span className="h-[1px] w-8 bg-slate-200"></span>
          </div>
          <h2 className="text-5xl font-black text-slate-900 tracking-tighter mb-4">Select Authority Level</h2>
          <p className="text-slate-500 max-w-lg font-medium leading-relaxed">
            Please verify your credentials and select the appropriate terminal to access the **Academic Blockchain Network**.
          </p>
        </div>

        {/* Roles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
          <RoleCard
            title="NRA Admin"
            subtitle="Master Registry Authority. Manage institutions and global compliance."
            onClick={go('nra')}
            icon={Shield}
            color="blue"
          />
          <RoleCard
            title="Learner"
            subtitle="Personal Credit Hub. Upload certificates and track your graduation journey."
            onClick={go('learner')}
            icon={GraduationCap}
            color="indigo"
          />
          <RoleCard
            title="Institution"
            subtitle="Academic Node. Manage faculty, courses, and registered learners."
            onClick={go('institution')}
            icon={Building2}
            color="emerald"
          />
          <RoleCard
            title="Coordinator"
            subtitle="Credit Auditor. Verify academic weight and validate course completion."
            onClick={go('coordinator')}
            icon={UserCheck}
            color="purple"
          />
          <RoleCard
            title="ABC Bank"
            subtitle="Central Repository. Audit global credit circulation and eligibility."
            onClick={go('bank')}
            icon={Landmark}
            color="violet"
          />
          <RoleCard
            title="DAI Authority"
            subtitle="Graduation Terminal. Issue blockchain-verified diplomas to qualified students."
            onClick={go('dai')}
            icon={Award}
            color="amber"
          />
        </div>

        {/* System Stats Footer */}
        <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-xl flex flex-col md:flex-row justify-between items-center gap-10">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <Zap size={20} className="text-amber-500 fill-amber-500" />
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Blockchain</p>
                <p className="text-sm font-black text-slate-900 tracking-tight leading-none uppercase">Online</p>
              </div>
            </div>
            <div className="w-[1px] h-10 bg-slate-100"></div>
            <div className="flex items-center gap-3">
              <Database size={20} className="text-indigo-600" />
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Latency</p>
                <p className="text-sm font-black text-slate-900 tracking-tight leading-none uppercase">12ms</p>
              </div>
            </div>
            <div className="w-[1px] h-10 bg-slate-100"></div>
            <div className="flex items-center gap-3">
              <Globe size={20} className="text-emerald-600" />
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Region</p>
                <p className="text-sm font-black text-slate-900 tracking-tight leading-none uppercase">Global</p>
              </div>
            </div>
          </div>

          <button
            onClick={goHome}
            className="px-8 py-4 bg-slate-50 text-slate-400 hover:text-slate-900 hover:bg-slate-100 font-bold rounded-2xl transition-all border border-slate-100 flex items-center gap-3 uppercase text-xs tracking-widest"
          >
            ← System Overview
          </button>
        </div>
      </div>
    </main>
  );
}
