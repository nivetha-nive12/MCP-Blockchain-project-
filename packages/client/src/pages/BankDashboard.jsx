
import React, { useState, useEffect } from 'react';
import {
    Landmark, Users, Search, Award, ShieldCheck, RefreshCw,
    ArrowLeft, BarChart3, Fingerprint, Database, Eye, X,
    TrendingUp, Shield, MapPin, Calendar, CheckCircle, ExternalLink,
    PieChart, Activity, Globe, Zap, FileText, UserCircle, ShieldAlert,
    Building2, BookOpen, GraduationCap, Medal, Star, LogOut
} from 'lucide-react';
import { ethers } from 'ethers';

// ── Smart Branch Classifier ──────────────────────────────────────────────────
const CIVIL_KEYWORDS = ['fluid mechanics', 'highway', 'coastal', 'water supply', 'water resource', 'structural analysis', 'foundation engineering', 'geotechnical', 'soil mechanics', 'transportation engineering', 'environmental engineering', 'construction', 'urban planning', 'surveying', 'earthquake', 'reinforced concrete', 'bridge', 'road', 'hydraulics', 'sanitation', 'irrigation', 'dam'];
const CS_KEYWORDS = ['data science', 'artificial intelligence', 'machine learning', 'deep learning', 'operating system', 'theory of computation', 'toc', 'computer network', 'database', 'software engineering', 'web development', 'programming', 'algorithm', 'data structure', 'computer architecture', 'compiler', 'cybersecurity', 'cloud computing', 'blockchain', 'networking', 'python', 'java', 'c++', 'javascript', 'object oriented', 'computer graphics'];
const DOMAIN_NAMES = ['general', 'engineering', 'commerce', 'science', 'arts', 'management', ''];

const inferBranchFromCourse = (courseName, storedDomain, storedBranch) => {
    const sb = (storedBranch || '').trim();
    if (sb && !DOMAIN_NAMES.includes(sb.toLowerCase())) return { domain: storedDomain || 'Engineering', branch: sb };
    const lower = (courseName || '').toLowerCase();
    if (CIVIL_KEYWORDS.some(kw => lower.includes(kw))) return { domain: 'Engineering', branch: 'Civil' };
    if (CS_KEYWORDS.some(kw => lower.includes(kw))) return { domain: 'Engineering', branch: 'Computer Science' };
    const enggWords = ['engineering', 'mechanics', 'design', 'systems', 'analysis', 'materials', 'heat', 'thermo', 'statics', 'dynamics'];
    if (enggWords.some(kw => lower.includes(kw))) return { domain: 'Engineering', branch: 'Civil' };
    return { domain: storedDomain || 'Engineering', branch: 'General' };
};

