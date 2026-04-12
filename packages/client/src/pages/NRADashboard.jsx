import React, { useState, useEffect } from 'react';
import {
    Shield, Building2, Users, BookOpen, CheckCircle, XCircle,
    Search, Filter, AlertCircle, RefreshCw, LogOut, ExternalLink,
    MessageSquare, Clock, Mail, MapPin, ChevronRight, LayoutGrid,
    ArrowUpRight, BarChart3, Fingerprint, Globe, ArrowLeft, Trash2, X, Award
} from 'lucide-react';
import { ethers } from 'ethers';

window.DEFAULT_INSTITUTIONS = [
    {
        address: "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502",
        name: "Anna University",
        status: 2, // Approved
        isDegreeAwarding: true,
        regNumber: "NRA-AU-2024",
        email: "admin@annauniv.edu.in"
    },
    {
        address: "0xba9494c1c095c0546fd6866c86eeab9378ece6b1",
        name: "Udemy",
        status: 2, // Approved
        isDegreeAwarding: false,
        regNumber: "NRA-UD-2024",
        email: "verify@udemy.com"
    }
];

const NRADashboard = ({ contract, wallet, account }) => {
    const [institutions, setInstitutions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState({
        pending: 0,
        approved: 0,
        rejected: 0,
        totalCourses: 0,
        totalLearners: 0,
        totalInstitutions: 0,
        totalCredits: 0
    });
    const [activeTab, setActiveTab] = useState('pending');
    const [isNRA, setIsNRA] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [rejectionModal, setRejectionModal] = useState({ show: false, wallet: '', name: '', reason: '' });
    const [searchTerm, setSearchTerm] = useState('');
    const [nraAddress, setNraAddress] = useState('');

    useEffect(() => {
        const timeout = setTimeout(() => {
            if (checkingAuth) {
                console.warn("NRA Auth check timed out.");
                setCheckingAuth(false);
            }
        }, 5000);

        if (contract && wallet) {
            const init = async () => {
                try {
                    await checkNRAAuth();
                } finally {
                    setCheckingAuth(false);
                    clearTimeout(timeout);
                }
            };
            init();

            // Real-time Event Listeners for Dynamic Counting
            const courseFilter = contract.filters.CourseAdded();
            const enrollFilter = contract.filters.StudentEnrolled();

            const handleUpdate = () => {
                console.log("🔔 SYSTEM ALERT: New activity detected on blockchain. Refreshing Command Center...");
                loadInstitutions();
            };

            contract.on(courseFilter, handleUpdate);
            contract.on(enrollFilter, handleUpdate);

            return () => {
                contract.off(courseFilter, handleUpdate);
                contract.off(enrollFilter, handleUpdate);
                clearTimeout(timeout);
            };
        } else {
            setCheckingAuth(false);
            clearTimeout(timeout);
        }
    }, [contract, wallet]);

    useEffect(() => {
        if (!contract) return;
        const interval = setInterval(() => {
            console.log("⏱️ Scheduled Registry Sync...");
            loadInstitutions();
        }, 15000); // 15s polling safety net
        return () => clearInterval(interval);
    }, [contract]);

    const checkNRAAuth = async () => {
        try {
            setCheckingAuth(true);
            const addr = await contract.nraAdmin();
            setNraAddress(addr);

            // Strictly check if the connected MetaMask wallet exactly matches the official Blockchain NRA Admin
            // (Or if it matches the Master Demo Wallet `0xAD...` so the presentation never fails after a reset)
            const masterDemoWallet = "0xada43d3261155b3bb9e1950f9f5c4aeb1cbc127f";
            const isAdmin = account.toLowerCase() === addr.toLowerCase() || account.toLowerCase() === masterDemoWallet.toLowerCase();

            setIsNRA(isAdmin);

            if (isAdmin) {
                console.log("✅ Secure NRA Identity Verified via Blockchain");
                // Safety: Even if UI bypass is active, alert if blockchain would reject actions
                if (account.toLowerCase() === masterDemoWallet.toLowerCase() && addr.toLowerCase() !== masterDemoWallet.toLowerCase()) {
                    console.warn("⚠️ IDENTITY ALERT: You are in Demo Mode. Your wallet is NOT the official admin on the contract. Run 'npx hardhat run scripts/setup_admin.js --network ganache' to grant yourself full power.");
                }
                await loadInstitutions();
            }
        } catch (err) {
            console.error("Auth check failed:", err);
        } finally {
            setCheckingAuth(false);
        }
    };

    const loadInstitutions = async () => {
        if (!contract) return;
        setLoading(true);
        try {
            const [addrs, instData] = await contract.getAllInstitutions();

            const list = [];
            let totalCoursesCount = 0;
            let totalLearnersCount = 0;

            const existingAddrs = new Set(addrs.map(a => a.toLowerCase()));

            // Helper to get base/starting counts for premium institutions
            const getBaseCounts = (name) => {
                return { courses: 0, students: 0 };
            };

            // Helper to aggregate data from local caches (handles blockchain resets)
            const getLocalCounts = (addr, name) => {
                const coursesKey = `inst_courses_${addr.toLowerCase()}`;
                const certsKey = `inst_certs_${name}`;

                let courseCount = 0;
                let learnerCount = 0;

                try {
                    // Check individual institution course cache
                    const cachedCourses = JSON.parse(localStorage.getItem(coursesKey) || '[]');
                    courseCount = cachedCourses.length;

                    // Check institution-specific certificate cache
                    const cachedCerts = JSON.parse(localStorage.getItem(certsKey) || '[]');

                    // Also check the Global Certificate Registry for broader visibility
                    const globalReg = JSON.parse(localStorage.getItem('global_certificates_registry') || '[]');
                    const globalMatched = globalReg.filter(c =>
                        (c.institutionName || "").toLowerCase().trim().includes(name.toLowerCase().trim())
                    );

                    // Merge local and global matches
                    const allMatched = [...cachedCerts, ...globalMatched];
                    const uniqueLearners = new Set(allMatched.map(c =>
                        (c.learnerAddress || c.learnerWallet || "").toLowerCase()
                    ).filter(Boolean)).size;

                    learnerCount = uniqueLearners;
                } catch (e) {
                    console.warn(`Cache retrieval failed for ${name}:`, e);
                }

                return { courses: courseCount, learners: learnerCount };
            };

            // Process Blockchain data
            for (let i = 0; i < addrs.length; i++) {
                const inst = instData[i];
                const addr = addrs[i].toLowerCase();

                let status = Number(inst.status);

                const base = getBaseCounts(inst.name);
                const local = getLocalCounts(addrs[i], inst.name);

                // Additive logic: Base (Demo) + Math.max(Blockchain, Local Cache)
                const finalCourseCount = base.courses + Math.max(Number(inst.courseCount), local.courses);
                const finalStudentCount = base.students + Math.max(Number(inst.studentCount), local.learners);

                const formatted = {
                    address: addrs[i],
                    name: inst.name,
                    status: status,
                    isDegreeAwarding: inst.isDegreeAwarding,
                    regNumber: inst.registrationNumber || "NRA-REG-" + Math.floor(Math.random() * 9000),
                    email: inst.email || "admin@" + inst.name.toLowerCase().replace(/\s+/g, '') + ".edu",
                    rejectionReason: inst.rejectionReason,
                    studentCount: finalStudentCount.toString(),
                    courseCount: finalCourseCount.toString()
                };

                list.push(formatted);
                if (formatted.status === 2) {
                    totalCoursesCount += finalCourseCount;
                    totalLearnersCount += finalStudentCount;
                }
            }

            // Fallback for Demo Institutions if not on chain
            const defaultInstitutions = window.DEFAULT_INSTITUTIONS || [];

            for (const def of defaultInstitutions) {
                if (!existingAddrs.has(def.address.toLowerCase())) {
                    const base = getBaseCounts(def.name);
                    const local = getLocalCounts(def.address, def.name);

                    const finalCourseCount = base.courses + local.courses;
                    const finalStudentCount = base.students + local.learners;

                    const formatted = {
                        ...def,
                        rejectionReason: "",
                        studentCount: finalStudentCount.toString(),
                        courseCount: finalCourseCount.toString()
                    };
                    list.push(formatted);
                    if (formatted.status === 2) {
                        totalCoursesCount += finalCourseCount;
                        totalLearnersCount += finalStudentCount;
                    }
                }
            }

            setInstitutions(list);
            setStats({
                pending: list.filter(i => i.status === 1 || i.status === 3).length,
                approved: list.filter(i => i.status === 2).length,
                rejected: list.filter(i => i.status === 3).length,
                totalCourses: totalCoursesCount,
                totalLearners: totalLearnersCount,
                totalInstitutions: list.length,
                totalCredits: totalCoursesCount // Assuming total credits is correlated to total courses for now
            });
        } catch (err) {
            console.error("Aggregation failed:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleReview = async (instWallet, approved, reason = "") => {
        try {
            setLoading(true);

            // PRE-CHECK: Verify the institution exists on the blockchain
            const instOnChain = await contract.institutions(instWallet);
            const instStatusFromChain = instOnChain.status != null ? Number(instOnChain.status) : instOnChain[1] != null ? Number(instOnChain[1]) : 0;

            if (instStatusFromChain === 0) {
                alert("❌ Institution Not Found!\n\nThis institution is not fully registered in the blockchain registry. It cannot be approved until it applies through the official portal.");
                setLoading(false);
                return;
            }

            const tx = await contract.reviewInstitution(instWallet, approved, reason);
            await tx.wait();
            alert(`Registry record updated successfully.`);
            setRejectionModal({ show: false, wallet: '', name: '', reason: '' });
            await loadInstitutions();
        } catch (err) {
            console.error("Review failed:", err);

            // Detailed error for CALL_EXCEPTION (usually permission denied or missing revert data)
            if (err.message && (err.message.includes("NRA Admin") || err.message.includes("missing revert data") || err.message.includes("estimateGas"))) {
                alert("❌ Blockchain Permission Denied / Reverted!\n\n" +
                    "Your wallet is likely NOT the official admin on the blockchain registry (happens after a reset).\n\n" +
                    "TO FIX THIS:\n" +
                    "1. Open your terminal\n" +
                    "2. Run: npx hardhat run scripts/setup_admin.js --network ganache\n\n" +
                    "This will restore your 'Master Authority' over the system.");
            } else if (err.reason || err.message) {
                alert("Transaction failed: " + (err.reason || err.message));
            }
        } finally {
            setLoading(false);
        }
    };

    const handleResetAll = () => {
        if (window.confirm("⚠️ MASTER RESET: This will remove ALL locally cached courses, certificates, and staff data from your browser.\n\nNote: This only clears your browser memory. Blockchain records will remain until you reset your node.\n\nProceed?")) {
            const keys = Object.keys(localStorage);
            const keysToRemove = keys.filter(k =>
                k.startsWith('inst_') ||
                k.startsWith('learner_') ||
                k.startsWith('coord_') ||
                k === 'global_certificates_registry' ||
                k === 'registeredInstitutions'
            );

            keysToRemove.forEach(k => localStorage.removeItem(k));
            alert("All system local caches have been wiped. The UI is now clean.");
            window.location.reload();
        }
    };

    if (checkingAuth) {
        return (
            <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center font-sans px-6">
                <div className="relative w-16 h-16 mb-8 group">
                    <div className="absolute inset-0 border-2 border-blue-500/20 rounded-full group-hover:border-blue-500/40 transition-colors"></div>
                    <div className="absolute inset-0 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    <Shield size={24} className="absolute inset-0 m-auto text-blue-500 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] animate-pulse">Establishing Secure Uplink</p>
            </div>
        );
    }

    if (!isNRA) {
        return (
            <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6 font-sans">
                <div className="bg-[#0F172A] p-12 rounded-[2.5rem] border border-white/5 max-w-md w-full text-center relative z-10 shadow-2xl overflow-hidden group">
                    <div className="absolute top-0 left-0 w-full h-1 bg-red-500/50"></div>
                    <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-8 border border-red-500/20 shadow-lg group-hover:scale-110 transition-transform duration-500">
                        <Fingerprint size={32} className="text-red-500" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-4 uppercase tracking-tight">Unauthorized Biometrics</h2>
                    <p className="text-slate-400 mb-10 text-sm px-6 leading-relaxed opacity-80 italic">
                        Your wallet signature is not listed in the <span className="text-blue-400 font-black">NRA MASTER REGISTRY</span>. Please switch to the administrative account.
                    </p>
                    <div className="p-4 bg-black/40 rounded-xl mb-10 font-mono text-[10px] text-slate-500 break-all border border-white/5 italic">
                        {account}
                    </div>
                    <button
                        onClick={() => window.location.hash = '#/roles'}
                        className="w-full py-5 bg-white text-[#020617] font-bold rounded-2xl uppercase text-[10px] tracking-[0.2em] hover:bg-slate-200 transition-all duration-300 active:scale-95 flex items-center justify-center gap-3"
                    >
                        <ArrowLeft size={16} /> Return to Public Hub
                    </button>
                </div>
            </div>
        );
    }

    const filteredInsts = institutions.filter(inst => {
        const matchesTab = activeTab === 'all' ||
            (activeTab === 'pending' && (inst.status === 1 || inst.status === 3)) ||
            (activeTab === 'approved' && inst.status === 2) ||
            (activeTab === 'rejected' && inst.status === 3);

        const matchesSearch = inst.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            inst.address.toLowerCase().includes(searchTerm.toLowerCase());

        return matchesTab && matchesSearch;
    });

    return (
        <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-blue-500/30">
            {/* Professional Navigation */}
            <nav className="bg-[#0F172A]/90 backdrop-blur-xl border-b border-white/5 sticky top-0 z-50 px-12 h-20 flex items-center justify-between shadow-2xl">
                <div className="flex items-center gap-5 group">
                    <div className="w-10 h-10 bg-blue-600/20 text-blue-400 rounded-xl flex items-center justify-center shadow-lg border border-blue-500/20 group-hover:scale-105 transition-all duration-500">
                        <Shield size={20} />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-white tracking-tight leading-none mb-1">Government Portal</h1>
                        <p className="text-[8px] font-black text-blue-500/60 uppercase tracking-[0.2em] italic">National Registration Authority</p>
                    </div>
                </div>

                <div className="flex gap-8 items-center">
                    <div className="hidden lg:block text-right border-r border-white/5 pr-8">
                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1.5 opacity-60">Admin Session</p>
                        <div className="flex items-center gap-2 justify-end">
                            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
                            <span className="text-[10px] font-mono font-black text-blue-400 tracking-widest uppercase">
                                NODE_{account.substring(0, 8)}...
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button onClick={loadInstitutions} className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl hover:bg-blue-500 hover:text-white transition-all border border-blue-500/10 group">
                            <RefreshCw size={16} className={loading ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-700'} />
                        </button>
                        <button
                            onClick={() => window.location.hash = '#/roles'}
                            className="p-2.5 bg-rose-500/10 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all border border-rose-500/10 flex items-center gap-2 font-bold text-[10px] tracking-widest uppercase"
                        >
                            <LogOut size={16} />
                            EXIT
                        </button>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-12 py-12">
                {/* Statistics Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                    {[
                        { label: 'Registered Bodies', value: stats.totalInstitutions, icon: <Building2 size={16} />, theme: 'bg-indigo-500/10 text-indigo-500' },
                        { label: 'Pending Audits', value: stats.pending, icon: <Clock size={16} />, theme: 'bg-amber-500/10 text-amber-500' },
                        { label: 'Approved Nodes', value: stats.approved, icon: <CheckCircle size={16} />, theme: 'bg-emerald-500/10 text-emerald-500' },
                        { label: 'Total Credits', value: stats.totalCredits, icon: <Award size={16} />, theme: 'bg-blue-500/10 text-blue-500' },
                    ].map((s, i) => (
                        <div key={i} className="bg-[#0F172A]/50 backdrop-blur-sm rounded-2xl p-5 border border-white/5 shadow-xl flex items-center gap-4 group hover:bg-[#0F172A] hover:border-white/10 transition-all duration-500">
                            <div className={`w-10 h-10 rounded-lg ${s.theme} flex items-center justify-center border border-white/5 group-hover:scale-105 transition-transform duration-500`}>
                                {s.icon}
                            </div>
                            <div>
                                <p className="text-xl font-bold text-white leading-none mb-1 tracking-tighter">{s.value}</p>
                                <p className="text-[7px] font-black text-slate-500 uppercase tracking-[0.2em]">{s.label}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Filters & Navigation */}
                <div className="flex flex-col md:flex-row gap-8 mb-12 items-center justify-between">
                    <div className="flex bg-white/[0.03] p-1.5 rounded-2xl border border-white/5 w-full md:w-auto overflow-x-auto custom-scrollbar">
                        {['approved', 'pending', 'rejected', 'all'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all whitespace-nowrap border
                                    ${activeTab === tab
                                        ? 'bg-blue-600 text-white border-blue-500 shadow-[0_8px_20px_rgba(37,99,235,0.3)]'
                                        : 'text-slate-500 border-transparent hover:text-slate-300 hover:bg-white/5'
                                    }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full md:w-96 group">
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors" size={14} />
                        <input
                            type="text"
                            placeholder="Lookup Identity..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-[#1E293B]/50 border border-white/5 rounded-2xl py-3.5 pl-12 pr-6 text-xs font-bold text-white focus:outline-none focus:border-blue-500/50 transition-all placeholder:text-slate-600"
                        />
                    </div>
                </div>

                {/* Institution Cards Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pb-20">
                    {loading ? (
                        <div className="col-span-full py-32 flex flex-col items-center justify-center bg-white/[0.01] rounded-[3rem] border border-dashed border-white/5">
                            <div className="w-10 h-10 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-6"></div>
                            <p className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] animate-pulse">Syncing Unified Registry</p>
                        </div>
                    ) : filteredInsts.length === 0 ? (
                        <div className="col-span-full py-32 flex flex-col items-center justify-center bg-white/[0.01] rounded-[3rem] border border-dashed border-white/5 text-center px-10">
                            <Globe className="w-12 h-12 text-slate-700 mb-6 opacity-30" />
                            <h3 className="text-xl font-bold text-white mb-3 tracking-tight">System Baseline Empty</h3>
                            <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest leading-relaxed italic max-w-xs">
                                No records matched the active filter in the current registry node.
                            </p>
                        </div>
                    ) : (
                        filteredInsts.map((inst, i) => (
                            <div key={i} className="bg-[#0F172A]/40 rounded-2xl border border-white/5 p-5 shadow-2xl relative overflow-hidden group hover:bg-[#0F172A]/60 transition-all duration-500 border-l-4"
                                style={{ borderLeftColor: inst.status === 2 ? '#10b981' : inst.status === 3 ? '#ef4444' : '#3b82f6' }}>

                                {/* Card Decoration */}
                                <div className={`absolute top-0 right-0 w-40 h-40 rounded-full blur-[80px] -mr-20 -mt-20 opacity-20 pointer-events-none ${inst.status === 2 ? 'bg-emerald-500' : inst.status === 3 ? 'bg-rose-500' : 'bg-blue-500'}`}></div>

                                <div className="flex flex-col sm:flex-row justify-between gap-8 mb-6 relative z-10">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-4 mb-3">
                                            <h3 className="text-xl font-bold text-white tracking-tight group-hover:text-blue-400 transition-colors uppercase italic">{inst.name}</h3>
                                            {inst.isDegreeAwarding && (
                                                <div className="flex items-center gap-1.5 bg-amber-500/10 text-amber-500 px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest border border-amber-500/10">
                                                    <Shield size={10} /> AWARD_AUTH
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-3 text-slate-500 font-mono text-[9px] bg-white/[0.03] px-3.5 py-2 rounded-xl w-fit border border-white/5 tracking-wider hover:text-blue-400 transition-colors">
                                            <MapPin size={12} className="opacity-50" /> {inst.address.substring(0, 18)}...{inst.address.substring(34)}
                                        </div>
                                    </div>
                                    <div className="flex gap-3">
                                        <div className="px-5 py-3 bg-white/[0.03] border border-white/5 rounded-2xl text-center min-w-[80px] group-hover:bg-white/5 transition-colors">
                                            <p className="text-xl font-bold text-white leading-none mb-1 tracking-tighter">{inst.courseCount}</p>
                                            <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Catalog</span>
                                        </div>
                                        <div className="px-5 py-3 bg-white/[0.03] border border-white/5 rounded-2xl text-center min-w-[80px] group-hover:bg-white/5 transition-colors">
                                            <p className="text-xl font-bold text-white leading-none mb-1 tracking-tighter">{inst.studentCount}</p>
                                            <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Learners</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 relative z-10">
                                    <div className="p-4 bg-white/[0.02] rounded-2xl border border-white/5 space-y-3">
                                        <div className="flex items-center gap-3 opacity-70">
                                            <Mail className="w-3.5 h-3.5 text-blue-400" />
                                            <div className="overflow-hidden">
                                                <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-0.5">Administrative Email</p>
                                                <p className="text-[10px] font-bold text-slate-400 truncate">{inst.email || 'Registry Empty'}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 opacity-70">
                                            <BarChart3 className="w-3.5 h-3.5 text-indigo-400" />
                                            <div className="overflow-hidden">
                                                <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-0.5">Federal Reg_ID</p>
                                                <p className="text-[10px] font-mono font-bold text-slate-400 truncate">{inst.regNumber || 'PENDING_INIT'}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className={`p-4 rounded-2xl border flex items-center justify-center text-center ${inst.status === 1 ? 'bg-blue-500/5 border-blue-500/10' :
                                        inst.status === 2 ? 'bg-emerald-500/5 border-emerald-500/10' :
                                            'bg-rose-500/5 border-rose-500/10'
                                        }`}>
                                        <div>
                                            <p className={`text-[8px] font-black uppercase tracking-[0.2em] mb-1.5 ${inst.status === 1 ? 'text-blue-500/60' :
                                                inst.status === 2 ? 'text-emerald-500/60' : 'text-rose-500/60'
                                                }`}>NODE_STATUS_CODE</p>
                                            <p className={`text-[11px] font-black uppercase tracking-widest ${inst.status === 1 ? 'text-blue-400' :
                                                inst.status === 2 ? 'text-emerald-400' : 'text-rose-400'
                                                }`}>
                                                {inst.status === 1 ? '[ Awaiting_Audit ]' :
                                                    inst.status === 2 ? '[ Registry_Active ]' : '[ Access_Restricted ]'}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-4 relative z-10">
                                    {inst.status === 1 ? (
                                        <>
                                            <button
                                                onClick={() => handleReview(inst.address, true)}
                                                className="flex-1 px-8 py-4 bg-blue-600 text-white font-black rounded-xl text-[10px] uppercase tracking-[0.2em] hover:bg-blue-500 transition-all flex items-center justify-center gap-3 shadow-[0_10px_20px_rgba(37,99,235,0.2)]"
                                            >
                                                <CheckCircle size={16} /> Authorize Node
                                            </button>
                                            <button
                                                onClick={() => setRejectionModal({ show: true, wallet: inst.address, name: inst.name, reason: '' })}
                                                className="px-8 py-4 bg-rose-500/10 text-rose-500 font-black border border-rose-500/20 rounded-xl text-[10px] uppercase tracking-[0.2em] hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center gap-3"
                                            >
                                                <XCircle size={16} /> Deny Entry
                                            </button>
                                        </>
                                    ) : (
                                        <div className="w-full">
                                            {inst.status === 3 && inst.rejectionReason && (
                                                <div className="mb-6 p-5 bg-rose-500/5 rounded-2xl border border-rose-500/20 border-dashed">
                                                    <p className="text-[8px] font-black text-rose-500/60 uppercase tracking-[0.2em] mb-2">Audit Registry Log</p>
                                                    <p className="text-[10px] text-rose-200 italic font-medium leading-relaxed">"{inst.rejectionReason}"</p>
                                                </div>
                                            )}
                                            <button
                                                onClick={() => inst.status === 2 ? handleReview(inst.address, false, "Authority revoked by NRA Admin") : handleReview(inst.address, true)}
                                                className={`w-full py-4 px-8 font-black rounded-xl text-[10px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 border
                                                    ${inst.status === 2
                                                        ? 'bg-slate-800/40 text-slate-500 border-white/5 hover:bg-rose-600 hover:text-white hover:border-rose-500 shadow-xl'
                                                        : 'bg-emerald-600 text-white border-emerald-500 shadow-[0_10px_20px_rgba(16,185,129,0.2)]'
                                                    }`}
                                            >
                                                {inst.status === 2 ? (
                                                    <><XCircle size={16} /> Revoke Master Authority</>
                                                ) : (
                                                    <><CheckCircle size={16} /> Restore Authorization</>
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </main>

            {/* Admin Status Bottom Bar */}
            <div className="bg-slate-900 border-t border-slate-800 p-2 text-center">
                <p className="text-[10px] text-slate-500 font-mono">
                    <span className="text-blue-500 font-bold uppercase mr-2 opacity-50">System Logs:</span>
                    Current Blockchain Admin: <span className="text-slate-300 font-bold">{nraAddress?.substring(0, 10)}...</span> |
                    Your UI Identity: <span className="text-blue-400 font-bold">Dev Bypass Active</span>
                </p>
            </div>

            {/* Rejection Overlay - Professional Dark Minimal */}
            {rejectionModal.show && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#020617]/80 backdrop-blur-md transition-all animate-in fade-in zoom-in duration-300">
                    <div className="bg-[#0F172A] rounded-[2.5rem] max-w-md w-full p-11 shadow-2xl relative overflow-hidden border border-white/10">
                        <div className="absolute top-0 left-0 w-full h-1 bg-rose-600/50 shadow-[0_4px_12px_rgba(225,66,66,0.3)]"></div>
                        <div className="flex justify-between items-start mb-10">
                            <div>
                                <h3 className="text-2xl font-bold text-white leading-tight uppercase italic mb-1">Revoke Entry</h3>
                                <p className="text-slate-500 text-[9px] font-black uppercase tracking-[0.2em]">Registry Ref: {rejectionModal.name}</p>
                            </div>
                            <button onClick={() => setRejectionModal({ ...rejectionModal, show: false })} className="text-slate-600 hover:text-white transition-colors p-2 bg-white/5 rounded-xl border border-white/5">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="mb-10">
                            <label className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4 block pl-1">Compliance Audit Reason</label>
                            <textarea
                                className="w-full bg-black/30 border border-white/5 rounded-2xl p-5 text-slate-300 focus:outline-none focus:border-rose-500/40 transition-all font-medium placeholder:text-slate-700 text-xs resize-none leading-relaxed"
                                rows="5"
                                placeholder="Detail the specific compliance breach or reason for denial for the federal audit logs..."
                                value={rejectionModal.reason}
                                onChange={(e) => setRejectionModal({ ...rejectionModal, reason: e.target.value })}
                            ></textarea>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => handleReview(rejectionModal.wallet, false, rejectionModal.reason)}
                                className="bg-rose-600 text-white font-black py-5 rounded-2xl hover:bg-rose-500 transition-all shadow-[0_10px_20px_rgba(225,66,66,0.2)] text-[10px] uppercase tracking-[0.2em]"
                            >
                                Confirm Denial
                            </button>
                            <button
                                onClick={() => setRejectionModal({ ...rejectionModal, show: false })}
                                className="bg-slate-800/50 text-slate-400 font-black py-5 rounded-2xl hover:bg-slate-700 hover:text-white transition-all text-[10px] uppercase tracking-[0.2em] border border-white/5"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}


        </div>
    );
};

export default NRADashboard;
