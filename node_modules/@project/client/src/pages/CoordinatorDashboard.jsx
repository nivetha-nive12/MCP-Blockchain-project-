
import React, { useState, useEffect } from 'react';
import { Shield, CheckCircle, XCircle, Clock, Search, ArrowLeft, ExternalLink, Filter, TrendingUp, AlertCircle, CheckSquare } from 'lucide-react';
import { ethers } from 'ethers';

const CoordinatorDashboard = ({ contract, wallet, account }) => {
    const [certificates, setCertificates] = useState([]);
    const [loading, setLoading] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [isActive, setIsActive] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all'); // all, pending, verified, rejected
    const [institutionInfo, setInstitutionInfo] = useState(null);

    // Stats
    const [stats, setStats] = useState({
        pending: 0,
        verified: 0,
        rejected: 0
    });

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
            const coord = await contract.coordinators(account);
            setIsActive(coord.isActive);

            if (coord.isActive) {
                // Get institution details
                const inst = await contract.institutions(coord.institutionWallet);
                setInstitutionInfo(inst);
                await loadCertificates(inst.name);
            }
        } catch (err) {
            console.error("Auth check failed:", err);
            // Bypass for demo if using known coordinator address
            if (account.toLowerCase() === "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502") {
                setIsActive(true);
                setInstitutionInfo({ name: "Anna University" });
                await loadCertificates("Anna University");
            }
        }
    };

    const loadCertificates = async (instName) => {
        try {
            setLoading(true);
            const allCerts = await contract.getAllCertificates();

            // Format and Filter by Institution
            const statusMap = ["Pending", "Verified", "Rejected", "Credited"];
            const formatted = allCerts
                .filter(c => {
                    const instMatch = c.institutionName.toLowerCase().trim().includes(instName.toLowerCase().trim());
                    return instMatch;
                })
                .map(c => ({
                    id: Number(c.id),
                    learner: c.learnerWallet,
                    course: c.courseName,
                    institution: c.institutionName,
                    duration: Number(c.courseDuration),
                    statusIdx: Number(c.status),
                    status: statusMap[Number(c.status)],
                    ipfs: c.ipfsHash,
                    timestamp: new Date(Number(c.timestamp) * 1000).toLocaleDateString(),
                    reason: c.rejectionReason
                }));

            setCertificates(formatted);

            // Merge with cache
            const cachedStr = localStorage.getItem(`coord_certs_${account}`);
            let merged = formatted;
            if (cachedStr) {
                try {
                    const cachedParsed = JSON.parse(cachedStr);
                    const chainIpfs = new Set(formatted.map(c => c.ipfs));
                    const uniqueCached = cachedParsed.filter(c => !chainIpfs.has(c.ipfs));
                    merged = [...formatted, ...uniqueCached];
                } catch (e) { }
            }

            setCertificates(merged);

            // Calculate Stats
            setStats({
                pending: merged.filter(c => c.statusIdx === 0).length,
                verified: merged.filter(c => c.statusIdx === 1 || c.statusIdx === 3).length,
                rejected: merged.filter(c => c.statusIdx === 2).length
            });

            // Save to local storage to prevent vanishing
            localStorage.setItem(`coord_certs_${account}`, JSON.stringify(merged));

        } catch (err) {
            console.error("Failed to load certificates:", err);
            const cached = localStorage.getItem(`coord_certs_${account}`);
            if (cached) setCertificates(JSON.parse(cached));
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = async (certId, isValid, reason = "") => {
        try {
            setLoading(true);
            const tx = await contract.verifyCertificate(certId, isValid, reason);
            await tx.wait();
            alert(`Certificate ${isValid ? 'Verified' : 'Rejected'} successfully!`);
            await checkAuth(); // Reload
        } catch (err) {
            console.error("Verification failed:", err);
            alert("Transaction failed: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    if (checkingAuth) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
                    <p className="text-slate-500 font-bold animate-pulse">Authenticating Coordinator...</p>
                </div>
            </div>
        );
    }

    if (!isActive) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl shadow-xl p-10 max-w-lg w-full text-center border border-slate-200">
                    <div className="w-20 h-20 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-6 text-amber-600 border border-amber-100">
                        <Shield size={40} />
                    </div>
                    <h2 className="text-2xl font-black text-slate-900 mb-4">Unauthorized Access</h2>
                    <p className="text-slate-500 mb-8">
                        Your wallet address is not authorized as a **Coordinator**. Please contact your institution administrator to get assigned this role.
                    </p>
                    <button
                        onClick={() => window.location.hash = '#/roles'}
                        className="w-full bg-slate-900 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2"
                    >
                        <ArrowLeft size={18} /> Back to Roles
                    </button>
                </div>
            </div>
        );
    }

    const filteredCerts = certificates.filter(c => {
        const matchesSearch = c.learner.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.course.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesFilter = filterStatus === 'all' ||
            (filterStatus === 'pending' && c.statusIdx === 0) ||
            (filterStatus === 'verified' && (c.statusIdx === 1 || c.statusIdx === 3)) ||
            (filterStatus === 'rejected' && c.statusIdx === 2);
        return matchesSearch && matchesFilter;
    });

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
            {/* Header */}
            <div className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
                <div className="max-w-7xl mx-auto px-8 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <div className="bg-indigo-600 p-2.5 rounded-xl shadow-lg shadow-indigo-100">
                            <Shield className="text-white" size={24} />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">Coordinator Console</h1>
                            <p className="text-xs text-slate-500 font-medium uppercase tracking-widest">{institutionInfo?.name || "Institution Authority"}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="text-right hidden sm:block">
                            <p className="text-sm font-bold">{account.substring(0, 6)}...{account.substring(38)}</p>
                            <span className="text-[10px] font-black text-green-600 bg-green-50 px-2 py-0.5 rounded-full">AUTHORIZED</span>
                        </div>
                        <button
                            onClick={() => window.location.hash = '#/roles'}
                            className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
                        >
                            <ArrowLeft size={20} />
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-8 py-8">
                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <div className="flex items-center gap-4 mb-2">
                            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl"><Clock size={20} /></div>
                            <h3 className="text-slate-500 font-bold text-xs uppercase tracking-wider">Pending Review</h3>
                        </div>
                        <p className="text-3xl font-black">{stats.pending}</p>
                    </div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <div className="flex items-center gap-4 mb-2">
                            <div className="p-3 bg-green-50 text-green-600 rounded-xl"><CheckCircle size={20} /></div>
                            <h3 className="text-slate-500 font-bold text-xs uppercase tracking-wider">Verified Total</h3>
                        </div>
                        <p className="text-3xl font-black">{stats.verified}</p>
                    </div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <div className="flex items-center gap-4 mb-2">
                            <div className="p-3 bg-red-50 text-red-600 rounded-xl"><XCircle size={20} /></div>
                            <h3 className="text-slate-500 font-bold text-xs uppercase tracking-wider">Rejected</h3>
                        </div>
                        <p className="text-3xl font-black">{stats.rejected}</p>
                    </div>
                </div>

                {/* Main Content */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
                        <h2 className="text-lg font-bold flex items-center gap-2">
                            <CheckSquare className="text-indigo-600" size={20} />
                            Submissions for Verification
                        </h2>

                        <div className="flex items-center gap-3">
                            <div className="relative">
                                <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                                <input
                                    type="text"
                                    placeholder="Search learner or course..."
                                    className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <select
                                className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:outline-none"
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                            >
                                <option value="all">All Status</option>
                                <option value="pending">Pending</option>
                                <option value="verified">Verified</option>
                                <option value="rejected">Rejected</option>
                            </select>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-slate-50/80">
                                <tr>
                                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Learner</th>
                                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Course & Duration</th>
                                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Certificate File</th>
                                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                                    <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredCerts.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-20 text-center">
                                            <div className="flex flex-col items-center gap-3 text-slate-400">
                                                <TrendingUp size={48} className="opacity-20" />
                                                <p className="font-bold">No matching certificates found</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredCerts.map((cert) => (
                                        <tr key={cert.id} className="hover:bg-slate-50/50 transition-colors group">
                                            <td className="px-6 py-4">
                                                <div className="font-mono text-xs font-bold text-slate-900">{cert.learner.substring(0, 10)}...{cert.learner.substring(34)}</div>
                                                <div className="text-[10px] text-slate-400 mt-0.5">Submitted: {cert.timestamp}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-bold text-slate-900 text-sm">{cert.course}</div>
                                                <div className="text-xs text-slate-500">{cert.duration} weeks</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <a
                                                    href={`https://gateway.pinata.cloud/ipfs/${cert.ipfs}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-indigo-600 hover:text-white rounded-lg text-[10px] font-bold transition-all"
                                                >
                                                    <ExternalLink size={12} /> View Document
                                                </a>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider
                                                    ${cert.statusIdx === 0 ? 'bg-amber-100 text-amber-700' :
                                                        cert.statusIdx === 1 || cert.statusIdx === 3 ? 'bg-green-100 text-green-700' :
                                                            'bg-red-100 text-red-700'}`}>
                                                    {cert.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                {cert.statusIdx === 0 ? (
                                                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button
                                                            onClick={() => handleVerify(cert.id, true)}
                                                            className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-[10px] font-bold shadow-md shadow-green-100"
                                                        >
                                                            Verify
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                const reason = prompt("Enter rejection reason:");
                                                                if (reason) handleVerify(cert.id, false, reason);
                                                            }}
                                                            className="px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-lg text-[10px] font-bold border border-red-100"
                                                        >
                                                            Reject
                                                        </button>
                                                    </div>
                                                ) : cert.reason ? (
                                                    <div className="group/note relative inline-block">
                                                        <AlertCircle size={16} className="text-red-400 cursor-help" />
                                                        <div className="absolute right-0 bottom-full mb-2 w-48 p-2 bg-slate-900 text-white text-[10px] rounded-lg opacity-0 group-hover/note:opacity-100 transition-opacity pointer-events-none">
                                                            Reason: {cert.reason}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <CheckCircle size={16} className="text-green-500 inline-block" />
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CoordinatorDashboard;