const BankDashboard = ({ contract, wallet, account, connect }) => {
    const [learners, setLearners] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [userRole, setUserRole] = useState(null);
    const [stats, setStats] = useState({ totalLearners: 0, totalCredits: 0, distinctUniversities: 0, systemHistory: 0 });
    const [mounting, setMounting] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => setMounting(false), 800);
        return () => clearTimeout(timer);
    }, [account]);

    useEffect(() => {
        if (contract && wallet && account) {
            verifyAccess();

            // LIVE UPDATES: Refresh registry when new credits are assigned on-chain or locally
            const update = () => loadAllData();

            // Listen for NEW credits being assigned
            contract.on("CreditAssigned", update);
            contract.on("CertificateVerified", update);

            // Listen for local changes (from coordinator approvals in other tabs)
            window.addEventListener('storage', update);

            return () => {
                contract.off("CreditAssigned", update);
                contract.off("CertificateVerified", update);
                window.removeEventListener('storage', update);
            };
        } else if (!mounting) {
            setUserRole(null);
            setLoading(false);
        }
    }, [contract, wallet, account, mounting]);

    const verifyAccess = async () => {
        const addr = (account || "").toLowerCase();

        // ── 0. IDENTITY OVERRIDE (EXEMPT LEARNER) ────────────────────────
        // This specific learner is exempt from all administrative restrictions (per user request)
        const EXEMPT_LEARNER = "0x0DFa1AD417Db48EF5C3846459E93f1898238215D".toLowerCase();
        if (addr === EXEMPT_LEARNER) {
            setUserRole('learner');
            await loadAllData('learner');
            return;
        }

        // ── 1. EXPLICIT GOVERNANCE RESTRICTION (USER REQUESTED) ──────────
        // Identities that are strictly forbidden from the ABC Portfolio Registry
        const FORBIDDEN = [
            "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502", // Anna University
            "0xada43d3261155b3bb9e1950f9f5c4aeb1cbc127f", // NRA (Master Demo Portal)
            "0x8cA24e2AD06e098292E1446553E4F2882d18289c", // Explicitly Restricted Account 1
            "0x4Ae4Ba20FA932D194aeD20caBC18dc08A12b850b", // Explicitly Restricted Account 2
            "0xBA9494C1C095C0546FD6866C86Eeab9378EcE6b1"  // Explicitly Restricted Account 3
        ].map(a => a.toLowerCase());

        try {
            // Check contract for the current NRA Administrator Node
            const chainNra = await contract.nraAdmin();
            if (addr === chainNra.toLowerCase()) {
                console.warn("⛔ NRA Administrator restricted from ABC Registry View.");
                setUserRole('unauthorized');
                return;
            }
        } catch (e) { }

        if (FORBIDDEN.includes(addr)) {
            console.warn("⛔ ACCESS DENIED: High-Level Role Restricted (Anna University / NRA Master Demo).");
            setUserRole('unauthorized');
            return;
        }

        // ── 2. COORDINATOR ACCESS BLOCK (Civil / Computer CS / etc) ───────
        try {
            const coord = await contract.coordinators(addr);
            if (coord.isActive) {
                // Deny all specific branch coordinators (Computer Science, Civil, general, etc)
                console.warn(`⛔ ACCESS DENIED: ${coord.assignedBranch || 'Course'} Coordinator Restricted.`);
                setUserRole('unauthorized');
                return;
            }
        } catch (e) { }

        // ── 3. AUTHORITY HANDSHAKE (Only Master Portfolio Admin) ──────────
        // Only the specific Master Degree Awarding Institution / Bank is permitted
        const MASTER_PORTFOLIO_ADMIN = "0x58546635a1adf3695006a3a5a6a5fee0b5ae3149".toLowerCase();

        if (addr === MASTER_PORTFOLIO_ADMIN) {
            setUserRole('authority');
            await loadAllData('authority');
            return;
        }

        // ── 4. LEARNER HANDSHAKE (Personal Credit Passbook) ───────────────
        let isLearner = false;
        try {
            const learner = await contract.learners(addr);
            if (learner.isRegistered) isLearner = true;
        } catch (e) { }

        // Local Sync Persistence (NEP 2020 Compliance)
        if (!isLearner) {
            const profile = localStorage.getItem(`learner_profile_${addr}`);
            const certs = localStorage.getItem(`learner_certs_${addr}`);
            const regFlag = localStorage.getItem(`learner_permanently_registered_${addr}`);
            if (profile || certs || regFlag) isLearner = true;
        }

        // ── 5. FINAL SECURITY BOUNDARY ────────────────────────────────────
        if (isLearner) {
            setUserRole('learner');
            await loadAllData('learner');
        } else {
            console.warn("⛔ SECURE ACCESS VIOLATION: Role Mismatch for Private Registry.");
            setUserRole('unauthorized');
        }
    };

    const loadAllData = async (activeRole) => {
        const role = activeRole || userRole;
        try {
            setLoading(true);
            const [addrs] = await contract.getAllLearners();
            let discoverable = new Set((addrs || []).map(a => a.toLowerCase()));
            const globalLeg = JSON.parse(localStorage.getItem('global_certificates_registry') || '[]');
            globalLeg.forEach(c => { if (c.learnerWallet) discoverable.add(c.learnerWallet.toLowerCase()); });
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.startsWith('learner_profile_')) discoverable.add(k.replace('learner_profile_', '').toLowerCase());
            }

            // FILTER: If not an authority, only discover YOURSELF
            if (role === 'learner') {
                const myAddr = account.toLowerCase();
                discoverable = new Set(Array.from(discoverable).filter(a => a === myAddr));
            }

            const formatted = [];
            const unis = new Set();
            let totalSysCredits = 0;

            for (const addr of Array.from(discoverable)) {
                if (!addr.startsWith('0x')) continue;
                const lower = addr.toLowerCase();
                let chainCerts = [];
                let chainData = null;
                try {
                    chainCerts = await contract.getLearnerCertificates(addr);
                    chainData = await contract.learners(addr);
                } catch (e) { }

                const certMap = new Map();
                // Add chain certs (Verified/Credited Only)
                chainCerts.filter(c => Number(c.status) === 3).forEach(c => {
                    const { domain, branch } = inferBranchFromCourse(c.courseName, c.domain, c.branch);
                    unis.add(c.institutionName);
                    certMap.set((c.ipfs || c.ipfsHash || c.courseName).toLowerCase(), {
                        id: c.ipfs || c.ipfsHash || c.courseName,
                        course: c.courseName,
                        institution: c.institutionName,
                        credits: Number(c.creditsAssigned),
                        domain,
                        branch
                    });
                });

                // Add local certs (Approved/Verified fallback)
                const local = JSON.parse(localStorage.getItem(`learner_certs_${lower}`) || '[]');
                local.filter(c => c.statusIdx >= 3 || (c.status && c.status.toLowerCase() === 'credited')).forEach(c => {
                    const { domain, branch } = inferBranchFromCourse(c.course, c.domain, c.branch);
                    const instName = c.institution || c.institutionName;
                    if (instName) unis.add(instName);

                    const k = (c.ipfs || c.ipfsHash || c.course).toLowerCase();
                    if (!certMap.has(k)) {
                        certMap.set(k, {
                            id: k,
                            course: c.course,
                            institution: instName || "Registered Institution",
                            credits: Number(c.credits),
                            domain,
                            branch
                        });
                    }
                });

                // --- Structural Breakdown (Domain -> Branch -> Course) ---
                const domainTree = {};
                const branchCredits = {};
                const domainCredits = {};

                certMap.forEach(cert => {
                    if (cert.branch === 'General') return;

                    // Domain Breakdown
                    if (!domainTree[cert.domain]) domainTree[cert.domain] = {};
                    domainCredits[cert.domain] = (domainCredits[cert.domain] || 0) + cert.credits;

                    // Branch Breakdown
                    if (!domainTree[cert.domain][cert.branch]) domainTree[cert.domain][cert.branch] = [];
                    domainTree[cert.domain][cert.branch].push(cert);
                    branchCredits[cert.branch] = (branchCredits[cert.branch] || 0) + cert.credits;
                });

                const total = Object.values(branchCredits).reduce((a, b) => a + b, 0);
                totalSysCredits += total;

                if (total > 0 || (chainData && chainData.isRegistered)) {
                    formatted.push({
                        address: lower,
                        abcId: generateAbcId(lower),
                        name: chainData?.name || JSON.parse(localStorage.getItem(`learner_profile_${lower}`) || '{}').name || 'Learner ' + lower.slice(2, 6).toUpperCase(),
                        totalCredits: total,
                        branchCredits,
                        domainCredits,
                        domainTree, // Full course list + universities
                        diplomaIssued: chainData?.diplomaIssued || false,
                    });
                }
            }

            formatted.sort((a, b) => b.totalCredits - a.totalCredits);
            setLearners(formatted);
            setStats({
                totalLearners: formatted.length,
                totalCredits: totalSysCredits,
                distinctUniversities: unis.size,
                systemHistory: globalLeg.length
            });
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };

    const generateAbcId = (addr) => {
        if (!addr) return "0000 0000 0000";
        let hash = 0; for (let i = 0; i < addr.length; i++) { hash = ((hash << 5) - hash) + addr.charCodeAt(i); hash |= 0; }
        const abs = Math.abs(hash).toString();
        const base = addr.replace('0x', '').slice(0, 10);
        const combined = (parseInt(base, 16).toString() + abs).slice(0, 12).padStart(12, '0');
        return combined.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');
    };

    if (mounting || (loading && !userRole)) return (
        <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center font-sans">
            <div className="relative w-16 h-16 mb-8">
                <div className="absolute inset-0 border-2 border-emerald-500/20 rounded-full"></div>
                <div className="absolute inset-0 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                <Landmark size={24} className="absolute inset-0 m-auto text-emerald-500" />
            </div>
            <p className="text-[10px] font-bold uppercase text-slate-500 tracking-[0.3em] animate-pulse">Establishing Secure Handshake</p>
        </div>
    );

    if (userRole === 'unauthorized') {
        return (
            <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6 font-sans">
                <div className="bg-[#0F172A] p-12 rounded-[2.5rem] border border-white/5 max-w-md w-full text-center relative z-10 shadow-2xl">
                    <div className="w-16 h-16 bg-rose-500/10 rounded-2xl flex items-center justify-center mx-auto mb-8 border border-rose-500/20 shadow-lg">
                        <ShieldAlert size={32} className="text-rose-500" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-4 uppercase tracking-tight">Access Restricted</h2>
                    <p className="text-slate-400 mb-10 text-sm px-6 leading-relaxed opacity-80 italic">
                        This registry node is reserved for authorized administrative entities and verified learners.
                    </p>
                    <button
                        onClick={() => window.location.hash = '#/roles'}
                        className="w-full py-5 bg-white text-[#020617] font-bold rounded-2xl uppercase text-[10px] tracking-[0.2em] hover:bg-slate-200 transition-all duration-300 active:scale-95 flex items-center justify-center gap-3"
                    >
                        <LogOut size={16} />
                        EXIT PORTAL
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#020617] text-slate-200 pb-20 font-sans selection:bg-emerald-500/30">
            {/* ── Professional Navigation ────────────────────────────────────────────────── */}
            <nav className="bg-[#0F172A]/90 backdrop-blur-xl border-b border-white/5 sticky top-0 z-50 px-12 h-20 flex items-center justify-between shadow-2xl">
                <div className="flex items-center gap-5 group">
                    <div className="w-10 h-10 bg-emerald-600/20 text-emerald-400 rounded-xl flex items-center justify-center shadow-lg border border-emerald-500/20 group-hover:scale-105 transition-all duration-500">
                        <Landmark size={20} />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-white tracking-tight leading-none mb-1">
                            {userRole === 'authority' ? "Credit Registry" : "ABC Passbook"}
                        </h1>
                        <p className="text-[8px] font-black text-emerald-500/60 uppercase tracking-[0.2em] italic">
                            Academic Bank of Credits
                        </p>
                    </div>
                </div>

                <div className="flex gap-6 items-center">
                    <div className="relative w-72 group/search">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within/search:text-emerald-400 transition-colors" size={14} />
                        <input
                            type="text"
                            placeholder="Lookup Identity..."
                            className="w-full pl-10 pr-6 py-2.5 bg-[#1E293B]/50 border border-white/5 rounded-xl text-xs font-bold text-white focus:border-emerald-500/40 outline-none transition-all placeholder:text-slate-600"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="flex items-center gap-3">
                        <button onClick={() => loadAllData()} className="p-2.5 bg-emerald-500/10 text-emerald-500 rounded-xl hover:bg-emerald-500 hover:text-white transition-all border border-emerald-500/10 group">
                            <Database size={16} className={loading ? "animate-spin" : "group-hover:rotate-12 transition-transform"} />
                        </button>
                        <button onClick={() => window.location.hash = '#/roles'} className="p-2.5 bg-rose-500/10 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all border border-rose-500/10 flex items-center gap-2 font-bold text-[10px] tracking-widest uppercase">
                            <LogOut size={16} />
                            EXIT
                        </button>
                    </div>
                </div>
            </nav>

            {/* ── Refined Statistics (Conditional for DAI only) ────────────────────────────────── */}
            {userRole === 'authority' && (
                <div className="max-w-7xl mx-auto px-12 pt-12">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                        {[
                            { label: 'Registered Learners', value: stats.totalLearners, icon: <Users size={16} />, theme: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/10' },
                            { label: 'Total ABC Credits', value: stats.totalCredits, icon: <Activity size={16} />, theme: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/10' },
                            { label: 'Verified institutions', value: stats.distinctUniversities, icon: <Building2 size={16} />, theme: 'bg-blue-500/10 text-blue-500 border-blue-500/10' },
                            { label: 'Registry Entries', value: stats.systemHistory, icon: <FileText size={16} />, theme: 'bg-amber-500/10 text-amber-500 border-amber-500/10' },
                        ].map((s, i) => (
                            <div key={i} className="bg-[#0F172A]/50 backdrop-blur-sm rounded-[1.5rem] p-5 border border-white/5 shadow-xl flex items-center gap-4 group hover:bg-[#0F172A] hover:border-white/10 transition-all duration-500">
                                <div className={`w-10 h-10 rounded-lg ${s.theme} flex items-center justify-center border group-hover:scale-105 transition-transform duration-500`}>
                                    {s.icon}
                                </div>
                                <div>
                                    <p className="text-xl font-bold text-white leading-none mb-1 tracking-tighter">{s.value}</p>
                                    <p className="text-[7px] font-black text-slate-500 uppercase tracking-[0.2em]">{s.label}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ── Elegant Registry Cards ─────────────────────────────────────────────── */}
            <div className={`max-w-7xl mx-auto px-10 ${userRole === 'authority' ? 'pb-20' : 'pt-16'}`}>
                {learners.filter(l => (l.name || "").toLowerCase().includes(searchTerm.toLowerCase()) || l.abcId.includes(searchTerm)).map((l, i) => (
                    <div key={i} className="bg-[#0F172A] rounded-[3rem] border border-white/5 shadow-2xl overflow-hidden group/card hover:border-emerald-500/20 transition-all relative">
                        {/* Card Decoration */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-[100px] -mr-32 -mt-32"></div>

                        <div className="px-10 py-6 border-b border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 bg-white/[0.01] relative z-10">
                            <div className="flex items-center gap-5">
                                <div className="w-12 h-12 bg-[#161e2e] rounded-xl flex items-center justify-center text-emerald-500 border border-white/5 group-hover/card:scale-105 transition-all duration-500 shadow-xl">
                                    <UserCircle size={28} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-white mb-1.5 tracking-tight group-hover/card:text-emerald-400 transition-colors uppercase italic">{l.name}</h2>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <span className="text-[8px] font-black text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/10 font-mono tracking-wider">ABC_{l.abcId.replace(/\s/g, '')}</span>
                                        {l.diplomaIssued && (
                                            <span className="text-[7px] font-black bg-emerald-500/20 text-emerald-400 px-2 py-1 border border-emerald-500/10 rounded-lg uppercase tracking-[0.2em] flex items-center gap-1.5">
                                                <Award size={10} /> DEGREE_GRIP_AUTH
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="text-center md:text-right border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-8">
                                <p className="text-[8px] font-bold text-slate-500 uppercase tracking-[0.3em] mb-1 px-1">Total ABC Liquidity</p>
                                <div className="flex items-end gap-2 justify-center md:justify-end">
                                    <span className="text-4xl font-bold text-white leading-none tracking-tighter">{l.totalCredits}</span>
                                    <span className="text-sm font-bold text-emerald-500 uppercase italic mb-0.5 tracking-tight">ABCs</span>
                                </div>
                            </div>
                        </div>

                        <div className="p-12 relative z-10">
                            {/* Component Breakdown */}
                            <div className="mb-12">
                                <div className="flex items-center gap-4 mb-8">
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.4em] italic opacity-60">Verified Branch Breakdown</p>
                                    <div className="h-px flex-1 bg-white/10"></div>
                                </div>
                                <div className="flex flex-wrap gap-4">
                                    {Object.entries(l.branchCredits).map(([branch, credits]) => (
                                        <div key={branch} className="px-8 py-6 bg-[#1E293B]/50 border border-white/5 rounded-2xl flex flex-col items-center hover:border-emerald-500/20 transition-all">
                                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-2 font-mono">{branch}</span>
                                            <span className="text-3xl font-bold text-white leading-none">{credits}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Registry Ledger */}
                            <div className="space-y-10">
                                {Object.entries(l.domainTree).map(([domain, branches], di) => (
                                    <div key={di} className="bg-white/[0.02] rounded-[2.5rem] border border-white/5 p-10">
                                        <div className="flex items-center justify-between mb-10 pb-6 border-b border-white/5">
                                            <div className="flex items-center gap-4">
                                                <div className="w-1.5 h-8 bg-emerald-500 rounded-full shadow-lg shadow-emerald-500/40"></div>
                                                <h3 className="text-2xl font-bold text-white">{domain} <span className="text-slate-500 text-lg ml-2 font-normal italic">Portfolio</span></h3>
                                            </div>
                                            <div className="flex items-end gap-2">
                                                <span className="text-4xl font-bold text-white leading-none">{l.domainCredits[domain]}</span>
                                                <span className="text-sm font-bold text-emerald-500 uppercase mb-1">Total</span>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                            {Object.entries(branches).map(([branch, courses], bi) => (
                                                <div key={bi} className="bg-[#1E293B]/30 rounded-[2rem] border border-white/5 overflow-hidden">
                                                    <div className="px-8 py-5 bg-black/20 border-b border-white/5 flex justify-between items-center">
                                                        <div className="flex items-center gap-3">
                                                            <BookOpen size={16} className="text-indigo-400 opacity-70" />
                                                            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{branch}</span>
                                                        </div>
                                                        <span className="text-[10px] font-bold text-white bg-indigo-500/20 px-3 py-1 rounded-lg">
                                                            {courses.reduce((s, c) => s + c.credits, 0)} ABCS
                                                        </span>
                                                    </div>
                                                    <div className="divide-y divide-white/5">
                                                        {courses.map((course, ci) => (
                                                            <div key={ci} className="px-8 py-6 flex justify-between items-center hover:bg-white/[0.02] transition-all group/course">
                                                                <div className="flex items-center gap-6">
                                                                    <div className="w-12 h-12 bg-black/20 rounded-xl flex items-center justify-center text-slate-600 border border-white/5 group-hover/course:bg-emerald-500 group-hover/course:text-white transition-all transform group-hover/course:scale-105 shadow-lg">
                                                                        <Activity size={20} />
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-lg font-bold text-white tracking-tight mb-1 group-hover/course:text-emerald-400 transition-colors">{course.course}</p>
                                                                        <div className="flex items-center gap-2 opacity-50">
                                                                            <Building2 size={12} />
                                                                            <p className="text-[10px] font-bold uppercase tracking-widest truncate max-w-[200px]">{course.institution}</p>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="flex items-center gap-6">
                                                                    <div className="text-right">
                                                                        <span className="text-3xl font-bold text-white leading-none">{course.credits}</span>
                                                                        <p className="text-[9px] font-bold text-emerald-500 uppercase tracking-tighter mt-1">Verified</p>
                                                                    </div>
                                                                    <div className="w-10 h-10 bg-emerald-500/10 text-emerald-500 rounded-xl flex items-center justify-center border border-emerald-500/20 shadow-sm">
                                                                        <CheckCircle size={18} />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}

                {learners.length === 0 && !loading && (
                    <div className="py-40 text-center bg-[#0F172A] rounded-[3rem] border border-dashed border-white/10">
                        <Activity size={48} className="text-slate-700 mx-auto mb-8 animate-pulse" />
                        <p className="text-slate-500 font-bold uppercase tracking-[0.3em] text-xl italic px-12 leading-relaxed">
                            No active credit synchronization detected.
                        </p>
                    </div>
                )}
            </div>

            {/* ── Discrete Connection Status ────────────────────────────────────────── */}
            <div className="fixed bottom-8 right-8 z-[100]">
                <div className="flex items-center gap-4 bg-[#0F172A] text-white px-6 py-4 rounded-2xl shadow-2xl border border-white/10 backdrop-blur-xl">
                    <div className="relative flex items-center justify-center">
                        <div className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping opacity-50 absolute"></div>
                        <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full relative"></div>
                    </div>
                    <div>
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white block">ABC Registry Node</span>
                        <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500 block opacity-80">{account ? account.slice(0, 16).toUpperCase() + "..." : "OFFLINE"}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BankDashboard;
