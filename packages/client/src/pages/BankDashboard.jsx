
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

            // Fetch state for checks
            let nraAddr = "";
            let inst = { name: "" };
            let learner = { isRegistered: false };

            try {
                nraAddr = (await contract.nraAdmin()).toLowerCase();
                inst = await contract.institutions(account);
                learner = await contract.learners(account);
            } catch (e) {
                console.warn("Blockchain sync lagging. Proceeding with Local Persistence verification...");
            }

            // MASTER DAI LIST: Authorized authorities allowed to see the Registry
            const MASTER_DAI_LIST = [
                "0x58546635a1adf3695006a3a5a6a5fee0b5ae3149"  // New Degree Awarding Wallet
            ].map(a => a.toLowerCase());

            // 1. DAI AUTHORITY IMMUTABLE ACCESS: Always allow entry for master audit wallets
            if (MASTER_DAI_LIST.includes(addr)) {
                console.log("DAI Authority Verified via Immutable Registry. Opening Audit Terminal...");
                setUserRole('institution');
                await loadAllDataForAuthority();
                return;
            }

            // 2. HARD BLOCKADE: Deny access to everyone else (Learners, generic institutions, NRA Admin, etc.)
            console.log("Authority Node Blocked/Restricted.");
            setUserRole('unauthorized');

        } catch (err) {
            console.error("Critical Security Sync failed:", err);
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

            // 2. Discovery: Blockchain + Global Audit Registry + Local Profiles
            const discoverable = new Set(blockchainAddrs.map(a => a.toLowerCase()));

            // Aggressive Recovery: Scan Global Ledger for historical approvals
            try {
                const globalLedger = JSON.parse(localStorage.getItem('global_certificates_registry') || '[]');
                globalLedger.forEach(item => {
                    if (item.learnerWallet) discoverable.add(item.learnerWallet.toLowerCase());
                });
            } catch (e) { }

            // Aggressive Recovery: Scan all local storage for valid student profiles
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith('learner_profile_')) {
                    const addr = key.replace('learner_profile_', '').toLowerCase();
                    if (addr.startsWith('0x')) discoverable.add(addr);
                }
            }

            const discoveryList = Array.from(discoverable);
            const breakdowns = {};
            const formattedLearners = [];

            // 3. Deep Retrieval: Merge "Other Dashboard" (Local) with Chain
            const masterGlobalLedger = JSON.parse(localStorage.getItem('global_certificates_registry') || '[]');

            for (const addr of discoveryList) {
                const lowerAddr = addr.toLowerCase();
                let chainCerts = [];
                let chainData = null;

                try {
                    chainCerts = await contract.getLearnerCertificates(addr);
                    chainData = await contract.learners(addr);
                } catch (e) { }

                let localCerts = [];
                let localName = "";
                try {
                    const profileCache = localStorage.getItem(`learner_profile_${lowerAddr}`);
                    if (profileCache) localName = JSON.parse(profileCache).name;

                    const cachedCerts = localStorage.getItem(`learner_certs_${lowerAddr}`);
                    if (cachedCerts) {
                        localCerts = JSON.parse(cachedCerts)
                            .filter(c => (c.statusIdx === 4 || c.status === "Credits Assigned" || c.status === "Verified" || c.status === "Credited") && Number(c.credits) > 0)
                            .map(c => ({
                                id: c.id,
                                course: c.course || c.courseName,
                                institution: c.institution || c.institutionName,
                                credits: Number(c.credits),
                                status: 3,
                                domain: c.domain || "General"
                            }));
                    }
                } catch (e) { }

                // Merge: Authority Status 3 = "Approved"
                const mergedCerts = [...chainCerts.map(c => ({
                    id: Number(c.id),
                    course: c.courseName,
                    institution: c.institutionName,
                    credits: Number(c.creditsAssigned),
                    status: Number(c.status),
                    domain: c.domain || "General"
                }))];

                const chainIds = new Set(mergedCerts.map(c => c.id));
                localCerts.forEach(lc => {
                    if (!chainIds.has(lc.id)) mergedCerts.push(lc);
                });

                const finalApproved = mergedCerts.filter(c => c.status === 3 && c.credits > 0);
                breakdowns[lowerAddr] = finalApproved;
                const totalCredits = finalApproved.reduce((sum, c) => sum + (c.credits || 0), 0);

                // --- Domain Logic ---
                const domainCounts = {};
                for (const cert of finalApproved) {
                    const d = cert.domain || "General";
                    if (!domainCounts[d]) domainCounts[d] = 0;
                    domainCounts[d] += cert.credits;
                }
                const domainBreakdownArray = Object.entries(domainCounts)
                    .map(([name, credits]) => ({ name, credits }))
                    .sort((a, b) => b.credits - a.credits);

                const eligibleDomains = domainBreakdownArray.filter(d => d.credits >= 18);
                const isEligible = eligibleDomains.length > 0;
                // --------------------

                if (totalCredits > 0 || (chainData?.isRegistered)) {
                    formattedLearners.push({
                        address: lowerAddr,
                        abcId: generateAbcId(lowerAddr),
                        name: chainData?.name || localName || "Learner " + lowerAddr.slice(2, 6).toUpperCase(),
                        credits: totalCredits,
                        domains: domainBreakdownArray,
                        eligibleDomains: eligibleDomains,
                        isEligible: isEligible,
                        isRegistered: true,
                        isRecovered: !chainData?.isRegistered,
                        diplomaIssued: chainData ? chainData.diplomaIssued : false,
                        diplomaDate: chainData && chainData.diplomaDate && Number(chainData.diplomaDate) > 0 ? new Date(Number(chainData.diplomaDate) * 1000).toLocaleDateString() : null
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
                eligibleForDiploma: formattedLearners.filter(l => l.isEligible && !l.diplomaIssued).length,
                diplomasIssued: formattedLearners.filter(l => l.diplomaIssued).length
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
                .filter(c => Number(c.status) === 3 && Number(c.creditsAssigned) > 0)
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
                        .filter(c => (c.statusIdx === 4 || c.status === "Credits Assigned" || c.status === "Verified" || c.status === "Credited") && Number(c.credits) > 0)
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

            // Calculate exact sum
            const totalCredits = merged.reduce((sum, c) => sum + (c.credits || 0), 0);

            setLearnerBreakdowns(prev => ({ ...prev, [lowerAddr]: merged }));
            setMyData(prev => prev ? { ...prev, credits: totalCredits } : prev);
        } catch (err) {
            console.error("Detail fetch failed:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleIssueDiploma = async (learnerAddress) => {
        if (!confirm("Are you sure you want to officially issue a diploma for this learner? This action is permanent and will be minted on the blockchain.")) return;
        try {
            setLoading(true);
            const tx = await contract.issueDiploma(learnerAddress);
            await tx.wait();
            alert("Diploma Officially Issued & Minted!");
            await loadAllDataForAuthority(); // Refresh Master View
        } catch (err) {
            console.error("Diploma issuance failed:", err);
            alert("Failed to issue diploma: " + (err.reason || err.message));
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
                    <div className="hidden md:flex flex-col items-end mr-2">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic">Data Integrity</span>
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 rounded-md border border-emerald-100 uppercase">Persistence Active</span>
                    </div>
                    <button onClick={loadAllDataForAuthority} className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl hover:bg-indigo-100 transition-all border border-indigo-100 flex items-center gap-2" title="Restore Data from Persistence Layer">
                        <Database size={20} className={loading ? "animate-spin" : ""} />
                        <span className="text-xs font-black uppercase tracking-tight pr-2">Restore Data</span>
                    </button>
                    <button onClick={() => window.location.hash = '#/roles'} className="p-3 bg-slate-100 text-slate-500 hover:text-indigo-600 rounded-2xl transition-all border border-slate-100">
                        <ArrowLeft size={20} />
                    </button>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-10 py-12">
                {/* RECOVERY BANNER */}
                {userRole === 'learner' && myData?.isLocalOnly && (
                    <div className="mb-10 bg-amber-50 border border-amber-200 p-6 rounded-[2.5rem] flex items-center justify-between animate-pulse">
                        <div className="flex items-center gap-4 text-amber-800">
                            <ShieldAlert size={24} className="text-amber-500" />
                            <div>
                                <h4 className="font-black uppercase text-sm tracking-tight text-amber-900 leading-none mb-1">System Recovery: Local Persistence Active</h4>
                                <p className="text-[11px] font-bold text-amber-700 italic uppercase tracking-wider">Blockchain identity reset detected. Your data has been restored from Iron-Clad Persistence.</p>
                            </div>
                        </div>
                        <span className="text-[9px] font-black bg-amber-200 text-amber-900 px-3 py-1 rounded-full uppercase italic">Safety Fallback Active</span>
                    </div>
                )}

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
                                                    {l.diplomaIssued ? (
                                                        <span className="text-[10px] font-black text-white bg-indigo-600 px-4 py-1.5 rounded-lg uppercase tracking-widest shadow-md flex items-center gap-1.5"><Award size={12} /> Diploma Graduated ({l.diplomaDate})</span>
                                                    ) : l.isEligible ? (
                                                        <button onClick={() => handleIssueDiploma(l.address)} className="text-[10px] font-black text-white bg-emerald-600 hover:bg-emerald-700 px-4 py-1.5 rounded-lg uppercase tracking-widest flex items-center gap-1.5 shadow-md transition-all active:scale-95"><Shield size={12} /> Issue Diploma ({l.eligibleDomains[0]?.name})</button>
                                                    ) : null}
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
                                        <div className="mb-10">
                                            <h4 className="text-[10px] font-black text-slate-300 uppercase tracking-[0.4em] mb-4 pl-4 border-l-4 border-slate-100">Domain Breakdown</h4>
                                            <div className="flex flex-wrap gap-4 px-4">
                                                {l.domains && l.domains.length > 0 ? l.domains.map((dom, didx) => (
                                                    <div key={didx} className={`px-4 py-2 rounded-xl border ${dom.credits >= 18 ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                                                        <span className="text-[10px] font-black uppercase tracking-widest block opacity-70 mb-0.5">{dom.name}</span>
                                                        <span className="text-lg font-black leading-none">{dom.credits} <span className="text-[9px] uppercase tracking-widest">ABCs</span></span>
                                                    </div>
                                                )) : (
                                                    <span className="text-xs font-bold italic text-slate-300">No domain credits accrued</span>
                                                )}
                                            </div>
                                        </div>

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
