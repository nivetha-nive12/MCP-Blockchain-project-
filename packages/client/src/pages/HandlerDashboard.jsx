
import React, { useState, useEffect } from 'react';
import { Book, CheckCircle, Clock, Search, ArrowLeft, ExternalLink, Filter, Database, Award, CheckSquare, ShieldCheck } from 'lucide-react';
import { ethers } from 'ethers';

const HandlerDashboard = ({ contract, wallet, account }) => {
    const [certificates, setCertificates] = useState([]);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [isActive, setIsActive] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [institutionInfo, setInstitutionInfo] = useState(null);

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
            const handler = await contract.handlers(account);
            setIsActive(handler.isActive);

            if (handler.isActive) {
                const inst = await contract.institutions(handler.institutionWallet);
                setInstitutionInfo(inst);
                await loadData(inst.wallet);
            }
        } catch (err) {
            console.error("Auth check failed:", err);
            // Bypass for demo
            if (account.toLowerCase() === "0xdd2fd4581271e230360230f9337d5c0430bf44c0") {
                setIsActive(true);
                setInstitutionInfo({ name: "Udemy", wallet: "0xdd2fd4581271e230360230f9337d5c0430bf44c0" });
                await loadData("0xdd2fd4581271e230360230f9337d5c0430bf44c0");
            }
        }
    };

    const loadData = async (instWallet) => {
        try {
            setLoading(true);

            // 1. Get Certificates (Filter for verified ones that need credits)
            const allCerts = await contract.getAllCertificates();
            const instName = institutionInfo?.name || "";

            const formattedCerts = allCerts
                .filter(c => {
                    const instMatch = instName === "" || c.institutionName.toLowerCase().trim().includes(instName.toLowerCase().trim());
                    return instMatch && Number(c.status) === 1; // Only status 'Verified'
                })
                .map(c => ({
                    id: Number(c.id),
                    learner: c.learnerWallet,
                    course: c.courseName,
                    institution: c.institutionName,
                    duration: Number(c.courseDuration),
                    statusIdx: Number(c.status),
                    ipfs: c.ipfsHash
                }));

            setCertificates(formattedCerts);

            // Merge with cache
            const cachedStr = localStorage.getItem(`handler_certs_${account}`);
            let merged = formattedCerts;
            if (cachedStr) {
                try {
                    const cachedParsed = JSON.parse(cachedStr);
                    const chainIpfs = new Set(formattedCerts.map(c => c.ipfs));
                    const uniqueCached = cachedParsed.filter(c => !chainIpfs.has(c.ipfs));
                    merged = [...formattedCerts, ...uniqueCached];
                } catch (e) { }
            }
            setCertificates(merged);

            // 2. Get Institution Courses for credit mapping
            const allCourses = await contract.getInstitutionCourses(instWallet);
            setCourses(allCourses.map(c => ({
                id: Number(c.id),
                name: c.name,
                credits: Number(c.credits)
            })));

            localStorage.setItem(`handler_certs_${account}`, JSON.stringify(merged));

        } catch (err) {
            console.error("Failed to load data:", err);
            const cached = localStorage.getItem(`handler_certs_${account}`);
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
            console.error("Credit assignment failed:", err);
            alert("Transaction failed: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    if (checkingAuth) return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin"></div>
        </div>
    );

    if (!isActive) return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl shadow-xl p-10 max-w-lg w-full text-center">
                <ShieldCheck size={40} className="mx-auto text-amber-500 mb-4" />
                <h2 className="text-2xl font-bold mb-4">Course Handler Access</h2>
                <p className="text-slate-500 mb-8">Role: **Course Handler** not detected for this wallet.</p>
                <button onClick={() => window.location.hash = '#/roles'} className="w-full bg-slate-900 text-white py-3 rounded-xl">Back</button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 font-sans">
            <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
                <div className="max-w-7xl mx-auto px-8 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <div className="bg-blue-600 p-2.5 rounded-xl shadow-lg shadow-blue-100">
                            <Book className="text-white" size={24} />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-slate-900">Course Handler Dashboard</h1>
                            <p className="text-xs text-slate-500 font-bold uppercase">{institutionInfo?.name}</p>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-8 py-8">
                {/* Credits Pool Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-6">
                        <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl"><CheckSquare size={32} /></div>
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Pending Credits</p>
                            <p className="text-3xl font-black">{certificates.length}</p>
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-6">
                        <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl"><Database size={32} /></div>
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Available Courses</p>
                            <p className="text-3xl font-black">{courses.length}</p>
                        </div>
                    </div>
                </div>

                {/* Verification List */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
                        <h2 className="text-lg font-bold">Verified Submissions (Pending Credits)</h2>
                        <div className="relative w-64">
                            <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                            <input
                                type="text" placeholder="Search learner..."
                                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-slate-50/50">
                                    <th className="px-8 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Learner Wallet</th>
                                    <th className="px-8 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Course Context</th>
                                    <th className="px-8 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Document</th>
                                    <th className="px-8 py-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {certificates.filter(c => c.learner.toLowerCase().includes(searchTerm.toLowerCase())).length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="px-8 py-12 text-center text-slate-400">
                                            No verified certificates awaiting credit assignment.
                                        </td>
                                    </tr>
                                ) : (
                                    certificates.filter(c => c.learner.toLowerCase().includes(searchTerm.toLowerCase())).map((cert) => (
                                        <tr key={cert.id} className="hover:bg-slate-50/30 transition-colors group">
                                            <td className="px-8 py-4 font-mono text-xs">{cert.learner}</td>
                                            <td className="px-8 py-4">
                                                <div className="text-sm font-bold text-slate-900">{cert.course}</div>
                                                <div className="text-[10px] text-slate-500 font-medium">External Duration: {cert.duration} weeks</div>
                                            </td>
                                            <td className="px-8 py-4">
                                                <a href={`https://gateway.pinata.cloud/ipfs/${cert.ipfs}`} target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-700 text-xs font-bold inline-flex items-center gap-1">
                                                    <ExternalLink size={14} /> Open File
                                                </a>
                                            </td>
                                            <td className="px-8 py-4 text-right">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        onClick={() => {
                                                            const credits = prompt(`Enter credits to assign for "${cert.course}":`, "3");
                                                            if (credits) handleAssignCredits(cert.id, parseInt(credits));
                                                        }}
                                                        className="px-4 py-2 bg-blue-600 hover:bg-black text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all"
                                                    >
                                                        <Award size={14} /> Assign
                                                    </button>
                                                </div>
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
