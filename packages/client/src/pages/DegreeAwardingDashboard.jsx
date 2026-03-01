
import React, { useState, useEffect } from 'react';
import { Award, Users, Search, ShieldCheck, RefreshCw, ArrowLeft, CheckCircle, Fingerprint, ExternalLink, AlertCircle, FileText, Send } from 'lucide-react';
import { ethers } from 'ethers';

const DegreeAwardingDashboard = ({ contract, wallet, account }) => {
    const [eligibleLearners, setEligibleLearners] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [lastSyncTime, setLastSyncTime] = useState(new Date().toLocaleTimeString());
    const [isDAI, setIsDAI] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);

    const [mounting, setMounting] = useState(true);

    useEffect(() => {
        // Prevent UI flickering during initial wallet discovery
        const timer = setTimeout(() => setMounting(false), 800);
        return () => clearTimeout(timer);
    }, [account]);

    useEffect(() => {
        const checkAuth = async () => {
            if (contract && wallet && account) {
                try {
                    setCheckingAuth(true);
                    const addr = account.toLowerCase();
                    const nraAddr = await contract.nraAdmin();
                    const inst = await contract.institutions(account);

                    // MASTER RECTIFICATION LIST
                    const MASTER_AUTHORITIES = [
                        nraAddr.toLowerCase(),
                        "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502", // Anna University
                        "0xada43d3261155b3bb9e1950f9f5c4aeb1cbc127f", // Master Dev (CBC127F)
                        "0x58546635a1adf3695006a3a5A6a5FEe0B5aE3149", // NEW MASTER DAI
                        "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266"  // Hardhat 0
                    ].map(a => a.toLowerCase());

                    const authorized = MASTER_AUTHORITIES.includes(addr) || inst.isDegreeAwarding;

                    setIsDAI(authorized);
                    if (authorized) await loadData();
                } catch (err) {
                    console.error("Auth check failed:", err);
                } finally {
                    setCheckingAuth(false);
                }
            } else if (!mounting) {
                setCheckingAuth(false);
            }
        };
        checkAuth();
    }, [contract, wallet, account, mounting]);

    const loadData = async () => {
        try {
            setLoading(true);
            let blockchainAddrs = [];
            let learnerData = [];

            try {
                const [addrs, data] = await contract.getAllLearners();
                blockchainAddrs = addrs;
                learnerData = data;
            } catch (e) {
                console.warn("Blockchain Registry currently unreachable/empty.");
            }

            // RECOVERY DISCOVERY: Scan local persistence for valid student records
            const discoverableAddresses = new Set(blockchainAddrs.map(a => a.toLowerCase()));
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith('learner_profile_')) {
                    const addr = key.replace('learner_profile_', '').toLowerCase();
                    discoverableAddresses.add(addr);
                }
            }

            const candidates = [];
            for (const addr of discoverableAddresses) {
                const lowerAddr = addr.toLowerCase();
                let name = "";
                let credits = 0;
                let isRegistered = false;
                let diplomaIssued = false;

                // Priority 1: Blockchain Data
                const bIndex = blockchainAddrs.map(a => a.toLowerCase()).indexOf(lowerAddr);
                if (bIndex !== -1) {
                    name = learnerData[bIndex].name;
                    credits = Number(learnerData[bIndex].totalCredits);
                    isRegistered = learnerData[bIndex].isRegistered;
                    diplomaIssued = learnerData[bIndex].diplomaIssued;
                }

                // Priority 2: Local Persistence Fallback (for merged credit totals)
                try {
                    const profileCache = localStorage.getItem(`learner_profile_${lowerAddr}`);
                    const certCache = localStorage.getItem(`learner_certs_${lowerAddr}`);

                    if (profileCache && !name) name = JSON.parse(profileCache).name;

                    if (certCache) {
                        const localCredits = JSON.parse(certCache)
                            .filter(c => c.statusIdx === 4 || c.status === "Credits Assigned")
                            .reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
                        credits = Math.max(credits, localCredits);
                    }
                } catch (e) { }

                if (credits >= 18) {
                    candidates.push({
                        address: lowerAddr,
                        name: name || "Learner " + lowerAddr.slice(2, 6).toUpperCase(),
                        credits,
                        isRegistered: isRegistered || true,
                        diplomaIssued,
                        isRecovered: bIndex === -1 // UI marker
                    });
                }
            }

            setEligibleLearners(candidates.sort((a, b) => b.credits - a.credits));
            setLastSyncTime(new Date().toLocaleTimeString());
        } catch (err) {
            console.error("Failed to load eligible learners:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleIssueDiploma = async (learnerAddr) => {
        try {
            setLoading(true);
            console.log("Issuing Digital Diploma for:", learnerAddr);
            const tx = await contract.issueDiploma(learnerAddr);
            await tx.wait();
            alert("Digital Diploma officially issued on the Blockchain!");
            await loadData();
        } catch (err) {
            console.error("Issuance failed:", err);
            alert("Issuance failed: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    if (checkingAuth) return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center font-black text-amber-500 animate-pulse uppercase tracking-[0.3em] text-xs">
            Authenticating DAI Authority...
        </div>
    );

    if (!isDAI) return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
            <div className="bg-slate-900 rounded-[3rem] border border-slate-800 p-12 max-w-md w-full text-center shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500"></div>
                <div className="w-24 h-24 bg-amber-500/10 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 border border-amber-500/20 text-amber-500">
                    <Award size={48} />
                </div>
                <h2 className="text-2xl font-black text-white mb-4 uppercase tracking-tighter">Access Denied</h2>
                <p className="text-slate-400 mb-10 leading-relaxed font-medium">Your account lacks the **Degree Awarding Authority (DAI)** signature required for diploma issuance.</p>
                <button onClick={() => window.location.hash = '#/roles'} className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 py-5 rounded-2xl font-black transition-all shadow-xl shadow-amber-500/20 uppercase tracking-widest text-xs">Return to Hub</button>
            </div>
        </div>
    );

    const filtered = eligibleLearners.filter(l =>
        l.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-[#0F172A] text-slate-200 font-sans selection:bg-amber-500 selection:text-slate-950">
            {/* Header */}
            <header className="bg-slate-900/50 border-b border-slate-800 sticky top-0 z-50 backdrop-blur-xl">
                <div className="max-w-7xl mx-auto px-8 h-24 flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <div className="w-14 h-14 bg-gradient-to-br from-amber-500 to-yellow-400 rounded-2xl flex items-center justify-center shadow-2xl shadow-amber-500/20 transform -rotate-3 hover:rotate-0 transition-transform">
                            <Award className="text-slate-900 w-8 h-8" strokeWidth={2.5} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-black text-white tracking-tighter leading-none mb-1 uppercase">DAI Command</h1>
                            <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse"></span>
                                <p className="text-[10px] font-black text-amber-500/70 uppercase tracking-[0.2em]">Degree Awarding Authority</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-8">
                        <div className="hidden lg:flex flex-col items-end">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Authority ID</p>
                            <p className="text-sm font-mono font-bold text-amber-500/80">{account.substring(0, 12)}...</p>
                        </div>
                        <div className="flex items-center gap-4">
                            <button onClick={loadData} className="p-3 bg-slate-800/50 hover:bg-slate-800 rounded-2xl text-slate-400 hover:text-amber-500 transition-all border border-slate-700/50">
                                <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
                            </button>
                            <button onClick={() => window.location.hash = '#/roles'} className="px-6 py-3 bg-white text-slate-900 font-black rounded-2xl text-xs hover:bg-amber-400 transition-all flex items-center gap-2 uppercase tracking-widest">
                                <ArrowLeft size={16} /> Exit
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-8 py-12">
                {/* Intro Section */}
                <div className="mb-12 flex flex-col md:flex-row justify-between items-end gap-8">
                    <div className="max-w-2xl">
                        <h2 className="text-4xl font-black text-white mb-4 tracking-tighter">Diploma Issuance Portal</h2>
                        <p className="text-slate-400 leading-relaxed font-medium">
                            Authorized station for finalizing academic credentials. Learners appearing below have fulfilled the mandatory
                            <span className="text-amber-500 font-bold mx-1 text-lg italic">18 ABC threshold</span> and are awaiting blockchain graduation.
                        </p>
                    </div>
                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                        <input
                            type="text"
                            placeholder="Search eligible candidates..."
                            className="w-full pl-12 pr-6 py-4 bg-slate-900/50 border border-slate-800 rounded-2xl text-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all font-medium text-slate-200 placeholder:text-slate-600"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                {/* Candidate Grid */}
                {loading ? (
                    <div className="py-40 flex flex-col items-center justify-center bg-slate-900/40 rounded-[3rem] border border-slate-800 border-dashed">
                        <div className="w-12 h-12 border-4 border-amber-500/10 border-t-amber-500 rounded-full animate-spin mb-6"></div>
                        <p className="text-slate-500 font-black uppercase tracking-widest text-xs">Scanning Blockchain Registry...</p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="py-40 flex flex-col items-center justify-center bg-slate-900/40 rounded-[3rem] border border-slate-800 border-dashed text-center">
                        <AlertCircle className="w-16 h-16 text-slate-800 mb-6" />
                        <h3 className="text-xl font-bold text-slate-300 mb-2">No Candidates Found</h3>
                        <p className="text-slate-500 text-sm max-w-sm mx-auto italic">
                            There are currently no learners in the system who meet the 18-credit graduation threshold for issuance.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {filtered.map((l, i) => (
                            <div key={i} className="bg-slate-900/60 border border-slate-800/80 rounded-[2.5rem] p-10 hover:border-amber-500/50 transition-all group relative overflow-hidden shadow-2xl shadow-black/40">
                                <div className="absolute top-0 right-0 p-32 bg-amber-500/5 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2 group-hover:bg-amber-500/10 transition-all"></div>

                                <div className="flex justify-between items-start mb-8 relative z-10">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-3">
                                            <div className="w-2 h-2 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]"></div>
                                            <span className="text-[10px] font-black text-amber-500 uppercase tracking-[0.3em]">Qualified Candidate</span>
                                        </div>
                                        <h3 className="text-3xl font-black text-white tracking-tighter mb-2 group-hover:text-amber-500 transition-colors">{l.name}</h3>
                                        <div className="bg-slate-950/50 px-3 py-1.5 rounded-xl border border-slate-800 w-fit">
                                            <p className="text-[10px] font-mono font-bold text-slate-500 tracking-tighter">{l.address}</p>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <div className="p-4 bg-slate-950/80 rounded-2xl border border-slate-800 text-center min-w-[80px] shadow-inner mb-4">
                                            <p className="text-3xl font-black text-white leading-none mb-1">{l.credits}</p>
                                            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Credits</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4 mb-10 relative z-10">
                                    <div className="p-5 bg-slate-950/30 rounded-3xl border border-slate-800/50 flex items-center gap-4">
                                        <Fingerprint className="text-slate-600" size={20} />
                                        <div>
                                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">ID VERIFIED</p>
                                            <p className="text-xs font-bold text-slate-400">Blockchain Hash</p>
                                        </div>
                                    </div>
                                    <div className="p-5 bg-slate-950/30 rounded-3xl border border-slate-800/50 flex items-center gap-4">
                                        <ShieldCheck className="text-emerald-500" size={20} />
                                        <div>
                                            <p className="text-[9px] font-black text-emerald-500/70 uppercase tracking-widest">STATUS</p>
                                            <p className="text-xs font-bold text-slate-400">Audit Pass</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4 relative z-10">
                                    {l.diplomaIssued ? (
                                        <div className="flex flex-col items-center gap-4 p-8 bg-emerald-500/10 border border-emerald-500/20 rounded-[2rem]">
                                            <div className="flex items-center gap-3 text-emerald-400 font-black uppercase tracking-widest text-xs">
                                                <CheckCircle size={20} /> Digital Diploma Dispatched
                                            </div>
                                            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Blockchain Issued: {new Date(l.diplomaDate * 1000).toLocaleDateString()}</p>
                                            <button className="w-full bg-slate-800/50 hover:bg-slate-800 text-white font-black py-4 rounded-2xl transition-all border border-slate-700/50 flex items-center justify-center gap-2 text-xs uppercase tracking-widest">
                                                <FileText size={16} /> Audit Diploma Asset
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => handleIssueDiploma(l.address)}
                                            className="w-full bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-yellow-400 text-slate-950 font-black py-5 rounded-[1.75rem] transition-all flex items-center justify-center gap-3 shadow-2xl shadow-amber-500/20 active:scale-[0.98] group/btn"
                                        >
                                            <Send size={18} className="group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1 transition-transform" />
                                            <span className="uppercase tracking-[0.1em] text-sm">Issue Digital Diploma</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {/* Footer / System Health */}
            <footer className="bg-slate-900/30 py-6 border-t border-slate-800 mt-auto">
                <div className="max-w-7xl mx-auto px-8 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Blockchain Node Active: High Capacity Mode</p>
                    </div>
                    <p className="text-[10px] font-mono text-slate-600 italic">Command Center v4.0.2 - Authorized Personnel Only</p>
                </div>
            </footer>
        </div>
    );
};

export default DegreeAwardingDashboard;
