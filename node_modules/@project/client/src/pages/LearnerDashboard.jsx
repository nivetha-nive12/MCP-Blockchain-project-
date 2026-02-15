import React, { useState, useEffect } from 'react';
import { Upload, FileCheck, Award, Clock, UserPlus, AlertCircle, CheckSquare, ClipboardList, Building2, TrendingUp, CheckCircle, Copy, ArrowLeft, LogOut, ChevronDown, Send, UserCheck, Shield, MapPin, Trash2, X, ExternalLink, XCircle, RefreshCw } from 'lucide-react';
import { ethers } from 'ethers';
import { uploadFileToPinata } from '../utils/pinata';

const LearnerDashboard = ({ contract, wallet, account }) => {
    const [certs, setCerts] = useState([]);
    const [credits, setCredits] = useState(0);
    const [isRegistered, setIsRegistered] = useState(false); // Default to false to enforce check
    const [loading, setLoading] = useState(false);
    const [diplomaStatus, setDiplomaStatus] = useState(null);
    const [activeTab, setActiveTab] = useState('upload-certificate');
    const [showSubmitModal, setShowSubmitModal] = useState(false);
    const [selectedCertForSubmission, setSelectedCertForSubmission] = useState(null);

    // Stats for cards
    const [stats, setStats] = useState({
        verifiedCredits: 0,
        pendingCerts: 0,
        totalCerts: 0,
        verifiedCerts: 0
    });
    const [registeredInstitutions, setRegisteredInstitutions] = useState([
        { name: "Anna University", address: "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502" },
        { name: "Udemy", address: "0xBA9494c1C095C0546FD6866C86Eeab9378EcE6b1" }
    ]);

    // Form State
    const [formData, setFormData] = useState({
        courseName: "",
        courseId: "",
        institution: "",
        institutionAddress: "",
        duration: "",
        grade: "",
        file: null,
        filePreview: null
    });

    const [availableCourses, setAvailableCourses] = useState([]);
    const [loadingCourses, setLoadingCourses] = useState(false);

    const [isInstitution, setIsInstitution] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);

    useEffect(() => {
        const isConnected = localStorage.getItem('walletConnected') === '1';

        // Timeout to prevent hanging on "Verifying Identity"
        const timeout = setTimeout(() => {
            if (checkingAuth) {
                console.warn("Auth check timed out. Falling back to restricted view.");
                setCheckingAuth(false);
            }
        }, 5000); // 5 seconds timeout

        if (contract && wallet) {
            setCheckingAuth(true);
            const init = async () => {
                try {
                    await checkRegistration();
                    await loadData();
                } catch (e) {
                    console.error("Initialization failed", e);
                } finally {
                    setCheckingAuth(false);
                    clearTimeout(timeout);
                }
            };
            init();
        } else if (!isConnected) {
            // Only fall back to demo data if we are NOT expecting a connection
            loadDemoData();
            setIsRegistered(false);
            setCheckingAuth(false);
            clearTimeout(timeout);
        } else {
            // We are expecting a connection from App.jsx
            // Stay in checkingAuth=true, but the timeout above will save us if it never happens
        }

        return () => clearTimeout(timeout);
    }, [contract, wallet]);

    const checkRegistration = async () => {
        try {
            if (!contract) return;

            // First check if they are an institution
            try {
                const inst = await contract.institutions(account);
                if (inst.isRegistered) {
                    setIsInstitution(true);
                    setIsRegistered(false); // Force restricted view
                    return;
                }
            } catch (instErr) {
                console.warn("Failed to check institution status:", instErr);
            }

            const learner = await contract.learners(account);
            console.log("Learner Verify:", learner.isRegistered);
            setIsRegistered(learner.isRegistered); // Enforce true registration status
            if (learner.diplomaIssued) {
                setDiplomaStatus({
                    date: new Date(Number(learner.diplomaDate) * 1000).toLocaleDateString()
                });
            }
        } catch (err) {
            console.error("Error checking registration:", err);
            setIsRegistered(false); // Fail safe: if error, assume not registered
        }
    };

    const loadDemoData = () => {
        // Demo data matching the screenshot style
        const demoCerts = [
            {
                id: 1, // Draft
                course: "Networks",
                institution: "Birla Institute of Technology",
                duration: "5 months", // String to match screenshot format
                date: new Date().toLocaleDateString(),
                statusIdx: 0, // Draft
                status: "Draft",
                statusColor: "text-amber-600 bg-amber-50",
                credits: 0,
                ipfs: "d3528a73...",
                rejectionReason: ""
            },
            {
                id: 2, // Draft
                course: "Joy of Computing using Python",
                institution: "Indian Institute of Technology Bombay",
                duration: "12 weeks",
                date: new Date().toLocaleDateString(),
                statusIdx: 0, // Draft
                status: "Draft",
                statusColor: "text-amber-600 bg-amber-50",
                credits: 0,
                ipfs: "96f6e6e7...",
                rejectionReason: ""
            },
            {
                id: 3, // Pending
                course: "Social Networks",
                institution: "Delhi University",
                duration: "1 month",
                date: new Date().toLocaleDateString(),
                statusIdx: 1, // Pending
                status: "Pending",
                statusColor: "text-indigo-600 bg-indigo-50",
                credits: 0,
                ipfs: "756623b7...",
                rejectionReason: ""
            },
            {
                id: 4, // Pending
                course: "Introduction to 4.0 and IOT",
                institution: "Indian Institute of Technology Bombay",
                duration: "8 weeks",
                date: new Date().toLocaleDateString(),
                statusIdx: 1, // Pending
                status: "Pending",
                statusColor: "text-indigo-600 bg-indigo-50",
                credits: 0,
                ipfs: "7664b4d2...",
                rejectionReason: ""
            }
        ];
        // Initialize with local drafts + demo fallback
        const savedLocal = JSON.parse(localStorage.getItem('learnerDrafts') || '[]');
        setCerts([...savedLocal, ...demoCerts]);
        setCredits(9);

        // Also set a default institution list for demo mode
        setRegisteredInstitutions([
            { name: "Anna University", address: "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502" },
            { name: "Udemy", address: "0xdD2FD4581271e230360230F9337D5c0430Bf44C0" }
        ]);

        // Calculate stats
        setStats({
            verifiedCredits: 9,
            pendingCerts: 2,
            totalCerts: 4 + savedLocal.length,
            verifiedCerts: 0
        });

        // if (!contract) setIsRegistered(true);
    };

    const loadData = async () => {
        if (!contract || !wallet) return;

        // 0. Immediate Cache Load for instant UI response
        const cached = localStorage.getItem(`learner_certs_${account}`);
        const localDrafts = JSON.parse(localStorage.getItem('learnerDrafts') || '[]');

        // Show everything we have locally first
        if (cached) {
            try {
                const parsed = JSON.parse(cached);
                const chainIpfs = new Set(parsed.map(c => c.ipfs));
                const uniqueDrafts = localDrafts.filter(d => !chainIpfs.has(d.ipfs));
                setCerts([...uniqueDrafts, ...parsed]);
            } catch (e) {
                console.warn("Cache parse failed", e);
                setCerts(localDrafts);
            }
        } else {
            setCerts(localDrafts);
        }

        try {
            setLoading(true);

            // 1. Fetch Registered Institutions
            console.log("Fetching registered institutions...");
            try {
                const [addrs, insts] = await contract.getAllInstitutions();
                const formattedInsts = insts.map((inst, i) => ({
                    address: addrs[i],
                    name: inst.name,
                    isDegreeAwarding: inst.isDegreeAwarding
                }));

                // DEFAULT Institutions for local testing/fallback
                const NEW_UDEMY = "0xBA9494c1C095C0546FD6866C86Eeab9378EcE6b1";
                const OLD_UDEMY = "0xdD2FD4581271e230360230F9337D5c0430Bf44C0";

                const defaultInsts = [
                    { name: "Anna University", address: "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502", isDegreeAwarding: true },
                    { name: "Udemy", address: NEW_UDEMY, isDegreeAwarding: false }
                ];

                // Merge with cached institutions to ensure none are lost on reset
                const cachedInstsStr = localStorage.getItem('registeredInstitutions');

                // Start with blockchain data, but FILTER OUT any 'Udemy' that has the OLD address
                let mergedInsts = formattedInsts.filter(i =>
                    !(i.name === "Udemy" && i.address.toLowerCase() === OLD_UDEMY.toLowerCase())
                );

                // Add from cache if not in current chain, and NOT the old udemy
                if (cachedInstsStr) {
                    try {
                        const cachedInsts = JSON.parse(cachedInstsStr);
                        const currentAddrs = new Set(mergedInsts.map(i => i.address.toLowerCase()));
                        const uniqueCached = cachedInsts.filter(i =>
                            !currentAddrs.has(i.address.toLowerCase()) &&
                            !(i.name === "Udemy" && i.address.toLowerCase() === OLD_UDEMY.toLowerCase())
                        );
                        mergedInsts = [...mergedInsts, ...uniqueCached];
                    } catch (e) { }
                }

                // Add defaults if still not present
                const currentNames = new Set(mergedInsts.map(i => i.name));
                const currentAddrsAfterCache = new Set(mergedInsts.map(i => i.address.toLowerCase()));

                defaultInsts.forEach(def => {
                    if (!currentAddrsAfterCache.has(def.address.toLowerCase()) && !currentNames.has(def.name)) {
                        mergedInsts.push(def);
                    }
                });

                // Final safety: If we have multiple 'Udemy', keep only the one with the NEW address
                if (mergedInsts.filter(i => i.name === "Udemy").length > 1) {
                    mergedInsts = mergedInsts.filter(i =>
                        !(i.name === "Udemy" && i.address.toLowerCase() === OLD_UDEMY.toLowerCase())
                    );
                }

                setRegisteredInstitutions(mergedInsts);
                localStorage.setItem('registeredInstitutions', JSON.stringify(mergedInsts));
            } catch (instErr) {
                console.warn("Failed to fetch institutions, using local cache");
                const cachedInstsStr = localStorage.getItem('registeredInstitutions');
                if (cachedInstsStr) {
                    try {
                        const cached = JSON.parse(cachedInstsStr);
                        const OLD_UDEMY = "0xdD2FD4581271e230360230F9337D5c0430Bf44C0";
                        const filtered = cached.filter(i =>
                            !(i.name === "Udemy" && i.address.toLowerCase() === OLD_UDEMY.toLowerCase())
                        );
                        setRegisteredInstitutions(filtered);
                    } catch (e) {
                        setRegisteredInstitutions([]);
                    }
                } else {
                    // Critical Fallback
                    const defaultInsts = [
                        { name: "Anna University", address: "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502", isDegreeAwarding: true },
                        { name: "Udemy", address: "0xBA9494c1C095C0546FD6866C86Eeab9378EcE6b1", isDegreeAwarding: false }
                    ];
                    setRegisteredInstitutions(defaultInsts);
                }
            }

            // 2. Fetch Learner Info and Certificates
            const learner = await contract.learners(account);
            setCredits(Number(learner.totalCredits));

            const myCertsResult = await contract.getLearnerCertificates(account);

            const statusMap = ["Pending", "Verified (Pending Credits)", "Rejected", "Credits Assigned"];
            const colorMap = ["text-indigo-600 bg-indigo-50", "text-blue-600 bg-blue-50", "text-red-600 bg-red-50", "text-green-600 bg-green-50"];

            const formattedCerts = myCertsResult.map(c => ({
                id: Number(c.id),
                course: c.courseName,
                institution: c.institutionName,
                duration: Number(c.courseDuration) + " weeks",
                date: new Date(Number(c.timestamp) * 1000).toLocaleDateString(),
                statusIdx: Number(c.status) + 1, // Contract 0 (Pending) -> UI 1 (Pending)
                status: statusMap[Number(c.status)] || "Unknown",
                statusColor: colorMap[Number(c.status)] || "text-gray-600",
                credits: Number(c.creditsAssigned),
                ipfs: c.ipfsHash,
                rejectionReason: c.rejectionReason
            }));

            // 3. Final Merge and State Update
            // Logic: 
            // - formatCerts are what we just got from the blockchain.
            // - We also check 'learner_certs_${account}' for any OLD blockchain certs that might have vanished (due to reset).
            // - We also check 'learnerDrafts' for items not yet on chain.

            const cachedChainCertsStr = localStorage.getItem(`learner_certs_${account}`);
            let mergedChainCerts = formattedCerts;

            if (cachedChainCertsStr) {
                try {
                    const cachedChainCerts = JSON.parse(cachedChainCertsStr);
                    const currentChainIpfs = new Set(formattedCerts.map(c => c.ipfs));
                    // Keep items from cache if they are NOT in the current chain (meaning chain was likely reset)
                    const recoveredFromCache = cachedChainCerts.filter(c => !currentChainIpfs.has(c.ipfs));
                    mergedChainCerts = [...formattedCerts, ...recoveredFromCache];
                    console.log(`Recovered ${recoveredFromCache.length} certs from local cache after chain reset.`);
                } catch (e) { console.warn("Merge failed", e); }
            }

            const finalChainIpfs = new Set(mergedChainCerts.map(c => c.ipfs));
            const uniqueDrafts = localDrafts.filter(c => !finalChainIpfs.has(c.ipfs));
            const mergedCerts = [...uniqueDrafts, ...mergedChainCerts];

            setCerts(mergedCerts);
            localStorage.setItem(`learner_certs_${account}`, JSON.stringify(mergedChainCerts));
            localStorage.setItem('learnerDrafts', JSON.stringify(uniqueDrafts)); // Cleanup drafts that are now on chain

            // 4. Update Stats
            const pendingCount = mergedCerts.filter(c => c.statusIdx === 1).length;
            const verifiedCount = mergedCerts.filter(c => c.statusIdx === 4).length;

            setStats({
                verifiedCredits: Number(learner.totalCredits),
                pendingCerts: pendingCount,
                totalCerts: mergedCerts.length,
                verifiedCerts: verifiedCount
            });

        } catch (err) {
            console.error("Blockchain load failed:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleInstitutionChange = async (instName) => {
        const inst = registeredInstitutions.find(i => i.name === instName);
        if (!inst) {
            setFormData(prev => ({ ...prev, institution: "", institutionAddress: "", courseName: "", courseId: "" }));
            setAvailableCourses([]);
            return;
        }

        setFormData(prev => ({
            ...prev,
            institution: instName,
            institutionAddress: inst.address,
            courseName: "",
            courseId: ""
        }));

        setLoadingCourses(true);
        try {
            // 1. Try blockchain
            let chainCourses = [];
            if (contract) {
                try {
                    chainCourses = await contract.getInstitutionCourses(inst.address);
                    chainCourses = chainCourses.map(c => ({
                        id: c.id.toString(),
                        name: c.name,
                        credits: c.credits.toString()
                    }));
                } catch (e) {
                    console.warn("Blockchain course fetch failed", e);
                }
            }

            // 2. Try localStorage (for persistence across resets)
            const cachedStr = localStorage.getItem(`inst_courses_${inst.address.toLowerCase()}`);
            let merged = [...chainCourses];
            if (cachedStr) {
                try {
                    const cached = JSON.parse(cachedStr);
                    const chainNames = new Set(merged.map(c => c.name.toLowerCase()));
                    const uniqueCached = cached.filter(c => !chainNames.has(c.name.toLowerCase()));
                    merged = [...merged, ...uniqueCached];
                } catch (e) { }
            }

            setAvailableCourses(merged);
        } catch (err) {
            console.error("Error fetching courses:", err);
        } finally {
            setLoadingCourses(false);
        }
    };

    const handleRegister = async () => {
        if (!contract) {
            // Demo mode
            alert("Registration initiated! Simulating blockchain transaction...");
            setTimeout(() => {
                setIsRegistered(true);
            }, 1000);
            return;
        }

        try {
            setLoading(true);
            console.log("Starting registration...");
            console.log("Contract target:", contract.target);
            console.log("Wallet address:", wallet?.address);

            // Trigger transaction without hardcoded gas prices to let MetaMask handle it
            const tx = await contract.registerLearner("Learner");

            console.log("Transaction sent:", tx.hash);
            await tx.wait();
            console.log("Transaction confirmed!");

            alert("Registration Successful!");
            setIsRegistered(true);
            loadData(); // Refresh data immediately
        } catch (err) {
            console.error("Registration failed:", err);

            // Detailed error logging
            console.error("Error details:", {
                message: err.message,
                code: err.code,
                reason: err.reason,
                data: err.data
            });

            // Check for common errors
            if (err.message?.includes("Already registered")) {
                alert("You are already registered! Refreshing...");
                setIsRegistered(true);
                loadData();
            } else if (err.message?.includes("user rejected")) {
                alert("Transaction cancelled by user.");
            } else if (err.code === 'CALL_EXCEPTION' || err.code === -32603) {
                alert("Contract Error: The transaction would fail.\n\nPossible reasons:\n1. You may already be registered\n2. Contract not deployed\n3. Wrong network\n\nCheck browser console (F12) for details.");
            } else {
                alert("Registration failed: " + (err.reason || err.message || "Unknown error"));
            }
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setFormData({
                ...formData,
                file: file,
                filePreview: URL.createObjectURL(file)
            });
        }
    };

    const handleUpload = async () => {
        if (!formData.courseName || !formData.institution || !formData.duration || !formData.file) {
            alert("Please fill in all required fields, including the certificate file.");
            return;
        }

        try {
            setLoading(true);

            // Upload to Pinata
            // const ipfsHash = "Qm" + Math.random().toString(36).substring(7); // Old dummy hash
            let ipfsHash = "";
            try {
                if (formData.file) {
                    ipfsHash = await uploadFileToPinata(formData.file);
                }
            } catch (err) {
                console.error("Pinata Upload Error:", err);
                alert(`Failed to upload certificate to Pinata:\n${err.message}\n\nProceeding without file upload for demo purposes.`);
                ipfsHash = "QmDummyHash" + Math.random().toString(36).substring(7);
            }

            if (!ipfsHash) {
                ipfsHash = "QmDummyHash" + Math.random().toString(36).substring(7);
            }

            // Extract number from duration for consistency
            const durationInt = parseInt(formData.duration.replace(/\D/g, '')) || 0;

            // Extract credits from selected course
            const selectedCourse = availableCourses.find(c => c.name === formData.courseName);
            const courseCredits = selectedCourse ? parseInt(selectedCourse.credits) : 0;

            // Create Local Draft Object
            const newDraft = {
                id: Date.now(), // Temporary ID
                course: formData.courseName,
                courseId: formData.courseId,
                institution: formData.institution,
                institutionAddress: formData.institutionAddress,
                duration: formData.duration,
                date: new Date().toLocaleDateString(),
                statusIdx: 0,
                status: "Draft",
                statusColor: "text-amber-600 bg-amber-50",
                credits: courseCredits, // Use credits from selected course
                ipfs: ipfsHash,
                rejectionReason: ""
            };

            // Add to state and PERSIST
            setCerts(prev => {
                // 1. Update localStorage
                const currentLocal = JSON.parse(localStorage.getItem('learnerDrafts') || '[]');
                if (!currentLocal.some(c => c.ipfs === newDraft.ipfs)) {
                    const updatedLocal = [...currentLocal, newDraft];
                    localStorage.setItem('learnerDrafts', JSON.stringify(updatedLocal));
                }

                // 2. Update UI state (append newDraft to whatever is currently there)
                if (prev.some(c => c.ipfs === newDraft.ipfs)) return prev;

                // If currently showing ONLY demo data, we might want to clear it, 
                // but usually better to just append so the user sees their new item at the bottom/top
                return [...prev, newDraft];
            });

            alert("Certificate saved to 'My Certificates' as Draft!\n\nPlease go to the 'My Certificates' tab to SUBMIT it to the Course Handler.");

            // Reset form
            setFormData({
                courseName: "",
                courseId: "",
                institution: "",
                institutionAddress: "",
                duration: "",
                grade: "",
                file: null,
                filePreview: null
            });

            // Redirect to list
            setActiveTab('my-certificates');

        } catch (err) {
            console.error("Save failed", err);
            alert("Failed to save draft.");
        } finally {
            setLoading(false);
        }
    };

    const openSubmitModal = (cert) => {
        setSelectedCertForSubmission(cert);
        setShowSubmitModal(true);
    };

    const confirmSubmission = async () => {
        console.log("Confirming submission...");
        console.log("Contract:", contract);
        console.log("Selected Cert:", selectedCertForSubmission);

        if (!selectedCertForSubmission) return;

        if (!contract) {
            alert("⚠️ SYSTEM ERROR: Blockchain connection lost. Please reconnect your wallet or refresh the page to submit.");
            return;
        }

        try {
            setLoading(true);
            console.log("Extracting duration...");

            // Extract numerical duration
            const durationInt = parseInt(selectedCertForSubmission.duration.replace(/\D/g, '')) || 0;
            console.log("Duration:", durationInt);

            // Call Smart Contract: uploadCertificate
            console.log("Calling uploadCertificate...");
            const tx = await contract.uploadCertificate(
                selectedCertForSubmission.ipfs, // certificateId
                selectedCertForSubmission.course, // courseName
                selectedCertForSubmission.institution, // institutionName
                durationInt, // duration
                selectedCertForSubmission.ipfs // ipfsHash
            );
            console.log("Transaction sent:", tx);

            await tx.wait();
            console.log("Transaction mined");

            // NEW: Update Global Registry for cross-role visibility
            try {
                const globalReg = JSON.parse(localStorage.getItem('global_certificates_registry') || '[]');
                const newEntry = {
                    id: selectedCertForSubmission.id,
                    learnerAddress: account.toLowerCase(),
                    courseName: selectedCertForSubmission.course,
                    institutionName: selectedCertForSubmission.institution,
                    courseDuration: parseInt(selectedCertForSubmission.duration.replace(/\D/g, '')) || 0,
                    ipfsHash: selectedCertForSubmission.ipfs,
                    statusIdx: 0, // Pending
                    status: "Pending",
                    creditsAssigned: 0,
                    timestamp: Date.now(),
                    rejectionReason: ""
                };

                const existingIdx = globalReg.findIndex(c => (c.ipfsHash || c.ipfs) === newEntry.ipfsHash);
                if (existingIdx >= 0) {
                    globalReg[existingIdx] = { ...globalReg[existingIdx], ...newEntry };
                } else {
                    globalReg.push(newEntry);
                }
                localStorage.setItem('global_certificates_registry', JSON.stringify(globalReg));
            } catch (e) {
                console.error("Failed to update global registry", e);
            }

            alert("Submitted to Blockchain successfully!");

            // OPTIMISTIC UPDATE: Move to Pending immediately
            // We do NOT call loadData() here because it might be too fast for the node query
            // and would wipe our optimistic state.
            setCerts(prev => {
                const updated = prev.map(c =>
                    c.id === selectedCertForSubmission.id
                        ? { ...c, status: "Pending", statusIdx: 1, statusColor: "text-indigo-600 bg-indigo-50" }
                        : c
                );

                // Save ALL certs to localStorage with new stats
                localStorage.setItem('learnerDrafts', JSON.stringify(updated));

                return updated;
            });

            setShowSubmitModal(false);
            setSelectedCertForSubmission(null);
            setActiveTab('submissions'); // Switch to submissions tab to show the new status

        } catch (err) {
            console.error("Submission failed", err);
            alert("Submission failed: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = (id) => {
        if (confirm("Are you sure you want to delete this draft?")) {
            setCerts(prev => {
                const updated = prev.filter(c => c.id !== id);
                // Update localStorage with ALL remaining certs
                localStorage.setItem('learnerDrafts', JSON.stringify(updated));
                return updated;
            });
            setStats({ ...stats, totalCerts: stats.totalCerts - 1 });
        }
    };

    const handleCopyId = (ipfs) => {
        navigator.clipboard.writeText(ipfs);
        // Optional: show toast
    };

    const handleApplyDiploma = async () => {
        if (!contract) {
            alert("Demo mode: Diploma application simulated.");
            return;
        }

        try {
            setLoading(true);
            const tx = await contract.issueDiploma(account);
            await tx.wait();
            alert("Diploma issued successfully!");
            checkRegistration();
        } catch (err) {
            console.error("Diploma application failed", err);
            alert("Diploma application failed: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    if (checkingAuth) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
                    <p className="text-slate-500 font-bold animate-pulse text-sm uppercase tracking-widest">Verifying Identity...</p>
                </div>
            </div>
        );
    }

    if (!isRegistered) {
        if (!contract || !wallet) {
            return (
                <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
                    <div className="bg-white p-12 rounded-[2.5rem] shadow-xl border border-slate-100 max-w-md text-center">
                        <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-6 text-amber-500">
                            <Shield size={40} />
                        </div>
                        <h2 className="text-2xl font-black text-slate-900 mb-4">Wallet Connection Required</h2>
                        <p className="text-slate-500 mb-8 leading-relaxed">
                            A live blockchain connection is required to verify your identity. Please ensure MetaMask is unlocked and connected.
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="w-full bg-slate-900 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-black transition-all"
                        >
                            <RefreshCw size={18} />
                            Retry Connection
                        </button>
                    </div>
                </div>
            );
        }
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 flex items-center justify-center p-6">
                <div className="max-w-2xl w-full">
                    <div className="bg-white border border-indigo-100 shadow-2xl rounded-[2.5rem] overflow-hidden">
                        <div className="bg-indigo-600 p-12 text-center relative overflow-hidden">
                            {/* Decorative background elements */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                            <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400/20 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2"></div>

                            <div className="relative z-10">
                                <div className="w-24 h-24 bg-white/20 backdrop-blur-md rounded-3xl flex items-center justify-center mx-auto mb-6 border border-white/30 shadow-xl animate-bounce-slow">
                                    <UserPlus className="w-12 h-12 text-white" />
                                </div>
                                <h1 className="text-4xl font-black text-white mb-3">Gateway to Success</h1>
                                <p className="text-indigo-100 text-lg max-w-sm mx-auto">Create your permanent academic identity on the blockchain.</p>
                            </div>
                        </div>

                        <div className="p-12">
                            {isInstitution ? (
                                <div className="text-center">
                                    <div className="w-20 h-20 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-6 text-red-600 border border-red-100">
                                        <XCircle size={40} />
                                    </div>
                                    <h2 className="text-3xl font-black text-slate-900 mb-4">Institution Access Blocked</h2>
                                    <p className="text-slate-500 leading-relaxed mb-8">
                                        Your account is registered as an <span className="text-blue-600 font-bold">Institution Authority</span>.
                                        To maintain system integrity, institutions are restricted from having learner profiles.
                                    </p>
                                    <button
                                        onClick={() => window.location.hash = '#/roles'}
                                        className="w-full bg-slate-900 hover:bg-black text-white font-bold py-4 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2"
                                    >
                                        <ArrowLeft size={18} />
                                        Return to Roles
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                                        <div className="flex gap-4">
                                            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center text-green-600 shrink-0 border border-green-100">
                                                <Shield size={20} />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-gray-900 mb-1 text-sm">Verifiable Records</h4>
                                                <p className="text-gray-500 text-xs">Your data is secured by immutable smart contracts.</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-4">
                                            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 shrink-0 border border-blue-100">
                                                <Award size={20} />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-gray-900 mb-1 text-sm">Diploma Ready</h4>
                                                <p className="text-gray-500 text-xs">Accumulate credits to earn your digital degree.</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <button
                                            onClick={handleRegister}
                                            disabled={loading}
                                            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white font-black py-5 rounded-2xl transition-all flex items-center justify-center gap-3 transform hover:-translate-y-1 active:scale-95 shadow-xl shadow-indigo-200"
                                        >
                                            {loading ? (
                                                <>
                                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                                    Registering Identity...
                                                </>
                                            ) : (
                                                <>
                                                    Register as Learner
                                                    <TrendingUp size={20} />
                                                </>
                                            )}
                                        </button>

                                        <button
                                            onClick={() => window.location.hash = '#/roles'}
                                            className="w-full bg-white border border-gray-200 text-gray-500 hover:bg-gray-50 font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2"
                                        >
                                            <ArrowLeft size={18} />
                                            Back to Roles
                                        </button>
                                    </div>

                                    <p className="text-center mt-8 text-xs text-gray-400">
                                        By registering, you are creating a new entry on the ABC System smart contract.
                                    </p>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen bg-gray-50 font-sans text-slate-800 relative">
            {/* Submit Modal */}
            {showSubmitModal && selectedCertForSubmission && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="text-xl font-bold text-gray-900">Submit for Verification</h3>
                                <p className="text-gray-500 text-sm mt-1">This will submit to BOTH the Course Handler and the Coordinator.</p>
                            </div>
                            <button
                                onClick={() => setShowSubmitModal(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-100">
                            <div className="flex items-center gap-3 mb-2">
                                <Award className="text-indigo-600" size={20} />
                                <span className="font-bold text-gray-900">{selectedCertForSubmission.course}</span>
                            </div>
                            <div className="pl-8 text-sm text-gray-500">
                                {selectedCertForSubmission.institution}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3">
                            <button
                                onClick={confirmSubmission}
                                disabled={loading}
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
                            >
                                {loading ? (
                                    <>Processing...</>
                                ) : (
                                    <>
                                        <Send size={18} />
                                        Submit to Course Handler & Coordinator
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="bg-white border-b border-gray-100 px-6 py-4 sticky top-0 z-10">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => window.location.hash = '#/roles'}
                            className="flex items-center gap-1 text-gray-500 hover:text-gray-900 font-medium text-sm transition-colors"
                        >
                            <ArrowLeft size={16} /> Back
                        </button>
                    </div>

                    <div className="flex items-center gap-4">
                        {/* User info removed */}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-6 py-8">
                {/* Title Section */}
                {/* <div className="mb-8">
                    <h2 className="text-3xl font-bold text-gray-900 mb-2">Learner Dashboard</h2>
                    <p className="text-gray-500">Upload certificates, track your credits, and apply for your diploma</p>
                </div> */}

                {/* Tabs - Centered or Top aligned as per screenshot? Screenshot shows them under header, left aligned with standard pill shape */}
                <div className="flex mb-8">
                    <div className="inline-flex bg-gray-200/50 p-1.5 rounded-full">
                        {['Upload Certificate', 'My Certificates', 'Submissions', 'Diploma'].map((tab) => {
                            const tabKey = tab.toLowerCase().replace(' ', '-');
                            const isActive = activeTab === tabKey;
                            return (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tabKey)}
                                    className={`px-6 py-2 rounded-full text-sm font-medium transition-all relative z-10 
                                        ${isActive ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                                >
                                    {tab}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Stats Cards - Optional: Hide if not in screenshot? Screenshot only shows content area. Keeping for dashboard completeness but maybe less prominent if needed. */}
                {/* <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10"> ... </div> */}

                {/* Content Area */}
                <div className="rounded-2xl min-h-[400px]">

                    {/* Upload Tab */}
                    {activeTab === 'upload-certificate' && (
                        <div className="max-w-4xl bg-white p-8 rounded-2xl border border-gray-100 shadow-sm">
                            <div className="mb-8">
                                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                    <Upload size={20} className="text-gray-400" />
                                    Upload New Certificate
                                </h3>
                                <p className="text-gray-500 text-sm mt-1">Add a new certificate to your academic record. All fields are required.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                                <div>
                                    <label className="text-sm font-bold text-gray-700 mb-2 block">Institution *</label>
                                    <div className="relative">
                                        <select
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none"
                                            value={formData.institution}
                                            onChange={(e) => handleInstitutionChange(e.target.value)}
                                        >
                                            <option value="">{registeredInstitutions.length > 0 ? "Select an institution" : "No institutions registered yet"}</option>
                                            {registeredInstitutions.map((inst, i) => (
                                                <option key={i} value={inst.name}>{inst.name}</option>
                                            ))}
                                        </select>
                                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                                    </div>
                                </div>

                                <div>
                                    <label className="text-sm font-bold text-gray-700 mb-2 block">Course Name *</label>
                                    <div className="relative">
                                        <select
                                            className={`w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none ${!formData.institution ? 'opacity-50 cursor-not-allowed' : ''}`}
                                            value={formData.courseName}
                                            disabled={!formData.institution || loadingCourses}
                                            onChange={(e) => {
                                                const selectedCourse = availableCourses.find(c => c.name === e.target.value);
                                                setFormData({
                                                    ...formData,
                                                    courseName: e.target.value,
                                                    courseId: selectedCourse ? selectedCourse.id : ""
                                                });
                                            }}
                                        >
                                            <option value="">
                                                {!formData.institution
                                                    ? "Select institution first"
                                                    : loadingCourses
                                                        ? "Loading courses..."
                                                        : availableCourses.length > 0
                                                            ? "Select a course"
                                                            : "No courses found for this institution"}
                                            </option>
                                            {availableCourses.map((course, i) => (
                                                <option key={i} value={course.name}>{course.name} ({course.credits} Credits)</option>
                                            ))}
                                        </select>
                                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                                    </div>
                                </div>

                                <div>
                                    <label className="text-sm font-bold text-gray-700 mb-2 block">Course Duration *</label>
                                    <input
                                        type="text"
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                                        placeholder="e.g., 6 months, 12 weeks"
                                        value={formData.duration}
                                        onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="text-sm font-bold text-gray-700 mb-2 block">Grade (Optional)</label>
                                    <div className="relative">
                                        <select
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none"
                                            value={formData.grade}
                                            onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                                        >
                                            <option value="">Select grade</option>
                                            <option value="A">A</option>
                                            <option value="B">B</option>
                                            <option value="C">C</option>
                                            <option value="Pass">Pass</option>
                                        </select>
                                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                                    </div>
                                </div>
                            </div>

                            <div className="mt-8">
                                <label className="text-sm font-bold text-gray-700 mb-2 block">Certificate Document</label>
                                <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center hover:bg-gray-50 transition-all cursor-pointer relative bg-gray-50/50">
                                    <input
                                        type="file"
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                        onChange={handleFileChange}
                                    />
                                    {formData.file ? (
                                        <div className="flex items-center justify-center gap-2 text-green-600">
                                            <CheckCircle size={24} />
                                            <span className="font-medium">{formData.file.name}</span>
                                        </div>
                                    ) : (
                                        <div className="text-gray-400">
                                            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-3">
                                                <Upload className="w-6 h-6 text-gray-400" />
                                            </div>
                                            <p className="font-medium text-gray-600">Click to upload or drag and drop</p>
                                            <p className="text-xs mt-1 text-gray-400">PDF, JPG, PNG (Max 5MB)</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="mt-8 flex justify-end">
                                <button
                                    onClick={handleUpload}
                                    disabled={loading}
                                    className="px-8 py-3.5 bg-gray-900 hover:bg-black text-white font-bold rounded-xl transition-all shadow-lg shadow-gray-200 flex items-center gap-2"
                                >
                                    {loading ? 'Saving...' : 'Save to My Certificates'}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* My Certificates Tab - MATCHING SCREENSHOT */}
                    {activeTab === 'my-certificates' && (
                        <div>
                            <div className="mb-6">
                                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                    <Award size={24} className="text-gray-900" />
                                    My Certificates
                                </h3>
                                <p className="text-gray-500 text-sm mt-1">View and manage all your uploaded certificates</p>
                            </div>

                            {certs.length === 0 ? (
                                <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <FileCheck className="h-8 w-8 text-gray-400" />
                                    </div>
                                    <p className="text-gray-500">No certificates uploaded yet.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {certs.map((cert) => (
                                        <div key={cert.id} className="bg-white border border-gray-100 rounded-xl p-6 transition-all shadow-sm hover:shadow-md">
                                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                {/* Left Side: Info */}
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <h4 className="text-lg font-bold text-gray-900">{cert.course}</h4>
                                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 ${cert.statusColor}`}>
                                                            {cert.statusIdx === 0 && <Clock size={12} />}
                                                            {cert.statusIdx === 1 && <Clock size={12} />}
                                                            {cert.status}
                                                        </span>
                                                    </div>

                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-500">
                                                        <div className="flex items-center gap-1.5 font-mono text-gray-400">
                                                            ID: {cert.ipfs.substring(0, 8)}...
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <MapPin size={16} className="text-pink-500" />
                                                            {cert.institution}
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <Clock size={16} className="text-indigo-500" />
                                                            Duration: {cert.duration}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Right Side: Actions */}
                                                <div className="flex items-center gap-3 self-start md:self-center">
                                                    <a
                                                        href={`https://gateway.pinata.cloud/ipfs/${cert.ipfs}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 text-xs font-bold rounded-full transition-colors border border-indigo-100 flex items-center gap-1.5"
                                                    >
                                                        <ExternalLink size={12} /> View
                                                    </a>
                                                    <button
                                                        onClick={() => handleCopyId(cert.ipfs)}
                                                        className="px-4 py-2 bg-gray-50 hover:bg-gray-100 text-gray-600 text-xs font-bold rounded-full transition-colors border border-gray-200"
                                                    >
                                                        Copy ID
                                                    </button>

                                                    {/* Show Submit button ONLY if Draft */}
                                                    {cert.statusIdx === 0 && (
                                                        <>
                                                            <button
                                                                onClick={() => openSubmitModal(cert)}
                                                                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-full transition-all flex items-center gap-1.5 shadow-md shadow-indigo-200"
                                                            >
                                                                <Send size={12} />
                                                                Submit
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(cert.id)}
                                                                className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Submissions Tab */}
                    {activeTab === 'submissions' && (
                        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm">
                            <div className="mb-6">
                                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                    <Send size={24} className="text-gray-900" />
                                    Submission History
                                </h3>
                                <p className="text-gray-500 text-sm mt-1">Track the status of your certificate submissions</p>
                            </div>

                            {certs.filter(c => c.statusIdx > 0).length === 0 ? (
                                <div className="text-center py-16 bg-white border border-gray-100 rounded-xl">
                                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <ClipboardList className="h-8 w-8 text-gray-400" />
                                    </div>
                                    <p className="text-gray-500">No submissions found.</p>
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    {certs.filter(c => c.statusIdx > 0).map((cert) => (
                                        <div key={cert.id} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                                            <div className="mb-6">
                                                <h4 className="text-lg font-bold text-gray-900 mb-1">{cert.course}</h4>
                                                <div className="space-y-1">
                                                    <p className="text-xs text-gray-500 flex items-center gap-2">
                                                        <span className="font-mono">ID: {cert.ipfs.substring(0, 8)}...</span>
                                                        {cert.ipfs.startsWith('QmDummy') ? (
                                                            <span className="text-amber-600 flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded text-[10px] font-bold">
                                                                <AlertCircle size={10} /> Demo Mode (No File)
                                                            </span>
                                                        ) : (
                                                            <a
                                                                href={`https://gateway.pinata.cloud/ipfs/${cert.ipfs}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-blue-600 hover:text-blue-800 underline flex items-center gap-1"
                                                            >
                                                                View <ExternalLink size={10} />
                                                            </a>
                                                        )}
                                                    </p>
                                                    <p className="text-xs text-gray-500">
                                                        Submitted: {cert.date}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {/* Course Handler Status */}
                                                <div className="bg-gray-50 rounded-lg p-4 flex items-center justify-between border border-gray-100">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${cert.statusIdx >= 2 ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'}`}>
                                                            <UserCheck size={16} />
                                                        </div>
                                                        <span className="font-bold text-gray-700 text-sm">Course Handler</span>
                                                    </div>
                                                    <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1
                                                        ${cert.statusIdx >= 2 ? 'bg-green-100 text-green-700' : 'bg-indigo-100 text-indigo-700'}`}>
                                                        {cert.statusIdx >= 2 ? (
                                                            <>
                                                                <CheckCircle size={12} /> Verified
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Clock size={12} /> Pending
                                                            </>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Coordinator Status */}
                                                <div className="bg-gray-50 rounded-lg p-4 flex items-center justify-between border border-gray-100">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${cert.statusIdx >= 4 ? 'bg-green-100 text-green-600' : 'bg-purple-100 text-purple-600'}`}>
                                                            <Shield size={16} />
                                                        </div>
                                                        <span className="font-bold text-gray-700 text-sm">Coordinator</span>
                                                    </div>
                                                    <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1
                                                        ${cert.statusIdx >= 4 ? 'bg-green-100 text-green-700' :
                                                            cert.statusIdx === 3 ? 'bg-red-100 text-red-700' :
                                                                cert.statusIdx === 2 ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-200 text-gray-500'}`}>
                                                        {cert.statusIdx >= 4 ? (
                                                            <>
                                                                <CheckCircle size={12} /> Credits Assigned
                                                            </>
                                                        ) : cert.statusIdx === 3 ? (
                                                            <>
                                                                <AlertCircle size={12} /> Rejected
                                                            </>
                                                        ) : cert.statusIdx === 2 ? (
                                                            <>
                                                                <Clock size={12} /> Pending Review
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Clock size={12} /> Waiting
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {cert.rejectionReason && (
                                                <div className="mt-4 bg-red-50 p-3 rounded-lg border border-red-100">
                                                    <p className="text-xs text-red-600">
                                                        <strong>Note:</strong> {cert.rejectionReason}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Diploma Tab */}
                    {activeTab === 'diploma' && (
                        <div className="text-center py-8 bg-white rounded-2xl border border-gray-100 shadow-sm">
                            {diplomaStatus ? (
                                <div className="max-w-md mx-auto bg-gradient-to-br from-indigo-600 to-violet-600 rounded-2xl p-8 relative overflow-hidden text-white shadow-xl shadow-indigo-200">
                                    <div className="absolute top-0 right-0 p-32 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>

                                    <Award className="w-20 h-20 text-white/90 mx-auto mb-6" />
                                    <h3 className="text-3xl font-bold text-white mb-2">Diploma Certified</h3>
                                    <p className="text-indigo-100 mb-6">Congratulations! You have successfully earned your diploma.</p>

                                    <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 mb-6 text-left border border-white/20">
                                        <div className="flex justify-between mb-2">
                                            <span className="text-indigo-100 text-sm">Issued Date</span>
                                            <span className="text-white font-mono text-sm">{diplomaStatus.date}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-indigo-100 text-sm">Total Credits</span>
                                            <span className="text-white font-mono text-sm">{credits}</span>
                                        </div>
                                    </div>

                                    <button className="w-full bg-white text-indigo-600 hover:bg-indigo-50 font-bold py-3 rounded-xl transition-all shadow-lg">
                                        Download Diploma
                                    </button>
                                </div>
                            ) : (
                                <div className="max-w-xl mx-auto">
                                    <div className="mb-8">
                                        <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4 text-indigo-600">
                                            <Award size={40} />
                                        </div>
                                        <h3 className="text-2xl font-bold text-gray-900 mb-2">Diploma Progress</h3>
                                        <p className="text-gray-500">Track your progress towards earning your diploma.</p>
                                    </div>

                                    <div className="bg-white border border-gray-100 rounded-2xl p-8 mb-8 shadow-sm">
                                        <div className="flex justify-between items-end mb-4">
                                            <div>
                                                <span className="text-5xl font-bold text-gray-900">{credits}</span>
                                                <span className="text-gray-400 text-xl"> / 18</span>
                                            </div>
                                            <span className="text-indigo-600 font-bold text-lg bg-indigo-50 px-3 py-1 rounded-full">{Math.round((credits / 18) * 100)}% Complete</span>
                                        </div>
                                        <div className="w-full bg-gray-100 h-4 rounded-full overflow-hidden mb-6">
                                            <div
                                                className="bg-indigo-600 h-full rounded-full transition-all duration-1000 shadow-lg shadow-indigo-200"
                                                style={{ width: `${Math.min((credits / 18) * 100, 100)}%` }}
                                            ></div>
                                        </div>
                                        <p className="text-gray-500 text-sm">
                                            You need <span className="font-bold text-gray-900">{Math.max(0, 18 - credits)} more credits</span> to be eligible for the diploma.
                                        </p>
                                    </div>

                                    <button
                                        onClick={handleApplyDiploma}
                                        disabled={credits < 18 || loading}
                                        className={`w-full font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2
                                            ${credits >= 18
                                                ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-200'
                                                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                            }`}
                                    >
                                        <Award size={20} />
                                        Apply for Diploma
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LearnerDashboard;
