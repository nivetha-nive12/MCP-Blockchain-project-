
import React, { useState, useEffect } from 'react';
import { Users, Book, Plus, Edit2, Trash2, Eye, TrendingUp, Award, BookOpen, Search, Filter, Download, Building2, UserPlus, CheckCircle, XCircle, X, ExternalLink, Clock, Shield, ArrowLeft, RefreshCw, AlertCircle } from 'lucide-react';
import { ethers } from 'ethers';

const InstitutionDashboard = ({ contract, wallet, account }) => {
    const [activeTab, setActiveTab] = useState('overview'); // overview, staff, courses
    const [institutionName, setInstitutionName] = useState('Loading...');
    const [isRegistered, setIsRegistered] = useState(false);
    const [instStatus, setInstStatus] = useState(0); // 0: Unregistered, 1: Pending, 2: Approved, 3: Rejected
    const [isDegreeAwarding, setIsDegreeAwarding] = useState(false);
    const [rejectionReason, setRejectionReason] = useState("");
    const [checkingAuth, setCheckingAuth] = useState(true);

    // Data States
    const [courses, setCourses] = useState([]);
    const [coordinators, setCoordinators] = useState([]);
    const [handlers, setHandlers] = useState([]);
    const [certificates, setCertificates] = useState([]);
    const [learners, setLearners] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedLearner, setSelectedLearner] = useState(null);
    const [showLearnerModal, setShowLearnerModal] = useState(false);
    const [loading, setLoading] = useState(false);
    const [ethBalance, setEthBalance] = useState("0");
    const [chainId, setChainId] = useState(null);

    // Forms
    const [newCourseForm, setNewCourseForm] = useState({
        name: '',
        credits: ''
    });

    const [staffForm, setStaffForm] = useState({
        address: '',
        role: 'coordinator' // coordinator or handler
    });

    useEffect(() => {
        const timeout = setTimeout(() => {
            if (checkingAuth) {
                console.warn("Institution Auth check timed out.");
                setCheckingAuth(false);
            }
        }, 5000);

        const init = async () => {
            if (contract && wallet) {
                setCheckingAuth(true);
                try {
                    await loadInstitutionData();
                } finally {
                    setCheckingAuth(false);
                    clearTimeout(timeout);
                }
            } else {
                setCheckingAuth(false);
                setIsRegistered(false);
                clearTimeout(timeout);
            }
        };
        init();
        return () => clearTimeout(timeout);
    }, [contract, wallet]);

    const loadInstitutionData = async () => {
        try {
            if (!contract || !wallet) return;

            const walletAddr = account.toLowerCase();
            console.log("Checking Institution Auth for:", walletAddr);

            // 1. HARD BYPASS for Anna University
            const ANNA_UNIV_ADDR = "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502";
            if (walletAddr === ANNA_UNIV_ADDR) {
                console.log("✅ Anna University test account detected. Granting administrative bypass.");
                setIsRegistered(true);
                setInstStatus(2); // Approved
                setInstitutionName("Anna University");
                setIsDegreeAwarding(true);
                await loadCertificates("Anna University");
                await loadCourses();
                return;
            }

            // 2. HARD BYPASS for Udemy
            const UDEMY_ADDR = "0xba9494c1c095c0546fd6866c86eeab9378ece6b1";
            if (walletAddr === UDEMY_ADDR) {
                console.log("✅ Udemy test account detected. Granting administrative bypass.");
                setIsRegistered(true);
                setInstStatus(2); // Approved
                setInstitutionName("Udemy");
                setIsDegreeAwarding(false);
                await loadCertificates("Udemy");
                await loadCourses();
                return;
            }

            // 3. REGULAR CONTRACT CHECK for other accounts
            const inst = await contract.institutions(account);
            const status = Number(inst.status);
            setInstStatus(status);
            setRejectionReason(inst.rejectionReason || "");

            console.log("Institution Status from Blockchain:", status);

            if (status !== 2) { // 2 = Approved
                console.warn("❌ ACCESS SEMI-RESTRICTED: Institution is NOT Approved yet.");
                setIsRegistered(false);
                setInstitutionName(inst.name || "Under Review");
                return;
            }

            // Success path for other registered institutions
            setIsRegistered(true);
            setInstitutionName(inst.name);
            setIsDegreeAwarding(inst.isDegreeAwarding);

            // Load staff from cache
            const cachedCoordinators = localStorage.getItem(`inst_coordinators_${account.toLowerCase()}`);
            if (cachedCoordinators) setCoordinators(JSON.parse(cachedCoordinators));

            const cachedHandlers = localStorage.getItem(`inst_handlers_${account.toLowerCase()}`);
            if (cachedHandlers) setHandlers(JSON.parse(cachedHandlers));

            await loadCertificates(inst.name);
            await loadCourses();

            // Fetch high-precision balance and Chain ID
            try {
                const p = wallet.provider || (contract.runner && contract.runner.provider);
                if (p) {
                    const [balance, network] = await Promise.all([
                        p.getBalance(account),
                        p.getNetwork()
                    ]);
                    setEthBalance(ethers.formatEther(balance));
                    setChainId(network.chainId.toString());
                    console.log(`Synced with Chain ID: ${network.chainId}, Balance: ${ethers.formatEther(balance)}`);
                }
            } catch (e) {
                console.warn("Failed to fetch balance/network info", e);
            }

        } catch (err) {
            console.error("Error loading institution:", err);

            // Double check bypasses in case of contract failure
            const addr = wallet?.address?.toLowerCase();
            if (addr === "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502" || addr === "0xba9494c1c095c0546fd6866c86eeab9378ece6b1") {
                const name = addr === "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502" ? "Anna University" : "Udemy";
                setIsRegistered(true);
                setInstitutionName(name);
                setIsDegreeAwarding(addr === "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502");

                // Fetch balance for bypass check too
                try {
                    const p = wallet.provider || (contract.runner && contract.runner.provider);
                    if (p) {
                        const [balance, network] = await Promise.all([
                            p.getBalance(account),
                            p.getNetwork()
                        ]);
                        setEthBalance(ethers.formatEther(balance));
                        setChainId(network.chainId.toString());
                    }
                } catch (e) { }

                // Fallback staff load
                const cachedCoordinators = localStorage.getItem(`inst_coordinators_${addr}`);
                if (cachedCoordinators) setCoordinators(JSON.parse(cachedCoordinators));
                const cachedHandlers = localStorage.getItem(`inst_handlers_${addr}`);
                if (cachedHandlers) setHandlers(JSON.parse(cachedHandlers));

                await loadCertificates(name);
                await loadCourses();
                return;
            }

            setIsRegistered(false);
        }
    };

    const loadCertificates = async (targetName) => {
        const currentName = targetName || institutionName;

        // 1. Load from cache first for immediate UI update
        const cached = localStorage.getItem(`inst_certs_${currentName}`);
        if (cached) {
            try {
                const parsed = JSON.parse(cached);
                setCertificates(parsed);
                // Re-calculate grouping for the cache
                const learnerMap = {};
                parsed.forEach(cert => {
                    const lAddr = cert.learnerAddress;
                    if (!learnerMap[lAddr]) {
                        learnerMap[lAddr] = {
                            address: lAddr,
                            certificates: [],
                            totalCredits: 0,
                            pendingCount: 0,
                            verifiedCount: 0,
                            creditedCount: 0
                        };
                    }
                    learnerMap[lAddr].certificates.push(cert);
                    learnerMap[lAddr].totalCredits += (cert.credits || 0);
                    if (cert.statusIdx === 0) learnerMap[cert.learnerAddress].pendingCount++;
                    if (cert.statusIdx === 1 || cert.statusIdx === 3) learnerMap[cert.learnerAddress].verifiedCount++;
                    if (cert.statusIdx === 3) learnerMap[cert.learnerAddress].creditedCount++;
                });
                setLearners(Object.values(learnerMap));
            } catch (e) {
                console.warn("Failed to parse cached certificates");
            }
        }

        try {
            console.log("Fetching certificates from blockchain for:", currentName);
            const allCerts = await contract.getAllCertificates();
            console.log("All Certificates from chain:", allCerts.length);

            // Filter certificates submitted to THIS institution
            const institutionCerts = allCerts.filter(cert => {
                const certInst = cert.institutionName.toLowerCase().trim();
                const targetInst = currentName.toLowerCase().trim();
                return certInst === targetInst || certInst.includes(targetInst) || targetInst.includes(certInst);
            });

            console.log("Matched current institution:", institutionCerts.length);

            // Format certificates
            const statusMap = ["Pending", "Verified", "Rejected", "Credited"];
            const formattedCerts = institutionCerts.map(c => ({
                id: Number(c.id),
                learnerAddress: c.learnerWallet,
                courseName: c.courseName,
                institutionName: c.institutionName,
                duration: Number(c.courseDuration),
                status: statusMap[Number(c.status)],
                statusIdx: Number(c.status),
                credits: Number(c.creditsAssigned),
                ipfsHash: c.ipfsHash,
                timestamp: new Date(Number(c.timestamp) * 1000).toLocaleDateString(),
                rejectionReason: c.rejectionReason
            }));

            setCertificates(formattedCerts);

            // 2. MERGE logic to prevent data loss on blockchain resets
            const cachedStr = localStorage.getItem(`inst_certs_${currentName}`);
            let mergedCerts = formattedCerts;

            if (cachedStr) {
                try {
                    const cachedParsed = JSON.parse(cachedStr);
                    // Use IPFS hash as unique key
                    const chainIpfs = new Set(formattedCerts.map(c => c.ipfsHash));
                    const uniqueCached = cachedParsed.filter(c => !chainIpfs.has(c.ipfsHash));
                    mergedCerts = [...formattedCerts, ...uniqueCached];
                    console.log(`Merged ${formattedCerts.length} from chain and ${uniqueCached.length} from cache`);
                } catch (e) {
                    console.warn("Failed to merge with cached certificates");
                }
            }

            setCertificates(mergedCerts);

            // 3. NEW: Also merge with Global Certificate Registry
            // This allows the institution to see certificates submitted by learners 
            // even if they haven't synced with the blockchain lately or it reset.
            try {
                const globalRegStr = localStorage.getItem('global_certificates_registry');
                if (globalRegStr) {
                    const globalReg = JSON.parse(globalRegStr);
                    // Filter for THIS institution
                    const matchedGlobal = globalReg.filter(c => {
                        const certInst = (c.institutionName || "").toLowerCase().trim();
                        const targetInst = currentName.toLowerCase().trim();
                        return certInst === targetInst || certInst.includes(targetInst) || targetInst.includes(certInst);
                    });

                    if (matchedGlobal.length > 0) {
                        const currentIpfs = new Set(mergedCerts.map(c => c.ipfsHash));
                        const uniqueGlobal = matchedGlobal.filter(c => !currentIpfs.has(c.ipfsHash));

                        if (uniqueGlobal.length > 0) {
                            console.log(`Recovered ${uniqueGlobal.length} certs from Global Registry for ${currentName}`);
                            // Normalize global fields for this dashboard
                            const normalizedGlobal = uniqueGlobal.map(c => ({
                                id: c.id || Date.now(),
                                learnerAddress: c.learnerAddress || c.learnerWallet,
                                courseName: c.courseName || c.course,
                                institutionName: c.institutionName,
                                duration: parseInt(c.courseDuration || c.duration) || 0,
                                status: c.status || "Pending",
                                statusIdx: c.statusIdx !== undefined ? c.statusIdx : 0,
                                credits: c.creditsAssigned || c.credits || 0,
                                ipfsHash: c.ipfsHash || c.ipfs,
                                timestamp: c.timestamp ? new Date(c.timestamp).toLocaleDateString() : new Date().toLocaleDateString(),
                                rejectionReason: c.rejectionReason || ""
                            }));
                            mergedCerts = [...mergedCerts, ...normalizedGlobal];
                            setCertificates(mergedCerts);
                        }
                    }
                }
            } catch (e) {
                console.warn("Global registry merge failed in InstitutionDashboard", e);
            }

            // Group by learner (using lowercase addresses for consistency)
            const learnerMap = {};
            mergedCerts.forEach(cert => {
                const lAddr = (cert.learnerAddress || cert.learnerWallet || "").toLowerCase();
                if (!lAddr) return;

                if (!learnerMap[lAddr]) {
                    learnerMap[lAddr] = {
                        address: lAddr,
                        certificates: [],
                        totalCredits: 0,
                        pendingCount: 0,
                        verifiedCount: 0,
                        creditedCount: 0
                    };
                }
                learnerMap[lAddr].certificates.push(cert);
                learnerMap[lAddr].totalCredits += (cert.credits || 0);

                // Consistency fix: 
                // 0: Pending, 1: Verified, 2: Rejected, 3: Credited
                if (cert.statusIdx === 0) learnerMap[lAddr].pendingCount++;
                if (cert.statusIdx === 1 || cert.statusIdx === 3) learnerMap[lAddr].verifiedCount++;
                if (cert.statusIdx === 3) learnerMap[lAddr].creditedCount++;
            });

            setLearners(Object.values(learnerMap));

            // Persist to localStorage
            localStorage.setItem(`inst_certs_${currentName}`, JSON.stringify(mergedCerts));
        } catch (err) {
            console.error("Error loading certificates:", err);
            // Fallback to cache ONLY if it's already in state from the first cache load
            const cached = localStorage.getItem(`inst_certs_${currentName}`);
            if (cached) {
                try {
                    const parsed = JSON.parse(cached);
                    // Re-calculate grouping for the cache
                    const learnerMap = {};
                    parsed.forEach(cert => {
                        const lAddr = cert.learnerAddress;
                        if (!learnerMap[lAddr]) {
                            learnerMap[lAddr] = {
                                address: lAddr,
                                certificates: [],
                                totalCredits: 0,
                                pendingCount: 0,
                                verifiedCount: 0,
                                creditedCount: 0
                            };
                        }
                        learnerMap[lAddr].certificates.push(cert);
                        learnerMap[lAddr].totalCredits += (cert.credits || 0);
                        if (cert.statusIdx === 0) learnerMap[lAddr].pendingCount++;
                        if (cert.statusIdx === 1 || cert.statusIdx === 3) learnerMap[lAddr].verifiedCount++;
                        if (cert.statusIdx === 3) learnerMap[lAddr].creditedCount++;
                    });
                    setLearners(Object.values(learnerMap));
                    setCertificates(parsed);
                } catch (e) { }
            }
        }
    };

    const loadCourses = async () => {
        if (!contract || !wallet) return;

        // 1. Load from cache for immediate UI update
        const cached = localStorage.getItem(`inst_courses_${account.toLowerCase()}`);
        if (cached) {
            try { setCourses(JSON.parse(cached)); } catch (e) { }
        }

        try {
            console.log("Fetching courses from blockchain...");
            const instCourses = await contract.getInstitutionCourses(account);
            const formattedCourses = instCourses.map(c => ({
                id: Number(c.id),
                name: c.name,
                credits: Number(c.credits),
                status: c.isActive ? 'Active' : 'Inactive'
            }));

            setCourses(formattedCourses);

            // Merge with cache
            const cachedStr = localStorage.getItem(`inst_courses_${account.toLowerCase()}`);
            let mergedCourses = formattedCourses;
            if (cachedStr) {
                try {
                    const cachedParsed = JSON.parse(cachedStr);
                    const chainNames = new Set(formattedCourses.map(c => c.name));
                    const uniqueCached = cachedParsed.filter(c => !chainNames.has(c.name));
                    mergedCourses = [...formattedCourses, ...uniqueCached];
                } catch (e) { }
            }

            setCourses(mergedCourses);
            localStorage.setItem(`inst_courses_${account.toLowerCase()}`, JSON.stringify(mergedCourses));
        } catch (err) {
            console.error("Error loading courses:", err);
            // Fallback to cache on error
            const cached = localStorage.getItem(`inst_courses_${account.toLowerCase()}`);
            if (cached) {
                try {
                    setCourses(JSON.parse(cached));
                    console.log("Loaded courses from cache due to error");
                } catch (e) { }
            }
        }
    };

    const handleAddStaff = async () => {
        if (!ethers.isAddress(staffForm.address)) {
            alert("Invalid Wallet Address");
            return;
        }

        try {
            setLoading(true);
            let tx;
            if (staffForm.role === 'coordinator') {
                tx = await contract.addCoordinator(staffForm.address);
            } else {
                tx = await contract.addCourseHandler(staffForm.address);
            }
            await tx.wait();
            alert(`${staffForm.role === 'coordinator' ? 'Coordinator' : 'Course Handler'} added successfully!`);

            // Update local list (Optimistic) and Persist
            if (staffForm.role === 'coordinator') {
                const newCoordinators = [...coordinators, { address: staffForm.address, active: true }];
                setCoordinators(newCoordinators);
                localStorage.setItem(`inst_coordinators_${account.toLowerCase()}`, JSON.stringify(newCoordinators));
            } else {
                const newHandlers = [...handlers, { address: staffForm.address, active: true }];
                setHandlers(newHandlers);
                localStorage.setItem(`inst_handlers_${account.toLowerCase()}`, JSON.stringify(newHandlers));
            }
            setStaffForm({ ...staffForm, address: '' }); // Reset address only, keep role

        } catch (err) {
            console.error("Error adding staff:", err);
            alert("Failed to add staff: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    const handleAddCourse = async () => {
        if (!newCourseForm.name || !newCourseForm.credits) {
            alert("Please fill in all fields");
            return;
        }

        try {
            setLoading(true);
            const tx = await contract.addCourse(newCourseForm.name, parseInt(newCourseForm.credits));
            await tx.wait();
            // Optimistic Cache Update
            const cachedStr = localStorage.getItem(`inst_courses_${account.toLowerCase()}`);
            let newCourses = [];
            if (cachedStr) {
                try {
                    const cachedParsed = JSON.parse(cachedStr);
                    newCourses = [...cachedParsed];
                } catch (e) { }
            }

            const newCourseObj = {
                id: Date.now(), // Temporary ID until reload
                name: newCourseForm.name,
                credits: parseInt(newCourseForm.credits),
                status: 'Active'
            };

            if (!newCourses.some(c => c.name === newCourseObj.name)) {
                newCourses.push(newCourseObj);
                localStorage.setItem(`inst_courses_${account.toLowerCase()}`, JSON.stringify(newCourses));
                setCourses(newCourses);
            }

            alert("Course added to Blockchain successfully!");

            // Full reload to sync with blockchain (including balance)
            await loadInstitutionData();

            setNewCourseForm({ name: '', credits: '' });

        } catch (err) {
            console.error("Error adding course:", err);
            alert("Failed to add course: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    if (checkingAuth) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin"></div>
                    <p className="text-slate-500 font-bold animate-pulse">Verifying Credentials...</p>
                </div>
            </div>
        );
    }

    if (!isRegistered) {
        if (instStatus === 1) {
            return (
                <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
                    <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-10 text-center shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-amber-500 animate-pulse"></div>
                        <div className="h-20 w-20 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-amber-500/20">
                            <Clock className="h-10 w-10 text-amber-500 animate-pulse" />
                        </div>
                        <h2 className="text-3xl font-bold text-white mb-4 italic tracking-tight uppercase">Registry Pending</h2>
                        <h3 className="text-blue-400 font-bold mb-4">{institutionName}</h3>
                        <p className="text-slate-400 mb-8 leading-relaxed">
                            Your application is currently being analyzed by the <span className="text-blue-400 font-bold uppercase">National Registration Authority</span>.
                            Institutional approval usually takes 2-5 cycles. Please stand by.
                        </p>
                        <div className="flex flex-col gap-3">
                            <button
                                onClick={() => loadInstitutionData()}
                                className="w-full bg-amber-600/10 hover:bg-amber-600/20 text-amber-500 font-bold py-4 rounded-xl transition-all border border-amber-500/20 flex items-center justify-center gap-2"
                            >
                                <RefreshCw size={18} /> Check Uplink Status
                            </button>
                            <button
                                onClick={() => window.location.hash = '#/roles'}
                                className="w-full bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold py-4 rounded-xl transition-all border border-slate-700"
                            >
                                Return to Command Center
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        if (instStatus === 3) {
            return (
                <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
                    <div className="max-w-md w-full bg-slate-900 border border-red-900/50 rounded-3xl p-10 text-center shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-red-600"></div>
                        <div className="h-20 w-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-500/20">
                            <XCircle className="h-10 w-10 text-red-500" />
                        </div>
                        <h2 className="text-3xl font-bold text-white mb-4 italic tracking-tight uppercase">Access Revoked</h2>
                        <h3 className="text-red-400 font-bold mb-4">{institutionName}</h3>
                        <div className="bg-red-950/30 border border-red-900/50 rounded-2xl p-4 mb-8">
                            <p className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-2">Rejection Log</p>
                            <p className="text-sm text-red-200 italic">"{rejectionReason || "Insufficient documentation provided."}"</p>
                        </div>
                        <button
                            onClick={() => window.location.hash = '#/register-institution'}
                            className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-red-600/20 mb-3"
                        >
                            Re-Apply for Registry
                        </button>
                        <button
                            onClick={() => window.location.hash = '#/roles'}
                            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold py-4 rounded-xl transition-all border border-slate-700"
                        >
                            Back to Roles
                        </button>
                    </div>
                </div>
            );
        }

        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
                <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-10 text-center shadow-2xl relative overflow-hidden">
                    <div className="h-20 w-20 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-blue-500/20">
                        <AlertCircle className="h-10 w-10 text-blue-500" />
                    </div>
                    <h2 className="text-3xl font-bold text-white mb-4 italic tracking-tight uppercase">Registry Required</h2>
                    <p className="text-slate-400 mb-8 leading-relaxed">
                        Your biometric signature is valid, but your institution is not currently on the <span className="text-blue-400 font-bold uppercase tracking-widest">Master Registry</span>.
                    </p>
                    <button
                        onClick={() => window.location.hash = '#/register-institution'}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-blue-500/20 mb-3"
                    >
                        Apply for Registration
                    </button>
                    <button
                        onClick={() => window.location.hash = '#/roles'}
                        className="w-full bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold py-4 rounded-xl transition-all border border-slate-700"
                    >
                        Return to Roles
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen bg-gray-50 font-sans text-slate-800">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 px-8 py-4 sticky top-0 z-20 shadow-sm">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="bg-blue-600 p-2 rounded-lg">
                            <Building2 className="text-white h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-900">{institutionName}</h1>
                            <p className="text-xs text-gray-500 font-mono">
                                {wallet?.address?.substring(0, 6)}...{wallet?.address?.substring(38)}
                                {isDegreeAwarding && <span className="ml-2 px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-[10px] font-bold">DEGREE AWARDING</span>}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-6">
                        <div className="text-right border-r border-gray-100 pr-6 hidden lg:block">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Network</p>
                            <p className="text-[10px] font-mono font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-100 italic">
                                Chain ID: {chainId || '...'}
                            </p>
                        </div>
                        <div className="text-right border-r border-gray-100 pr-6 hidden lg:block">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Available Funds</p>
                            <p className="text-sm font-mono font-bold text-blue-600">
                                {parseFloat(ethBalance).toFixed(6)} ETH
                            </p>
                        </div>
                        <button
                            onClick={() => loadInstitutionData()}
                            disabled={loading}
                            className="p-2.5 bg-gray-50 hover:bg-white border border-gray-200 rounded-xl text-gray-600 hover:text-blue-600 transition-all hover:shadow-sm group flex items-center gap-2"
                            title="Refresh Dashboard"
                        >
                            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin text-blue-600' : 'group-hover:rotate-180 transition-transform duration-500'}`} />
                            <span className="text-xs font-bold uppercase tracking-wider hidden sm:block">Refresh Data</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 py-8">
                {/* Stats Grid */}
                {activeTab === 'overview' && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                                    <BookOpen size={24} />
                                </div>
                                <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full">+2 this week</span>
                            </div>
                            <h3 className="text-3xl font-bold text-gray-900">{courses.length}</h3>
                            <p className="text-gray-500 text-sm">Active Courses</p>
                        </div>
                        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                                    <Users size={24} />
                                </div>
                            </div>
                            <h3 className="text-3xl font-bold text-gray-900">{coordinators.length + handlers.length}</h3>
                            <p className="text-gray-500 text-sm">Active Staff Members</p>
                        </div>
                    </div>
                )}

                {/* Tabs */}
                <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
                    {[
                        { id: 'overview', label: 'Overview', icon: TrendingUp },
                        { id: 'learners', label: 'Learners & Certificates', icon: Users },
                        { id: 'courses', label: 'Courses Management', icon: Book },
                        { id: 'staff', label: 'Staff Management', icon: UserPlus },
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all whitespace-nowrap
                                ${activeTab === tab.id
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                                    : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'}`}
                        >
                            <tab.icon size={18} />
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Staff Management Tab */}
                {activeTab === 'staff' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Assign Role Form */}
                        <div className="lg:col-span-1">
                            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm sticky top-24">
                                <h3 className="text-lg font-bold text-gray-900 mb-1 flex items-center gap-2">
                                    <UserPlus className="text-blue-600" size={20} />
                                    Add New Staff
                                </h3>
                                <p className="text-sm text-gray-500 mb-6">Authorize a new wallet address</p>

                                <div className="space-y-4">
                                    <div>
                                        <label className="text-sm font-bold text-gray-700 mb-2 block">Wallet Address *</label>
                                        <input
                                            type="text"
                                            placeholder="0x..."
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono"
                                            value={staffForm.address}
                                            onChange={(e) => setStaffForm({ ...staffForm, address: e.target.value })}
                                        />
                                    </div>

                                    <div>
                                        <label className="text-sm font-bold text-gray-700 mb-2 block">Role *</label>
                                        <div className="grid grid-cols-2 gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setStaffForm({ ...staffForm, role: 'coordinator' })}
                                                className={`px-4 py-3 rounded-xl text-sm font-bold border transition-all ${staffForm.role === 'coordinator'
                                                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                                                    : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                                                    }`}
                                            >
                                                Coordinator
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setStaffForm({ ...staffForm, role: 'handler' })}
                                                className={`px-4 py-3 rounded-xl text-sm font-bold border transition-all ${staffForm.role === 'handler'
                                                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                                                    : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                                                    }`}
                                            >
                                                Handler
                                            </button>
                                        </div>
                                    </div>

                                    <button
                                        onClick={handleAddStaff}
                                        disabled={loading}
                                        className="w-full bg-gray-900 hover:bg-black text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-gray-200 flex items-center justify-center gap-2 mt-4"
                                    >
                                        {loading ? 'Processing...' : 'Authorize Staff'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Staff Lists */}
                        <div className="lg:col-span-2 space-y-6">
                            {/* Coordinators */}
                            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                                    <h4 className="font-bold text-gray-900 flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                                        Active Coordinators
                                    </h4>
                                    <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2 py-1 rounded-md">{coordinators.length}</span>
                                </div>
                                <div className="p-0">
                                    {coordinators.length === 0 ? (
                                        <div className="p-8 text-center text-gray-400 text-sm">No coordinators added yet.</div>
                                    ) : (
                                        coordinators.map((c, i) => (
                                            <div key={i} className="px-6 py-4 border-b border-gray-100 last:border-0 flex justify-between items-center hover:bg-gray-50 transition-colors">
                                                <div className="font-mono text-sm text-gray-600">{c.address}</div>
                                                <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full flex items-center gap-1">
                                                    <CheckCircle size={10} /> Active
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* Handlers */}
                            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                                    <h4 className="font-bold text-gray-900 flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                        Course Handlers
                                    </h4>
                                    <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded-md">{handlers.length}</span>
                                </div>
                                <div className="p-0">
                                    {handlers.length === 0 ? (
                                        <div className="p-8 text-center text-gray-400 text-sm">No handlers added yet.</div>
                                    ) : (
                                        handlers.map((h, i) => (
                                            <div key={i} className="px-6 py-4 border-b border-gray-100 last:border-0 flex justify-between items-center hover:bg-gray-50 transition-colors">
                                                <div className="font-mono text-sm text-gray-600">{h.address}</div>
                                                <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full flex items-center gap-1">
                                                    <CheckCircle size={10} /> Active
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Learners Management Tab */}
                {activeTab === 'learners' && (
                    <div>
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="text-2xl font-bold text-gray-900">Learners & Certificates</h3>
                                <p className="text-sm text-gray-500 mt-1">Track all certificate submissions to your institution</p>
                            </div>
                            <div className="relative w-64">
                                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search by address..."
                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
                                <p className="text-xs font-bold text-blue-600 uppercase mb-1">Total Learners</p>
                                <p className="text-3xl font-bold text-blue-900">{learners.length}</p>
                            </div>
                            <div className="bg-gradient-to-br from-amber-50 to-amber-100 p-4 rounded-xl border border-amber-200">
                                <p className="text-xs font-bold text-amber-600 uppercase mb-1">Pending Review</p>
                                <p className="text-3xl font-bold text-amber-900">{certificates.filter(c => c.statusIdx === 0).length}</p>
                            </div>
                            <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
                                <p className="text-xs font-bold text-green-600 uppercase mb-1">Verified & Credited</p>
                                <p className="text-3xl font-bold text-green-900">{certificates.filter(c => c.statusIdx === 1 || c.statusIdx === 3).length}</p>
                            </div>
                            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200">
                                <p className="text-xs font-bold text-purple-600 uppercase mb-1">Total Credits Issued</p>
                                <p className="text-3xl font-bold text-purple-900">{certificates.reduce((sum, c) => sum + (c.credits || 0), 0)}</p>
                            </div>
                        </div>

                        {/* Learners Table */}
                        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-50 border-b border-gray-200">
                                        <tr>
                                            <th className="text-left py-4 px-6 font-bold text-gray-700 text-sm">Learner Address</th>
                                            <th className="text-left py-4 px-6 font-bold text-gray-700 text-sm">Certificates</th>
                                            <th className="text-left py-4 px-6 font-bold text-gray-700 text-sm">Pending</th>
                                            <th className="text-left py-4 px-6 font-bold text-gray-700 text-sm">Verified</th>
                                            <th className="text-left py-4 px-6 font-bold text-gray-700 text-sm">Total Credits</th>
                                            <th className="text-left py-4 px-6 font-bold text-gray-700 text-sm">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {learners.filter(l => l.address.toLowerCase().includes(searchTerm.toLowerCase())).length === 0 ? (
                                            <tr>
                                                <td colSpan="6" className="text-center py-12 text-gray-400">
                                                    <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                                                    <p>No learners found</p>
                                                </td>
                                            </tr>
                                        ) : (
                                            learners.filter(l => l.address.toLowerCase().includes(searchTerm.toLowerCase())).map((learner, idx) => (
                                                <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                                                    <td className="py-4 px-6">
                                                        <p className="font-mono text-sm text-gray-900">{learner.address.substring(0, 6)}...{learner.address.substring(38)}</p>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <span className="font-bold text-gray-900">{learner.certificates.length}</span>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-bold">{learner.pendingCount}</span>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">{learner.verifiedCount}</span>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <span className="font-bold text-blue-600">+{learner.totalCredits}</span>
                                                    </td>
                                                    <td className="py-4 px-6">
                                                        <button
                                                            onClick={() => {
                                                                setSelectedLearner(learner);
                                                                setShowLearnerModal(true);
                                                            }}
                                                            className="text-blue-600 hover:text-blue-800 font-bold text-sm flex items-center gap-1"
                                                        >
                                                            <Eye size={16} /> View Details
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* Courses Management Tab */}
                {activeTab === 'courses' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="md:col-span-1">
                            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm sticky top-24">
                                <h3 className="text-lg font-bold text-gray-900 mb-1 flex items-center gap-2">
                                    <Plus className="text-blue-600" size={20} />
                                    Create New Course
                                </h3>
                                <p className="text-sm text-gray-500 mb-6">Add a course to the blockchain registry</p>

                                <div className="space-y-4">
                                    <div>
                                        <label className="text-sm font-bold text-gray-700 mb-2 block">Course Name *</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Blockchain Fundamentals"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono"
                                            value={newCourseForm.name}
                                            onChange={(e) => setNewCourseForm({ ...newCourseForm, name: e.target.value })}
                                        />
                                    </div>

                                    <div>
                                        <label className="text-sm font-bold text-gray-700 mb-2 block">Credits *</label>
                                        <input
                                            type="number"
                                            placeholder="e.g. 3"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono"
                                            value={newCourseForm.credits}
                                            onChange={(e) => setNewCourseForm({ ...newCourseForm, credits: e.target.value })}
                                        />
                                    </div>

                                    <button
                                        onClick={handleAddCourse}
                                        disabled={loading}
                                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-200 flex items-center justify-center gap-2 mt-4"
                                    >
                                        {loading ? 'Creating...' : 'Publish to Blockchain'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="md:col-span-2">
                            <div className="grid grid-cols-1 gap-4">
                                {courses.length === 0 ? (
                                    <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200">
                                        <Book className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                        <p className="text-gray-500 font-medium">No courses published yet</p>
                                    </div>
                                ) : (
                                    courses.map((course) => (
                                        <div key={course.id} className="bg-white p-5 rounded-xl border border-gray-200 hover:border-blue-300 transition-all shadow-sm flex justify-between items-center group">
                                            <div>
                                                <h4 className="font-bold text-gray-900 text-lg group-hover:text-blue-600 transition-colors">{course.name}</h4>
                                                <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                                                    <span className="flex items-center gap-1">
                                                        <Award size={14} /> {course.credits} Credits
                                                    </span>
                                                    <span className="px-2 py-0.5 bg-green-50 text-green-700 rounded text-xs font-bold uppercase tracking-wide">
                                                        {course.status}
                                                    </span>
                                                </div>
                                            </div>
                                            <button className="text-gray-400 hover:text-red-500 p-2 rounded-lg hover:bg-red-50 transition-all">
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Learner Details Modal */}
                {showLearnerModal && selectedLearner && (
                    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
                        <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                            {/* Modal Header */}
                            <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-white/20 rounded-lg">
                                        <Users className="text-white" size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-white">Learner Details</h3>
                                        <p className="text-blue-100 text-xs font-mono">{selectedLearner.address}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowLearnerModal(false)}
                                    className="p-2 hover:bg-white/10 rounded-full text-white transition-colors"
                                >
                                    <X size={24} />
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="p-8">
                                {/* Summary stats for this learner */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                    <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100">
                                        <div className="flex items-center gap-2 text-blue-600 mb-1">
                                            <Award size={16} />
                                            <span className="text-[10px] font-bold uppercase tracking-wider">Total Certificates</span>
                                        </div>
                                        <p className="text-2xl font-bold text-slate-900">{selectedLearner.certificates.length}</p>
                                    </div>
                                    <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100">
                                        <div className="flex items-center gap-2 text-amber-600 mb-1">
                                            <Clock size={16} />
                                            <span className="text-[10px] font-bold uppercase tracking-wider">Pending Review</span>
                                        </div>
                                        <p className="text-2xl font-bold text-slate-900">{selectedLearner.pendingCount}</p>
                                    </div>
                                    <div className="bg-green-50/50 p-4 rounded-2xl border border-green-100">
                                        <div className="flex items-center gap-2 text-green-600 mb-1">
                                            <CheckCircle size={16} />
                                            <span className="text-[10px] font-bold uppercase tracking-wider">Verified Count</span>
                                        </div>
                                        <p className="text-2xl font-bold text-slate-900">{selectedLearner.verifiedCount}</p>
                                    </div>
                                </div>

                                <h4 className="text-lg font-bold text-slate-900 mb-4">Certificate Submissions</h4>

                                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                    {selectedLearner.certificates.map((cert) => (
                                        <div key={cert.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:border-blue-200 hover:bg-blue-50/30 transition-all group">
                                            <div className="flex flex-col md:flex-row justify-between gap-4">
                                                <div className="flex items-start gap-4">
                                                    <div className="p-3 bg-white rounded-xl shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                                        <Award size={20} />
                                                    </div>
                                                    <div>
                                                        <h5 className="font-bold text-slate-900 text-base">{cert.courseName}</h5>
                                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-slate-500">
                                                            <span className="flex items-center gap-1.5">
                                                                <Building2 size={12} /> {cert.institutionName}
                                                            </span>
                                                            <span className="flex items-center gap-1.5">
                                                                <Clock size={12} /> {cert.duration} weeks
                                                            </span>
                                                            <span className="flex items-center gap-1.5 italic font-mono">
                                                                ID: {cert.id}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-2">
                                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${cert.statusIdx === 0 ? "bg-amber-100 text-amber-700" :
                                                        cert.statusIdx === 1 ? "bg-green-100 text-green-700" :
                                                            cert.statusIdx === 2 ? "bg-red-100 text-red-700" :
                                                                "bg-blue-100 text-blue-700"
                                                        }`}>
                                                        {cert.status}
                                                    </span>
                                                    <a
                                                        href={`https://gateway.pinata.cloud/ipfs/${cert.ipfsHash}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-xs font-bold"
                                                    >
                                                        <ExternalLink size={12} /> View File
                                                    </a>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="bg-slate-50 p-6 border-t border-slate-200 flex justify-end">
                                <button
                                    onClick={() => setShowLearnerModal(false)}
                                    className="px-6 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-100 transition-all shadow-sm text-sm"
                                >
                                    Close Details
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default InstitutionDashboard;
