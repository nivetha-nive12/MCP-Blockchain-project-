
import React, { useState, useEffect } from 'react';
import { Book, CheckCircle, Clock, Search, ArrowLeft, ExternalLink, Filter, Database, Award, CheckSquare, ShieldCheck, RefreshCw, AlertCircle, Trash2, LogOut } from 'lucide-react';
import { ethers } from 'ethers';

const HandlerDashboard = ({ contract, wallet, account }) => {
    const [certificates, setCertificates] = useState([]);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [isActive, setIsActive] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [institutionInfo, setInstitutionInfo] = useState(null);
    const [offlineMode, setOfflineMode] = useState(false);
    const [lastSyncTime, setLastSyncTime] = useState(localStorage.getItem('last_sync_handler') || 'Never');

    useEffect(() => {
        const init = async () => {
            if (contract && wallet) {
                setCheckingAuth(true);
                await checkAuth();
                setCheckingAuth(false);
            } else {
                setCheckingAuth(false);
            }
        };
        init();
    }, [contract, wallet]);

    const checkAuth = async () => {
        try {
            const coordinator = await contract.coordinators(account);

            // Hardcoded bypasses for demo handlers if needed
            const addr = account.toLowerCase();
            const isDemoHandler = addr === "0xdd2fd4581271e230360230f9337d5c0430bf44c0";

            if (coordinator.isActive || isDemoHandler) {
                setIsActive(true);
                const instWallet = coordinator.isActive ? coordinator.institutionWallet : "0xBA9494c1C095C0546FD6866C86Eeab9378EcE6b1"; // Udemy
                const inst = await contract.institutions(instWallet);
                setInstitutionInfo(inst);
                await loadData(instWallet, inst.name);
            } else {
                setIsActive(false);
            }
        } catch (err) {
            console.error("Auth check failed:", err);
            // Fallback for demo persistence
            const addr = account.toLowerCase();
            if (addr === "0xdd2fd4581271e230360230f9337d5c0430bf44c0") {
                setIsActive(true);
                setInstitutionInfo({ name: "Udemy" });
                await loadData("0xBA9494c1C095C0546FD6866C86Eeab9378EcE6b1", "Udemy");
            }
        }
    };

    const loadData = async (instWallet, instName) => {
        try {
            setLoading(true);

            // 1. Get Certificates from Blockchain
            const allCerts = await contract.getAllCertificates();
            const formattedCerts = allCerts
                .filter(c => {
                    const instMatch = c.institutionName.toLowerCase().trim().includes(instName.toLowerCase().trim());
                    return instMatch && Number(c.status) === 1; // Verified status
                })
                .map(c => ({
                    id: Number(c.id),
                    learner: c.learnerWallet,
                    course: c.courseName,
                    institution: c.institutionName,
                    duration: Number(c.courseDuration),
                    statusIdx: Number(c.status),
                    ipfs: c.ipfsHash,
                    timestamp: new Date(Number(c.timestamp) * 1000).toLocaleDateString()
                }));

            // 2. Fetch courses for credit lookup
            const allCourses = await contract.getInstitutionCourses(instWallet);
            const coursesData = allCourses.map(c => ({
                id: Number(c.id),
                name: c.name,
                credits: Number(c.credits)
            }));
            setCourses(coursesData);

            // 3. Merge with Persistence Layer
            const cacheKey = `handler_certs_${account.toLowerCase()}`;
            const cachedStr = localStorage.getItem(cacheKey);
            let merged = formattedCerts;

            if (cachedStr) {
                try {
                    const cachedParsed = JSON.parse(cachedStr);
                    const chainIpfs = new Set(formattedCerts.map(c => c.ipfs));
                    const recovered = cachedParsed.filter(c => !chainIpfs.has(c.ipfs));
                    merged = [...formattedCerts, ...recovered];
                } catch (e) { }
            }

            setCertificates(merged);
            localStorage.setItem(cacheKey, JSON.stringify(merged));
            setOfflineMode(false);
            setLastSyncTime(new Date().toLocaleTimeString());
            localStorage.setItem('last_sync_handler', new Date().toLocaleTimeString());

        } catch (err) {
            console.error("Load failed, using cache:", err);
            setOfflineMode(true);
            const cached = localStorage.getItem(`handler_certs_${account.toLowerCase()}`);
            if (cached) setCertificates(JSON.parse(cached));
        } finally {
            setLoading(false);
        }
    };

    const handleAssignCredits = async (certId, credits) => {
        try {
            setLoading(true);
            const tx = await contract.assignCredits(certId, credits);
            await tx.wait();
            alert(`Assigned ${credits} credits successfully!`);
            await checkAuth();
        } catch (err) {
            console.error("Assignment failed:", err);
            alert("Transaction failed: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    if (checkingAuth) return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center font-black text-blue-600 animate-pulse uppercase tracking-widest text-sm">
            Verifying Credentials...
        </div>
    );

    if (!isActive) return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
            <div className="bg-white rounded-[2.5rem] shadow-2xl p-12 max-w-md w-full text-center border border-slate-100">
                <div className="w-20 h-20 bg-amber-50 rounded-3xl flex items-center justify-center mx-auto mb-8 text-amber-500">
                    <ShieldCheck size={40} />
                </div>
                <h2 className="text-2xl font-black text-slate-900 mb-4 uppercase tracking-tight">Access Restricted</h2>
                <p className="text-slate-500 mb-10 leading-relaxed font-medium">This identity is not registered as an authorized **Course Coordinator** for this institution.</p>
                <button onClick={() => window.location.hash = '#/roles'} className="w-full bg-slate-900 hover:bg-black text-white py-4 rounded-xl font-black transition-all shadow-xl uppercase tracking-widest text-[10px] flex items-center justify-center gap-3">
                    <LogOut size={16} />
                    EXIT PORTAL
                </button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 font-sans">
            {/* Nav */}
            <div className="bg-white border-b border-slate-200 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-8 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-100">
                            <Book className="text-white w-6" />
                        </div>
                        <div>
                            <h1 className="text-xl font-black text-slate-800 tracking-tight">Handler Console</h1>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] uppercase font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded tracking-widest leading-none">Credit Authority</span>
                                <span className="text-[10px] uppercase font-bold text-slate-400">{institutionInfo?.name}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="flex flex-col items-end">
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-mono font-bold text-slate-500">{account.slice(0, 6)}...{account.slice(-4)}</span>
                                <button onClick={checkAuth} disabled={loading} className={`p-1.5 rounded-lg transition-all ${loading ? 'bg-slate-100 animate-spin text-slate-400' : 'bg-blue-50 hover:bg-blue-100 text-blue-600'}`}>
                                    <RefreshCw size={16} />
                                </button>
                            </div>
                            <div className="flex items-center gap-1.5 mt-1">
                                <div className={`w-2 h-2 rounded-full ${offlineMode ? 'bg-amber-500' : 'bg-emerald-500'} animate-pulse`}></div>
                                <span className={`text-[10px] font-black uppercase tracking-tighter ${offlineMode ? 'text-amber-600' : 'text-emerald-600'}`}>
                                    {offlineMode ? 'Cached Data' : 'Live Sync: ' + lastSyncTime}
                                </span>
                            </div>
                        </div>
                        <button onClick={() => window.location.hash = '#/roles'} className="p-2.5 bg-rose-500/10 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all border border-rose-500/10 flex items-center gap-2 font-bold text-[10px] tracking-widest uppercase">
                            <LogOut size={16} />
                            EXIT
                        </button>
                    </div>
                </div>
            </div>

            <main className="max-w-7xl mx-auto px-8 py-10">
                {offlineMode && (
                    <div className="mb-8 bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <AlertCircle className="text-amber-600" size={24} />
                            <div>
                                <h3 className="text-sm font-bold text-amber-900 uppercase tracking-tight">Sync Recovery Active</h3>
                                <p className="text-xs text-amber-700 font-medium">Displaying verified certificate records from secure local memory.</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md flex items-center gap-4">
                        <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center border border-blue-100">
                            <Clock size={16} />
                        </div>
                        <div>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Queue Size</p>
                            <p className="text-xl font-black text-slate-800 leading-none">{certificates.length}</p>
                        </div>
                    </div>
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md flex items-center gap-4">
                        <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center border border-indigo-100">
                            <Book size={16} />
                        </div>
                        <div>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Catalog</p>
                            <p className="text-xl font-black text-slate-800 leading-none">{courses.length}</p>
                        </div>
                    </div>
                </div>

                {/* Main Table */}
                <div className="bg-white rounded-[2rem] border border-slate-200 shadow-xl overflow-hidden">
                    <div className="px-8 py-6 border-b border-slate-100 bg-slate-50/30 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <CheckSquare className="text-blue-600" size={20} />
                            <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Pending Credit Assignments</h2>
                        </div>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                            <input
                                type="text" placeholder="Search by learner..."
                                className="pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm w-72 focus:ring-2 focus:ring-blue-100 transition-all font-medium shadow-sm"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-slate-50/50">
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Learner Context</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Course & Verification</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Assets</th>
                                    <th className="px-8 py-5 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Governance</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {certificates.filter(c => c.learner.toLowerCase().includes(searchTerm.toLowerCase())).length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="px-8 py-20 text-center">
                                            <div className="max-w-xs mx-auto text-slate-300">
                                                <Database size={48} className="mx-auto mb-4 opacity-20" />
                                                <p className="font-bold uppercase tracking-widest text-[10px]">No pending submissions detected</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    certificates.filter(c => c.learner.toLowerCase().includes(searchTerm.toLowerCase())).map((cert) => (
                                        <tr key={cert.id} className="hover:bg-slate-50/30 transition-colors group">
                                            <td className="px-8 py-5">
                                                <p className="text-xs font-mono font-black text-slate-400">ID: {cert.learner.slice(0, 10)}...</p>
                                                <p className="text-[10px] text-slate-400 mt-1 uppercase font-bold tracking-widest">Verified: {cert.timestamp}</p>
                                            </td>
                                            <td className="px-8 py-5">
                                                <p className="text-sm font-black text-slate-900 tracking-tight">{cert.course}</p>
                                            </td>
                                            <td className="px-8 py-5">
                                                <a href={`https://gateway.pinata.cloud/ipfs/${cert.ipfs}`} target="_blank" rel="noreferrer"
                                                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-slate-600 hover:bg-slate-900 hover:text-white transition-all text-xs font-bold shadow-sm">
                                                    <ExternalLink size={14} /> View Certificate
                                                </a>
                                            </td>
                                            <td className="px-8 py-5 text-right">
                                                <button
                                                    onClick={() => {
                                                        const matchedCourse = courses.find(c =>
                                                            c.name.toLowerCase().trim().includes(cert.course.toLowerCase().trim()) ||
                                                            cert.course.toLowerCase().trim().includes(c.name.toLowerCase().trim())
                                                        );
                                                        const defaultCredits = matchedCourse ? matchedCourse.credits : 0;
                                                        const credits = prompt(`Enter credits to assign for "${cert.course}":\n(Institutional catalog value: ${defaultCredits})`, defaultCredits.toString());
                                                        if (credits !== null) handleAssignCredits(cert.id, parseInt(credits) || 0);
                                                    }}
                                                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-black hover:bg-black transition-all shadow-lg shadow-blue-100 active:scale-95"
                                                >
                                                    <Award size={14} /> Assign Credits
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default HandlerDashboard;
