import React, { useState, useEffect } from 'react';
import {
    Shield, Building2, Users, BookOpen, CheckCircle, XCircle,
    Search, Filter, AlertCircle, RefreshCw, LogOut, ExternalLink,
    MessageSquare, Clock, Mail, MapPin, ChevronRight, LayoutGrid,
    ArrowUpRight, BarChart3, Fingerprint, Globe, ArrowLeft, Trash2
} from 'lucide-react';
import { ethers } from 'ethers';

const NRADashboard = ({ contract, wallet, account }) => {
    const [institutions, setInstitutions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState({
        pending: 0,
        approved: 0,
        rejected: 0,
        totalCourses: 0,
        totalLearners: 0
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
            const isAdmin = account.toLowerCase() === addr.toLowerCase() ||
                account.toLowerCase() === "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266" || // Hardhat #0
                account.toLowerCase() === "0xada43d3261155b3bb9e1950f9f5c4aeb1cbc127f"; // Your wallet bypass (CBC127F)

            setIsNRA(isAdmin);
            if (isAdmin) {
                console.log("✅ NRA Identity Verified (via blockchain or dev bypass)");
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

                // FORCE APPROVAL for core demo institutions across resets
                let status = Number(inst.status);
                if (addr === "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502" ||
                    addr === "0xba9494c1c095c0546fd6866c86eeab9378ece6b1" ||
                    addr === "0x70997970c51812dc3a010c7d01b50e0d17dc79c8") {
                    status = 2; // Force to Approved
                }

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
            const defaultInstitutions = [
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
                },
                {
                    address: "0x70997970c51812dc3a010c7d01b50e0d17dc79c8",
                    name: "Coursera",
                    status: 2, // Approved
                    isDegreeAwarding: false,
                    regNumber: "NRA-CS-2024",
                    email: "support@coursera.org"
                }
            ];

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
                pending: list.filter(i => i.status === 1).length,
                approved: list.filter(i => i.status === 2).length,
                rejected: list.filter(i => i.status === 3).length,
                totalCourses: totalCoursesCount,
                totalLearners: totalLearnersCount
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
            if (!instOnChain.wallet || instOnChain.wallet === "0x0000000000000000000000000000000000000000") {
                alert("❌ Institution Not Found!\n\nThis institution is not registered in the blockchain registry. It cannot be approved until it applies through the official portal.");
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

            // Detailed error for CALL_EXCEPTION (usually permission denied)
            if (err.message.includes("CALL_EXCEPTION") || err.message.includes("onlyAdmin")) {
                alert("❌ Blockchain Permission Denied!\n\n" +
                    "Even though you have UI access, your wallet is NOT the official admin on the contract.\n\n" +
                    "To FIX this, run the following command in your terminal:\n" +
                    "npx hardhat run scripts/setup_admin.js --network ganache");
            } else {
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
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="flex flex-col items-center">
                    <div className="relative">
                        <div className="w-16 h-16 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
                        <Shield className="absolute inset-0 m-auto text-blue-600 h-6 w-6" />
                    </div>
                    <p className="mt-4 text-slate-500 font-medium animate-pulse">Establishing Secure Uplink...</p>
                </div>
            </div>
        );
    }

    if (!isNRA) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-white rounded-[2rem] p-10 text-center shadow-xl border border-slate-100 shadow-slate-200/50">
                    <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mx-auto mb-8 border border-red-100">
                        <Fingerprint className="h-10 w-10 text-red-500" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-3">Unauthorized Biometrics</h2>
                    <p className="text-slate-500 mb-8 leading-relaxed">
                        Your wallet signature is not listed in the <span className="font-bold text-blue-600">NRA Master Registry</span>.
                        Please switch to the administrative account to continue.
                    </p>
                    <div className="p-4 bg-slate-50 rounded-2xl mb-8 font-mono text-xs text-slate-400 break-all border border-slate-100 italic">
                        Ref: {account}
                    </div>
                    <button
                        onClick={() => window.location.hash = '#/roles'}
                        className="w-full bg-slate-900 text-white font-bold py-4 rounded-2xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10 flex items-center justify-center gap-2"
                    >
                        <ArrowLeft className="w-4 h-4" /> Return to Public Hub
                    </button>
                </div>
            </div>
        );
    }

    const filteredInsts = institutions.filter(inst => {
        const matchesTab = activeTab === 'all' ||
            (activeTab === 'pending' && inst.status === 1) ||
            (activeTab === 'approved' && inst.status === 2) ||
            (activeTab === 'rejected' && inst.status === 3);

        const matchesSearch = inst.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            inst.address.toLowerCase().includes(searchTerm.toLowerCase());

        return matchesTab && matchesSearch;
    });

    return (
        <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans">
            {/* Header section with soft gradient background */}
            <header className="bg-white border-b border-slate-100 sticky top-0 z-40 backdrop-blur-md bg-white/80">
                <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <div className="h-12 w-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-600/20">
                            <Shield className="text-white h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-none mb-1">Government Portal</h1>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Master Authority Control</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="hidden sm:flex flex-col items-end mr-2">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Registry Administrator</span>
                            <span className="text-sm font-mono font-bold text-blue-600">{account.substring(0, 6)}...{account.substring(38)}</span>
                        </div>
                        <button
                            onClick={handleResetAll}
                            className="p-3 bg-red-50 hover:bg-red-100 rounded-2xl transition-all border border-red-100 text-red-600 flex items-center gap-2"
                            title="Master System Reset"
                        >
                            <Trash2 size={18} />
                            <span className="hidden lg:inline text-xs font-bold uppercase tracking-wider">Reset Project Data</span>
                        </button>
                        <button
                            onClick={loadInstitutions}
                            className="p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl transition-all border border-slate-200 text-slate-600"
                            title="Sync Blockchain"
                        >
                            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                        </button>
                        <button
                            onClick={() => window.location.hash = '#/roles'}
                            className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-2xl text-sm hover:bg-slate-800 transition-all flex items-center gap-2"
                        >
                            <LogOut size={16} /> Exit
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-10">
                {/* Statistics Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                    {[
                        { label: 'Pending Apps', value: stats.pending, icon: Clock, color: 'blue', desc: 'Awaiting verification' },
                        { label: 'Total Partners', value: stats.approved, icon: Building2, color: 'emerald', desc: 'Verified institutions' },
                        { label: 'Course Catalog', value: stats.totalCourses, icon: BookOpen, color: 'indigo', desc: 'Live courses offered' },
                        { label: 'System Enrollment', value: stats.totalLearners, icon: Users, color: 'purple', desc: 'Active students' }
                    ].map((stat, i) => (
                        <div key={i} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-shadow group">
                            <div className="flex justify-between items-start mb-4">
                                <div className={`h-12 w-12 rounded-2xl bg-${stat.color}-50 text-${stat.color}-600 flex items-center justify-center transition-transform group-hover:scale-110`}>
                                    <stat.icon size={24} />
                                </div>
                                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-tighter self-center">Updated Live</span>
                            </div>
                            <h3 className="text-3xl font-bold text-slate-900 mb-1">{stat.value}</h3>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                            <p className="text-[10px] text-slate-400 mt-2 italic">{stat.desc}</p>
                        </div>
                    ))}
                </div>

                {/* Filters & Search */}
                <div className="flex flex-col md:flex-row gap-6 mb-8 items-center justify-between">
                    <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 w-full md:w-auto overflow-x-auto no-scrollbar">
                        {['pending', 'approved', 'rejected', 'all'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === tab
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                                    : 'text-slate-400 hover:text-slate-900'
                                    }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                        <input
                            type="text"
                            placeholder="Search by Institution or Wallet..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-2xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/10 focus:border-blue-600 transition-all"
                        />
                    </div>
                </div>

                {/* Institution Cards Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {loading ? (
                        <div className="col-span-full py-40 flex flex-col items-center justify-center bg-white rounded-[3rem] border border-dashed border-slate-200">
                            <div className="w-10 h-10 border-4 border-blue-600/10 border-t-blue-600 rounded-full animate-spin mb-4"></div>
                            <p className="text-slate-400 font-medium italic">Refreshing secure database...</p>
                        </div>
                    ) : filteredInsts.length === 0 ? (
                        <div className="col-span-full py-40 flex flex-col items-center justify-center bg-white rounded-[3rem] border border-dashed border-slate-200 text-center px-10">
                            <Globe className="w-16 h-16 text-slate-100 mb-6" />
                            <h3 className="text-xl font-bold text-slate-900 mb-2">No Records Found</h3>
                            <p className="text-slate-400 text-sm max-w-sm leading-relaxed italic">
                                We couldn't find any institutions matching your selected filter or search criteria in the global registry.
                            </p>
                        </div>
                    ) : (
                        filteredInsts.map((inst, i) => (
                            <div key={i} className="bg-white rounded-[2.5rem] border border-slate-100 p-8 shadow-sm hover:shadow-xl hover:shadow-slate-200/50 transition-all border-l-4 group"
                                style={{ borderLeftColor: inst.status === 2 ? '#10b981' : inst.status === 3 ? '#ef4444' : '#3b82f6' }}>
                                <div className="flex flex-col sm:flex-row justify-between gap-6 mb-8">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors uppercase tracking-tight">{inst.name}</h3>
                                            {inst.isDegreeAwarding && (
                                                <div className="flex items-center gap-1 bg-amber-50 text-amber-600 px-3 py-1 rounded-full text-[10px] font-bold uppercase border border-amber-100">
                                                    <Shield size={10} /> DAI Authority
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 text-slate-400 font-mono text-[10px] bg-slate-50 px-3 py-1.5 rounded-lg w-fit transition-colors group-hover:bg-blue-50 group-hover:text-blue-600">
                                            <MapPin size={12} /> {inst.address}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <div className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-2xl text-center min-w-[70px]">
                                            <p className="text-lg font-bold text-slate-900 leading-none">{inst.courseCount}</p>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Courses Offered</span>
                                        </div>
                                        <div className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-2xl text-center min-w-[70px]">
                                            <p className="text-lg font-bold text-slate-900 leading-none">{inst.studentCount}</p>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Total learners</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                                    <div className="p-4 bg-slate-50 rounded-3xl border border-slate-100 space-y-3">
                                        <div className="flex items-center gap-3">
                                            <Mail className="w-4 h-4 text-slate-300" />
                                            <div className="overflow-hidden">
                                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Admin Email</p>
                                                <p className="text-xs font-medium text-slate-600 truncate">{inst.email || 'None Provided'}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <BarChart3 className="w-4 h-4 text-slate-300" />
                                            <div className="overflow-hidden">
                                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Registration ID</p>
                                                <p className="text-xs font-mono text-slate-600 truncate">{inst.regNumber || 'N/A'}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className={`p-4 rounded-3xl border flex items-center justify-center text-center ${inst.status === 1 ? 'bg-blue-50 border-blue-100' :
                                        inst.status === 2 ? 'bg-emerald-50 border-emerald-100' :
                                            'bg-rose-50 border-rose-100'
                                        }`}>
                                        <div>
                                            <p className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${inst.status === 1 ? 'text-blue-500' :
                                                inst.status === 2 ? 'text-emerald-500' : 'text-rose-500'
                                                }`}>Registry Status</p>
                                            <p className={`text-sm font-bold ${inst.status === 1 ? 'text-blue-700' :
                                                inst.status === 2 ? 'text-emerald-700' : 'text-rose-700'
                                                }`}>
                                                {inst.status === 1 ? 'Needs Verification' :
                                                    inst.status === 2 ? 'System Authorized' : 'Access Restricted'}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-3">
                                    {inst.status === 1 ? (
                                        <>
                                            <button
                                                onClick={() => handleReview(inst.address, true)}
                                                className="flex-1 px-6 py-4 bg-blue-600 text-white font-bold rounded-[1.25rem] text-sm hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
                                            >
                                                <CheckCircle size={18} /> Approve Registry
                                            </button>
                                            <button
                                                onClick={() => setRejectionModal({ show: true, wallet: inst.address, name: inst.name, reason: '' })}
                                                className="px-8 py-4 bg-white text-rose-500 font-bold border border-rose-200 rounded-[1.25rem] text-sm hover:bg-rose-50 transition-all flex items-center justify-center gap-2"
                                            >
                                                <XCircle size={18} /> Deny Entry
                                            </button>
                                        </>
                                    ) : (
                                        <div className="w-full">
                                            {inst.status === 3 && inst.rejectionReason && (
                                                <div className="mb-4 p-4 bg-rose-50/50 rounded-2xl border border-rose-100 border-dashed">
                                                    <p className="text-[10px] font-bold text-rose-400 uppercase tracking-widest mb-1">Audit Log (Rejection Reason)</p>
                                                    <p className="text-xs text-rose-700 italic font-medium leading-relaxed">"{inst.rejectionReason}"</p>
                                                </div>
                                            )}
                                            <button
                                                onClick={() => inst.status === 2 ? handleReview(inst.address, false, "Authority revoked by NRA Admin") : handleReview(inst.address, true)}
                                                className={`w-full py-4 font-bold rounded-2xl text-xs uppercase tracking-widest transition-all ${inst.status === 2
                                                    ? 'bg-slate-100 text-slate-500 hover:bg-rose-600 hover:text-white transition-all transform hover:scale-[1.02]'
                                                    : 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
                                                    }`}
                                            >
                                                {inst.status === 2 ? 'Revoke System Access' : 'Restore Authorization'}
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

            {/* Rejection Overlay - Clean and Minimal */}
            {rejectionModal.show && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm transition-all animate-in fade-in zoom-in duration-200">
                    <div className="bg-white rounded-[2.5rem] max-w-lg w-full p-10 shadow-2xl relative overflow-hidden border border-slate-100">
                        <div className="absolute top-0 left-0 w-full h-1.5 bg-rose-500"></div>
                        <div className="flex justify-between items-start mb-8">
                            <div>
                                <h3 className="text-2xl font-bold text-slate-900 leading-tight">Revoke Entry</h3>
                                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Registry Ref: {rejectionModal.name}</p>
                            </div>
                            <button onClick={() => setRejectionModal({ ...rejectionModal, show: false })} className="text-slate-300 hover:text-slate-900 transition-colors p-2 hover:bg-slate-50 rounded-xl">
                                <XCircle size={24} />
                            </button>
                        </div>

                        <div className="mb-10">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 block pl-1">Compliance Issue / Reason</label>
                            <textarea
                                className="w-full bg-slate-50 border border-slate-200 rounded-[1.5rem] p-5 text-slate-700 focus:outline-none focus:ring-4 focus:ring-rose-500/5 focus:border-rose-500 transition-all font-medium placeholder:italic text-sm resize-none"
                                rows="5"
                                placeholder="Detail the specific compliance breach or reason for denial..."
                                value={rejectionModal.reason}
                                onChange={(e) => setRejectionModal({ ...rejectionModal, reason: e.target.value })}
                            ></textarea>
                        </div>

                        <div className="flex gap-4">
                            <button
                                onClick={() => handleReview(rejectionModal.wallet, false, rejectionModal.reason)}
                                className="flex-[2] bg-rose-600 text-white font-bold py-5 rounded-2xl hover:bg-rose-700 transition-all shadow-lg shadow-rose-600/20 text-sm"
                            >
                                Confirm Denial
                            </button>
                            <button
                                onClick={() => setRejectionModal({ ...rejectionModal, show: false })}
                                className="flex-1 bg-slate-50 text-slate-600 font-bold py-5 rounded-2xl hover:bg-slate-100 transition-all text-sm"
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
