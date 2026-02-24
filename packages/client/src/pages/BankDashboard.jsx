
import React, { useState, useEffect } from 'react';
import {
    Landmark, Users, Search, Award, ShieldCheck, RefreshCw,
    ArrowLeft, BarChart3, Fingerprint, Database, Eye, X,
    TrendingUp, Shield, MapPin, Calendar, CheckCircle, ExternalLink,
    PieChart, Activity, Globe, Zap, FileText, UserCircle, ShieldAlert,
    Building2, BookOpen, GraduationCap
} from 'lucide-react';
import { ethers } from 'ethers';

const BankDashboard = ({ contract, wallet, account, connect }) => {
    const [learners, setLearners] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [userRole, setUserRole] = useState(null); // 'admin', 'institution', 'learner', or 'unauthorized'
    const [myData, setMyData] = useState(null);
    const [stats, setStats] = useState({
        totalLearners: 0,
        totalCreditsInSystem: 0,
        eligibleForDiploma: 0,
        diplomasIssued: 0
    });
    const [lastSyncTime, setLastSyncTime] = useState(new Date().toLocaleTimeString());
    const [learnerBreakdowns, setLearnerBreakdowns] = useState({}); // { address: courses[] }
    const [mounting, setMounting] = useState(true);

    useEffect(() => {
        // Safe-sync mounting state with App connection to prevent rapid UI flickering
        const timer = setTimeout(() => setMounting(false), 800);
        return () => clearTimeout(timer);
    }, [account]);

    useEffect(() => {
        if (contract && wallet && account) {
            verifyAccess();

            // LIVE BLOCKCHAIN LISTENERS: Auto-update when system state changes
            const handleUpdate = () => {
                console.log("Blockchain event detected. Refreshing registry...");
                loadAllDataForAuthority();
            };

            // Listen for any event that might change learner data
            contract.on("LearnerRegistered", handleUpdate);
            contract.on("CertificateUploaded", handleUpdate);
            contract.on("CreditAssigned", handleUpdate);

            return () => {
                contract.off("LearnerRegistered", handleUpdate);
                contract.off("CertificateUploaded", handleUpdate);
                contract.off("CreditAssigned", handleUpdate);
            };
        } else if (!mounting) {
            setUserRole(null);
            setLoading(false);
        }
    }, [contract, wallet, account, mounting]);

    const verifyAccess = async () => {
        try {
            setLoading(true);
            const addr = account.toLowerCase();
            const nraAddr = (await contract.nraAdmin()).toLowerCase();

            // MASTER DAI LIST: Authorized authorities allowed to see the Registry
            const MASTER_DAI_LIST = [
                "0x58546635a1adf3695006a3a5A6a5FEe0B5aE3149"  // New Degree Awarding Wallet
            ].map(a => a.toLowerCase());

            // MASTER BLOCKLIST: Authorities strictly forbidden from the passbook portal
            const MASTER_BLOCKLIST = [
                "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502", // Old Anna Univ
                nraAddr,                                     // NRA Admin
                "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266", // Hardhat 0
                "0xada43d3261155b3bb9e1950f9f5c4aeb1cbc127f"  // Master Dev (CBC127F)
            ].map(a => a.toLowerCase());

            // 1. DAI AUTHORITY ACCESS: Grant access to the authorized Registry view
            if (MASTER_DAI_LIST.includes(addr)) {
                console.log("DAI Authority Detected. Opening Registry...");
                setUserRole('institution');
                await loadAllDataForAuthority();
                return;
            }

            // 2. HARD BLOCKADE: Deny access to blocklisted authorities or generic institutions
            const inst = await contract.institutions(account);
            if (MASTER_BLOCKLIST.includes(addr) || (inst.name && inst.name !== "")) {
                console.log("Authority Node Blocked/Restricted.");
                setUserRole('unauthorized');
                return;
            }

            // 3. REGISTERED LEARNER ACCESS (Personal Passbook)
            const learner = await contract.learners(account);
            if (learner.isRegistered) {
                setUserRole('learner');
                setMyData({
                    name: learner.name,
                    credits: Number(learner.totalCredits),
                    abcId: generateAbcId(account)
                });
                await fetchLearnerCredits(account);
                return;
            }

            // 4. FINAL SECURITY CATCH
            setUserRole('unauthorized');

        } catch (err) {
            console.error("Access verification failed:", err);
            setUserRole('unauthorized');
        } finally {
            setLoading(false);
        }
    };

    const loadAllDataForAuthority = async () => {
        try {
            setLoading(true);
            let blockchainAddrs = [];

            // 1. Discovery: Check Blockchain first
            try {
                const [addrs] = await contract.getAllLearners();
                blockchainAddrs = addrs || [];
            } catch (e) { console.warn("Registry scan using Local Persistence fallback."); }

            // 2. Discovery: Rely strictly on official Blockchain Registry
            // We no longer scan local storage for discovery to prevent 'ghost' or unregistered users.
            const allKnownAddresses = new Set(blockchainAddrs.map(a => a.toLowerCase()));

            const discoveryList = Array.from(allKnownAddresses);
            const breakdowns = {};
            const formattedLearners = [];

            // 3. Deep Retrieval: Merge "Other Dashboard" (Local) with Chain
            for (const addr of discoveryList) {
                const lowerAddr = addr.toLowerCase();
                let chainCerts = [];
                let chainData = null;

                try {
                    chainCerts = await contract.getLearnerCertificates(addr);
                    chainData = await contract.learners(addr);
                } catch (e) { }

                // STRICT FILTER: Only show learners officially registered on the blockchain
                if (!chainData || !chainData.isRegistered) continue;

                let localCerts = [];
                let localName = "";
                try {
                    const certCache = localStorage.getItem(`learner_certs_${lowerAddr}`);
                    const profileCache = localStorage.getItem(`learner_profile_${lowerAddr}`);

                    if (certCache) {
                        localCerts = JSON.parse(certCache).map(c => ({
                            id: c.id,
                            course: c.course || c.courseName,
                            institution: c.institution || c.institutionName,
                            credits: Number(c.credits) || Number(c.creditsAssigned) || 0,
                            status: (c.statusIdx === 4 || c.status === "Credits Assigned" || c.status === "Verified") ? 3 : 0
                        }));
                    }
                    if (profileCache) {
                        localName = JSON.parse(profileCache).name;
                    }
                } catch (e) { }

                // Merge: Authority Status 3 = "Approved"
                const mergedCerts = [...chainCerts.map(c => ({
                    id: Number(c.id),
                    course: c.courseName,
                    institution: c.institutionName,
                    credits: Number(c.creditsAssigned),
                    status: Number(c.status)
                }))];

                const chainIds = new Set(mergedCerts.map(c => c.id));
                localCerts.forEach(lc => {
                    if (!chainIds.has(lc.id)) mergedCerts.push(lc);
                });

                const finalApproved = mergedCerts.filter(c => c.status === 3 || c.credits > 0);
                breakdowns[lowerAddr] = finalApproved;
                const totalCredits = finalApproved.reduce((sum, c) => sum + (c.credits || 0), 0);

                if (totalCredits > 0 || (chainData.isRegistered && Number(chainData.totalCredits) > 0)) {
                    formattedLearners.push({
                        address: lowerAddr,
                        abcId: generateAbcId(lowerAddr),
                        name: chainData.name || localName || "Learner " + lowerAddr.slice(2, 6).toUpperCase(),
                        credits: Number(chainData.totalCredits) || totalCredits,
                        isRegistered: true
                    });
                }
            }

            // Sort by Credits DESC
            formattedLearners.sort((a, b) => b.credits - a.credits);

            setLearners(formattedLearners);
            setLearnerBreakdowns(breakdowns);

            const sysTotal = formattedLearners.reduce((acc, curr) => acc + curr.credits, 0);
            setStats({
                totalLearners: formattedLearners.length,
                totalCreditsInSystem: sysTotal,
                eligibleForDiploma: formattedLearners.filter(l => l.credits >= 18).length,
                diplomasIssued: 0
            });
            setLastSyncTime(new Date().toLocaleTimeString());

        } catch (err) {
            console.error("Master Sync failed:", err);
        } finally {
            setLoading(false);
        }
    };

    const fetchLearnerCredits = async (addr) => {
        try {
            setLoading(true);
            const lowerAddr = addr.toLowerCase();
            const certs = await contract.getLearnerCertificates(addr);
            const chainApproved = certs
                .filter(c => Number(c.status) === 3)
                .map(c => ({
                    id: Number(c.id),
                    course: c.courseName,
                    institution: c.institutionName,
                    credits: Number(c.creditsAssigned)
                }));

            let localApproved = [];
            try {
                const cached = localStorage.getItem(`learner_certs_${lowerAddr}`);
                if (cached) {
                    localApproved = JSON.parse(cached)
                        .filter(c => c.statusIdx === 4 || c.status === "Credits Assigned" || c.status === "Verified")
                        .map(c => ({
                            id: c.id,
                            course: c.course,
                            institution: c.institution,
                            credits: Number(c.credits)
                        }));
                }
            } catch (e) { }

            const merged = [...chainApproved];
            const chainIds = new Set(merged.map(c => c.id));
            localApproved.forEach(la => {
                if (!chainIds.has(la.id)) merged.push(la);
            });

            setLearnerBreakdowns(prev => ({ ...prev, [lowerAddr]: merged }));
        } catch (err) {
            console.error("Detail fetch failed:", err);
        } finally {
            setLoading(false);
        }
    };

    const generateAbcId = (addr) => {
        if (!addr) return "0000 0000 0000";
        let hash = 0;
        for (let i = 0; i < addr.length; i++) {
            hash = ((hash << 5) - hash) + addr.charCodeAt(i);
            hash |= 0;
        }
        const absHash = Math.abs(hash).toString();
        const base = addr.replace('0x', '').slice(0, 10);
        const numericBase = parseInt(base, 16).toString();
        const combined = (numericBase + absHash).slice(0, 12).padStart(12, '0');
        return combined.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');
    };

    const filteredLearners = learners.filter(l =>
        (l.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (l.abcId || "").replace(/\s/g, '').includes(searchTerm.replace(/\s/g, ''))
    );

    if (mounting || (loading && !userRole)) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
                    <p className="text-slate-500 font-bold animate-pulse text-sm uppercase tracking-widest">Verifying Authority Node...</p>
                </div>
            </div>
        );
    }

    if (!account || !contract) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-white rounded-[3rem] p-12 text-center shadow-2xl border border-slate-100">
                    <Landmark size={48} className="text-indigo-600 mx-auto mb-6" />
                    <h2 className="text-2xl font-black text-slate-900 mb-4 uppercase">ABC Secure Node</h2>
                    <p className="text-slate-500 mb-10 text-sm italic">Ministry of Education • Academic Bank of Credits</p>
                    <button
                        onClick={connect}
                        className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
                    >
                        <RefreshCw size={18} /> Initiate Connection
                    </button>
                    <button onClick={() => window.location.hash = '#/roles'} className="w-full mt-4 text-slate-400 font-bold text-xs uppercase pt-4 border-t border-slate-50">Return to Hub</button>
                </div>
            </div>
        );
    }

    if (userRole === 'unauthorized') {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
                <div className="bg-white p-16 rounded-[4rem] shadow-2xl border border-rose-100 max-w-lg">
                    <ShieldAlert size={64} className="text-rose-500 mx-auto mb-8" />
                    <h2 className="text-3xl font-black text-slate-900 mb-4 uppercase">Authority Restricted</h2>
                    <p className="text-slate-500 mb-10 font-semibold italic text-lg">"Your identity is not recognized as a Registered Learner or a Degree Awarding Authority."</p>
                    <button onClick={() => window.location.hash = '#/roles'} className="w-full py-5 bg-slate-900 text-white font-black rounded-2xl uppercase text-[10px] tracking-widest">Back to Roles</button>
                </div>
            </div>
        );
    }

    if (!userRole) return null;

    return (
        <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-indigo-100 pb-20">
            {/* Header */}
            <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 px-10 h-24 flex items-center justify-between">
                <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-indigo-600 rounded-3xl flex items-center justify-center shadow-xl shadow-indigo-100 text-white">
                        <Landmark size={28} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-slate-900 tracking-tighter uppercase leading-none mb-1">Academic Bank of Credits</h1>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 italic">
                            Protocol Access: {userRole ? userRole.toUpperCase() : "AUTHENTICATING..."}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <button onClick={loadAllDataForAuthority} className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl hover:bg-indigo-100 transition-all border border-indigo-100" title="Force Audit Sync">
                        <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
                    </button>
                    <button onClick={() => window.location.hash = '#/roles'} className="p-3 bg-slate-100 text-slate-500 hover:text-indigo-600 rounded-2xl transition-all border border-slate-100">
                        <ArrowLeft size={20} />
                    </button>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-10 py-12">
                {userRole === 'learner' ? (
                    <div className="animate-in fade-in slide-in-from-bottom-6 duration-700">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                            <div className="space-y-10">
                                <div className="bg-slate-900 rounded-[3.5rem] p-10 text-white shadow-2xl relative overflow-hidden">
                                    <UserCircle size={48} className="text-indigo-400 mb-8" />
                                    <h3 className="text-3xl font-black uppercase tracking-tight">{myData?.name}</h3>
                                    <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-[0.3em] mb-10 italic font-mono">ABC Holder</p>
                                    <div className="bg-white/5 rounded-3xl p-6 border border-white/10">
                                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Auth ID</p>
                                        <p className="text-2xl font-black font-mono tracking-widest text-white">{myData?.abcId}</p>
                                    </div>
                                </div>
                                <div className="bg-white rounded-[3rem] p-8 border border-slate-100 shadow-sm">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 border-b border-slate-50 pb-4 italic">Accumulated Balance</p>
                                    <div className="flex items-end gap-2 text-indigo-600">
                                        <span className="text-6xl font-black text-slate-900">{myData?.credits}</span>
                                        <span className="text-sm font-black uppercase italic mb-3">ABCs</span>
                                    </div>
                                </div>
                            </div>
                            <div className="lg:col-span-2">
                                <div className="bg-white rounded-[4rem] border border-slate-200 shadow-2xl p-10 min-h-full">
                                    <div className="flex items-center justify-between mb-10">
                                        <h3 className="text-2xl font-black text-slate-900 uppercase flex items-center gap-4">
                                            <BookOpen size={30} className="text-indigo-600" /> Credit Passbook
                                        </h3>
                                        {loading && <RefreshCw size={20} className="animate-spin text-indigo-400" />}
                                    </div>
                                    <div className="space-y-4">
                                        {(learnerBreakdowns[account.toLowerCase()] || []).length === 0 ? <p className="text-center py-20 text-slate-300 font-black italic">No verified records found in registry.</p> : learnerBreakdowns[account.toLowerCase()].map(c => (
                                            <div key={c.id} className="p-8 bg-slate-50 border border-slate-100 rounded-[2.5rem] flex justify-between items-center group hover:bg-white transition-all border-l-8 border-l-indigo-600">
                                                <div>
                                                    <h4 className="text-xl font-black text-slate-900 uppercase group-hover:text-indigo-600 transition-colors">{c.course}</h4>
                                                    <p className="text-[10px] font-black text-slate-400 uppercase mt-2 italic"><MapPin size={12} className="inline mr-1" /> {c.institution}</p>
                                                </div>
                                                <div className="text-right">
                                                    <span className="text-3xl font-black text-slate-900">{c.credits}</span>
                                                    <p className="text-[9px] font-black text-indigo-400 uppercase italic">Credits</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                        <div className="mb-12 flex justify-between items-end">
                            <div>
                                <div className="flex items-center gap-3 mb-4">
                                    <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-4 py-1.5 rounded-full uppercase tracking-widest border border-emerald-100 flex items-center gap-2">
                                        <GraduationCap size={14} /> Authority Audit terminal
                                    </span>
                                </div>
                                <h1 className="text-5xl font-black text-slate-900 tracking-tighter uppercase">Stakeholder Credit Registry</h1>
                                <p className="text-slate-400 font-semibold text-lg italic mt-2">Authenticated view of all learner ABC IDs, accumulated credits, and course-wise history.</p>
                            </div>
                            <div className="relative w-80">
                                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                                <input type="text" placeholder="Identity filter..." className="w-full pl-14 pr-6 py-5 bg-white border border-slate-200 rounded-3xl text-sm font-bold shadow-sm focus:ring-4 focus:ring-indigo-50 transition-all" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                            </div>
                        </div>

                        <div className="space-y-10">
                            {loading && filteredLearners.length === 0 ? (
                                <div className="py-40 flex flex-col items-center justify-center bg-white rounded-[4rem] border border-dashed border-slate-200">
                                    <div className="w-16 h-16 border-4 border-indigo-600/10 border-t-indigo-600 rounded-full animate-spin mb-6"></div>
                                    <p className="text-slate-400 font-black uppercase tracking-widest text-sm italic">Auditing Master Registry...</p>
                                </div>
                            ) : filteredLearners.length === 0 ? (
                                <div className="py-40 text-center text-slate-200 font-black italic">Registry is currently empty or no matches found.</div>
                            ) : filteredLearners.map((l, i) => (
                                <div key={i} className="bg-white rounded-[4rem] border border-slate-200 shadow-2xl overflow-hidden hover:border-indigo-100 transition-all group">
                                    <div className="px-12 py-10 border-b border-slate-100 flex justify-between items-center bg-slate-50/20">
                                        <div className="flex items-center gap-8">
                                            <div className="w-20 h-20 bg-indigo-600 rounded-[2.5rem] flex items-center justify-center text-white shadow-2xl">
                                                <UserCircle size={42} />
                                            </div>
                                            <div>
                                                <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">{l.name}</h2>
                                                <div className="flex items-center gap-4 mt-2">
                                                    <span className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.2em] bg-indigo-50 px-3 py-1 rounded-lg">ID: {l.abcId}</span>
                                                    {l.credits >= 18 && <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg uppercase tracking-widest border border-emerald-100 flex items-center gap-1"><Shield size={10} /> Eligible for Degree</span>}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right pr-6">
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 italic">Consolidated Aggregate</p>
                                            <div className="flex items-end gap-2 justify-end">
                                                <span className="text-5xl font-black text-slate-900 leading-none">{l.credits}</span>
                                                <span className="text-sm font-black text-indigo-500 uppercase italic mb-1">ABCs</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-12 bg-white">
                                        <h4 className="text-[10px] font-black text-slate-300 uppercase tracking-[0.4em] mb-8 pl-4 border-l-4 border-slate-100">Institutional Audit Trace</h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {(learnerBreakdowns[l.address] || []).length === 0 ? (
                                                <div className="col-span-2 py-10 bg-slate-50 border border-dashed border-slate-100 rounded-[3rem] text-center italic text-slate-300 font-bold text-sm">
                                                    Zero course records found for this identity in the audit terminal.
                                                </div>
                                            ) : learnerBreakdowns[l.address].map((c, ci) => (
                                                <div key={ci} className="p-8 bg-slate-50 border border-slate-100 rounded-[3rem] flex justify-between items-center group/item hover:bg-white hover:shadow-xl transition-all border-l-4 border-l-indigo-600/30">
                                                    <div className="flex items-center gap-5">
                                                        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-slate-200 group-hover/item:text-indigo-400 transition-all"><Building2 size={24} /></div>
                                                        <div>
                                                            <p className="text-lg font-black text-slate-900 uppercase tracking-tight leading-tight mb-1">{c.course}</p>
                                                            <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">
                                                                <MapPin size={10} className="text-indigo-300" /> {c.institution}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-3xl font-black text-slate-900 leading-none">{c.credits}</span>
                                                        <p className="text-[9px] font-black text-indigo-400 uppercase italic">Credits</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </main>

            <footer className="max-w-7xl mx-auto px-10 pt-20 border-t border-slate-200 flex justify-between items-center opacity-30">
                <p className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2 italic"><ShieldCheck size={14} /> NEP 2020 Academic Authority Terminal</p>
                <div className="text-xs font-black text-slate-500 uppercase tracking-widest italic">Node Status: {loading ? "SYNCING..." : "CONNECTED"}</div>
            </footer>
        </div>
    );
};

export default BankDashboard;
