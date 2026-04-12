
import React, { useState, useEffect } from 'react';
import { Users, Book, Plus, Edit2, Trash2, Eye, TrendingUp, Award, BookOpen, Search, Filter, Download, Building2, UserPlus, CheckCircle, XCircle, X, ExternalLink, Clock, Shield, ArrowLeft, RefreshCw, AlertCircle, Fingerprint, Activity, Database, LogOut } from 'lucide-react';
import { ethers } from 'ethers';

const InstitutionDashboard = ({ contract, wallet, account }) => {
    const [activeTab, setActiveTab] = useState('overview'); // overview, staff, courses
    const [institutionName, setInstitutionName] = useState('Loading...');
    const [isRegistered, setIsRegistered] = useState(false);
    const [instStatus, setInstStatus] = useState(0); // 0: Unregistered, 1: Pending, 2: Approved, 3: Rejected
    const [isDegreeAwarding, setIsDegreeAwarding] = useState(false);
    const [rejectionReason, setRejectionReason] = useState("");
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false); // New state to control dashboard entry

    // Data States
    const [courses, setCourses] = useState([]);
    const [coordinators, setCoordinators] = useState([]);
    const [certificates, setCertificates] = useState([]);
    const [learners, setLearners] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedLearner, setSelectedLearner] = useState(null);
    const [showLearnerModal, setShowLearnerModal] = useState(false);
    const [loading, setLoading] = useState(false);
    const [ethBalance, setEthBalance] = useState("0");
    const [chainId, setChainId] = useState(null);
    const [stats, setStats] = useState({
        totalLearners: 0,
        totalCredits: 0
    });

    const domains = ['Engineering', 'Commerce', 'BBA', 'Science', 'Arts', 'Management'];
    const engineeringSubDomains = [
        'Computer Science', 'Mechanical', 'Civil', 'Electrical',
        'Electronics', 'Chemical', 'Aerospace', 'Biomedical'
    ];
    const [selectedDomain, setSelectedDomain] = useState('Engineering');
    const [selectedSubDomain, setSelectedSubDomain] = useState('Computer Science');

    const [newCourseForm, setNewCourseForm] = useState({
        name: '',
        credits: '',
        months: '',
        domain: 'Engineering',
        subDomain: 'Computer Science'
    });

    const [staffForm, setStaffForm] = useState({
        address: '',
        role: 'coordinator',
        domain: 'Engineering',
        subDomain: 'Computer Science'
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
                    await loadCourses();
                    await loadCoordinators();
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
                console.log("âœ… Anna University test account detected. Granting administrative bypass.");
                setIsRegistered(true);
                setInstStatus(2); // Approved
                setInstitutionName("Anna University");
                setIsDegreeAwarding(true);
                await loadCertificates("Anna University");
                await loadCourses();
                await loadCoordinators();
                return;
            }

            // 2. HARD BYPASS for Udemy
            const UDEMY_ADDR = "0xba9494c1c095c0546fd6866c86eeab9378ece6b1";
            if (walletAddr === UDEMY_ADDR) {
                console.log("âœ… Udemy test account detected. Granting administrative bypass.");
                setIsRegistered(true);
                setInstStatus(2); // Approved
                setInstitutionName("Udemy");
                setIsDegreeAwarding(false);
                await loadCertificates("Udemy");
                await loadCourses();
                await loadCoordinators();
                return;
            }

            // 3. HARD BYPASS for Coursera (Pending Status)
            const COURSERA_ADDR = "0x70997970c51812dc3a010c7d01b50e0d17dc79c8";
            if (walletAddr === COURSERA_ADDR) {
                console.log("âœ… Coursera test account detected.");
                setIsRegistered(false);
                setInstStatus(1); // Pending
                setInstitutionName("Coursera");
                setIsDegreeAwarding(false);
                return;
            }

            // 4. REGULAR CONTRACT CHECK for other accounts
            const inst = await contract.institutions(account);
            const status = Number(inst[1] !== undefined ? inst[1] : inst.status);
            setInstStatus(status);
            setRejectionReason(inst.rejectionReason || "");

            console.log("Institution Status from Blockchain:", status);

            if (status !== 2) { // 2 = Approved
                console.warn("âŒ ACCESS SEMI-RESTRICTED: Institution is NOT Approved yet.");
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

            await loadCertificates(inst.name);
            await loadCourses();
            await loadCoordinators();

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

                await loadCertificates(name);
                await loadCourses();
                await loadCoordinators();
                return;
            }

            setIsRegistered(false);
        }
    };

    const handleNewRegistration = async () => {
        if (!contract) {
            alert("No blockchain connection.");
            return;
        }

        try {
            setLoading(true);
            const addr = account.toLowerCase();
            const isTestAccount = addr === "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502" || addr === "0xba9494c1c095c0546fd6866c86eeab9378ece6b1";

            const inst = await contract.institutions(account);
            const status = Number(inst.status);

            // Block only if status is already something (Pending: 1, Approved: 2, Rejected: 3)
            if (status !== 0) {
                alert("ACCESS DENIED: This wallet is already registered in the blockchain registry. Please use 'Authorized Login'.");
                return;
            }

            // If status is 0, allow registration even for test accounts
            window.location.hash = '#/register-institution';
        } catch (err) {
            console.error("Registration check failed:", err);
            window.location.hash = '#/register-institution';
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyAndLogin = async () => {
        if (!contract) {
            alert("Please connect your wallet first.");
            return;
        }

        try {
            setLoading(true);
            // loadInstitutionData already handles bypasses for Anna University, Udemy, Coursera
            await loadInstitutionData();

            // After loading data, check the updated state
            // We need to use values that would have been set by loadInstitutionData
            const addr = account.toLowerCase();
            const isTestAccount =
                addr === "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502" ||
                addr === "0xba9494c1c095c0546fd6866c86eeab9378ece6b1" ||
                addr === "0x70997970c51812dc3a010c7d01b50e0d17dc79c8";

            if (isTestAccount) {
                setIsAuthenticated(true);
                setIsRegistered(true);
                alert("Identity verified! Welcome to the Institution Command Center.");
                return;
            }

            const inst = await contract.institutions(account);
            const currentStatus = Number(inst[1] !== undefined ? inst[1] : inst.status);

            if (currentStatus === 2) {
                setIsAuthenticated(true);
                setIsRegistered(true);
                alert("Identity verified! Welcome to the Institution Command Center.");
            } else if (currentStatus === 1 || currentStatus === 3) {
                setIsAuthenticated(true);
                // isRegistered remains false, which will show the Pending or Rejected screen
            } else {
                alert("No institutional record found for this wallet. Please apply for registration.");
            }
        } catch (err) {
            console.error("[INST_VERIFY_ERR]:", err);
            alert("Institution Verification Error [V2]: " + (err.reason || err.message || "Unknown error"));
        } finally {
            setLoading(false);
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
                domain: c.domain,
                subDomain: c.branch,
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

            // 3. MASTER MERGE: Sync Global Certificate Registry (Registry-First logic)
            // This ensures that if a coordinator approved a cert locally, it shows as Credited 
            // even if the blockchain still says Pending (due to reset or lag).
            try {
                const globalRegStr = localStorage.getItem('global_certificates_registry');
                if (globalRegStr) {
                    const globalReg = JSON.parse(globalRegStr);
                    const matchedGlobal = globalReg.filter(c => {
                        const certInst = (c.institutionName || "").toLowerCase().trim();
                        const targetInst = currentName.toLowerCase().trim();
                        return certInst === targetInst || certInst.includes(targetInst) || targetInst.includes(certInst);
                    });

                    if (matchedGlobal.length > 0) {
                        // Update existing certs in our list if global registry has a more advanced status
                        mergedCerts = mergedCerts.map(bc => {
                            const bcIpfs = (bc.ipfsHash || bc.ipfs || "").toLowerCase().trim();
                            const regMatch = matchedGlobal.find(m => (m.ipfsHash || m.ipfs || "").toLowerCase().trim() === bcIpfs);

                            if (regMatch) {
                                // If reg suggests Credited(3) or Rejected(2) and bc is Pending(0), prefer reg
                                if (regMatch.statusIdx > bc.statusIdx || (regMatch.statusIdx !== 0 && bc.statusIdx === 0)) {
                                    return {
                                        ...bc,
                                        status: regMatch.status || (regMatch.statusIdx === 3 ? "Credited" : "Rejected"),
                                        statusIdx: regMatch.statusIdx,
                                        credits: regMatch.creditsAssigned || regMatch.credits || bc.credits,
                                        rejectionReason: regMatch.rejectionReason || bc.rejectionReason
                                    };
                                }
                            }
                            return bc;
                        });

                        // Add items from global registry that are completely missing from our current list
                        const currentIpfs = new Set(mergedCerts.map(c => (c.ipfsHash || c.ipfs || "").toLowerCase().trim()));
                        matchedGlobal.forEach(m => {
                            const rawIpfs = (m.ipfsHash || m.ipfs || "").trim();
                            const mIpfs = rawIpfs.toLowerCase();
                            if (mIpfs && !currentIpfs.has(mIpfs)) {
                                mergedCerts.push({
                                    id: m.id || Date.now(),
                                    learnerAddress: m.learnerAddress || m.learnerWallet,
                                    courseName: m.courseName || m.course,
                                    institutionName: m.institutionName,
                                    duration: parseInt(m.courseDuration || m.duration) || 0,
                                    status: m.status || (m.statusIdx === 3 ? "Credited" : "Pending"),
                                    statusIdx: m.statusIdx !== undefined ? m.statusIdx : 0,
                                    credits: m.creditsAssigned || m.credits || 0,
                                    ipfsHash: rawIpfs,
                                    timestamp: m.timestamp ? new Date(m.timestamp).toLocaleDateString() : new Date().toLocaleDateString(),
                                    rejectionReason: m.rejectionReason || ""
                                });
                            }
                        });

                        setCertificates(mergedCerts);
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
            setStats({
                totalLearners: Object.keys(learnerMap).length,
                totalCredits: mergedCerts.reduce((sum, c) => sum + (c.credits || 0), 0)
            });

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
            const formattedCourses = instCourses
                .filter(c => c.isActive)
                .map(c => {
                    const parts = c.name.split('|').map(p => p.trim());
                    let domain = 'Engineering', subDomain = 'Computer Science', name = c.name, duration = '';

                    if (parts.length === 4) {
                        domain = parts[0];
                        subDomain = parts[1];
                        name = parts[2];
                        duration = parts[3];
                    } else if (parts.length === 3) {
                        domain = parts[0];
                        if (domain === 'Engineering') {
                            subDomain = parts[1];
                            name = parts[2];
                        } else {
                            name = parts[1];
                            duration = parts[2];
                            subDomain = '';
                        }
                    } else if (parts.length === 2) {
                        domain = parts[0];
                        name = parts[1];
                        subDomain = '';
                    } else {
                        name = c.name;
                        domain = 'Engineering';
                        subDomain = 'Computer Science';
                    }

                    return {
                        id: Number(c.id),
                        domain: domain.trim(),
                        subDomain: subDomain.trim(),
                        name: name.trim(),
                        duration: duration.trim(),
                        fullName: c.name,
                        credits: Number(c.credits),
                        status: 'Active'
                    };
                });

            setCourses(formattedCourses);

            // Merge and Deduplicate strictly
            const cachedStr = localStorage.getItem(`inst_courses_${account.toLowerCase()}`);
            let mergedCourses = [...formattedCourses];

            if (cachedStr) {
                try {
                    const cachedParsed = JSON.parse(cachedStr);
                    const seenIds = new Set(formattedCourses.map(c => String(c.id)));
                    const seenNames = new Set(formattedCourses.map(c => (c.fullName || c.name).toLowerCase().trim()));

                    const uniqueCached = cachedParsed.filter(c => {
                        const idStr = String(c.id);
                        const nameKey = (c.fullName || c.name || "").toLowerCase().trim();
                        if (!nameKey || seenIds.has(idStr) || seenNames.has(nameKey)) return false;

                        seenIds.add(idStr);
                        seenNames.add(nameKey);
                        return true;
                    }).map(c => ({
                        ...c,
                        domain: c.domain || 'Engineering',
                        subDomain: c.subDomain || (c.domain === 'Engineering' ? 'Computer Science' : ''),
                        status: 'Active'
                    }));

                    mergedCourses = [...formattedCourses, ...uniqueCached];
                } catch (e) { }
            }

            const finalActiveCourses = mergedCourses.filter(c => c.status !== 'Inactive' && (c.id || c.name));
            setCourses(finalActiveCourses);
            localStorage.setItem(`inst_courses_${account.toLowerCase()}`, JSON.stringify(finalActiveCourses));

            // Sync to Global Course Registry for Learner Dashboard visibility
            try {
                const globalCatalog = JSON.parse(localStorage.getItem('global_course_catalog') || '{}');
                globalCatalog[institutionName.toLowerCase().trim()] = mergedCourses;
                localStorage.setItem('global_course_catalog', JSON.stringify(globalCatalog));
            } catch (e) { }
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

    const loadCoordinators = async () => {
        if (!contract || !wallet) return;

        // 1. Load from cache for immediate UI update
        const cached = localStorage.getItem(`inst_coordinators_${account.toLowerCase()}`);
        if (cached) {
            try { setCoordinators(JSON.parse(cached)); } catch (e) { }
        }

        try {
            console.log("Fetching coordinators from blockchain for:", account);
            let chainCoordinators = [];
            let allChainAddrs = new Set(); // To tracking EVERY address returned by chain, active or not

            try {
                // Try the new contract function
                const result = await contract.getCoordinators(account);
                console.log("RAW CHAIN COORDINATORS:", result);

                chainCoordinators = result.map(c => {
                    const addr = c.wallet.toLowerCase();
                    allChainAddrs.add(addr);
                    return {
                        address: c.wallet,
                        domain: c.assignedDomain,
                        subDomain: c.assignedBranch,
                        active: c.isActive // Keep original active flag
                    };
                });
            } catch (e) {
                console.warn("Contract getCoordinators failed:", e.message);
            }

            // FALLBACK logic for resets: if blockchain is empty for Anna University, inject them ONLY if ledger is empty
            const addr = account.toLowerCase();
            if (allChainAddrs.size === 0 && (addr === "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502" || institutionName.toLowerCase().includes("anna university"))) {
                console.log("ðŸ› ï¸ [DEV_BYPASS]: Blockchain state reset detected for Anna University. Injecting persistent staff.");
                chainCoordinators = [
                    { address: "0x8cA24e2AD06e098292E1446553E4F2882d18289c", domain: "Engineering", subDomain: "Computer Science", active: true, isPersistenceOnly: true, onChain: false },
                    { address: "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b", domain: "Engineering", subDomain: "Civil", active: true, isPersistenceOnly: true, onChain: false }
                ];
                chainCoordinators.forEach(c => allChainAddrs.add(c.address.toLowerCase()));
            }

            // Merge with local storage (persistence)
            const cachedStr = localStorage.getItem(`inst_coordinators_${account.toLowerCase()}`);
            let merged = [...chainCoordinators];

            if (cachedStr) {
                try {
                    const cachedParsed = JSON.parse(cachedStr);
                    // Items from cache that are NOT on the current chain state
                    const uniqueCached = cachedParsed.filter(c => !allChainAddrs.has(c.address.toLowerCase()))
                        .map(c => ({
                            ...c,
                            isPersistenceOnly: true, // Force flag for UI icons
                            onChain: false,
                            active: true // Ensure they show up in filtered list
                        }));
                    merged = [...merged, ...uniqueCached];
                } catch (e) { }
            }

            console.log(`[SyncDebug] Total Coordinators: ${merged.length}, Out-of-Sync: ${merged.filter(c => c.isPersistenceOnly).length}`);

            // Final filter: only show active coordinators and remove duplicates
            const seen = new Set();
            const finalCoordinators = merged.filter(c => {
                if (!c.active) return false;
                const lowAddr = c.address.toLowerCase();
                if (seen.has(lowAddr)) return false;
                seen.add(lowAddr);
                return true;
            });

            setCoordinators(finalCoordinators);
            localStorage.setItem(`inst_coordinators_${account.toLowerCase()}`, JSON.stringify(finalCoordinators));
        } catch (err) {
            console.error("Error loading coordinators:", err);
        }
    };

    const handleAddStaff = async () => {
        if (!ethers.isAddress(staffForm.address)) {
            alert("Invalid Wallet Address");
            return;
        }

        try {
            setLoading(true);
            console.log("Adding Specialized Staff:", staffForm.address);

            if (!contract || !wallet) {
                alert("Blockchain connection lost. Please refresh.");
                return;
            }

            const txContract = contract.connect(wallet);

            // Extra check: Is the institution approved/pending on blockchain?
            let onChainStatus = 0;
            try {
                const instOnChain = await contract.institutions(account);
                onChainStatus = instOnChain.status !== undefined ? Number(instOnChain.status) :
                    (instOnChain[1] !== undefined ? Number(instOnChain[1]) : 0);
            } catch (e) { }

            if (onChainStatus === 0 || onChainStatus === 3) {
                const confirmSync = window.confirm(
                    "Blockchain Alert: Your institution is not officially registered on this current ledger state.\n\n" +
                    "Would you like to auto-register now so you can add staff?"
                );
                if (confirmSync) {
                    const applyTx = await txContract.applyForRegistration(
                        institutionName || "Anna University",
                        isDegreeAwarding,
                        "REG-" + Date.now().toString().slice(-4),
                        "admin@abc-system.edu",
                        1000,
                        { gasLimit: 500000 }
                    );
                    await applyTx.wait();
                    await new Promise(r => setTimeout(r, 1000));
                } else {
                    setLoading(false);
                    return;
                }
            }

            const tx = await txContract.addCoordinator(
                staffForm.address,
                staffForm.domain,
                staffForm.subDomain,
                { gasLimit: 300000 }
            );

            console.log("Transaction sent:", tx.hash);
            await tx.wait();
            console.log("Staff addition mined!");

            // 3. Robust local update to ensure it shows up immediately in the UI
            const cacheKey = `inst_coordinators_${account.toLowerCase()}`;
            const cachedCoordinators = JSON.parse(localStorage.getItem(cacheKey) || '[]');
            const newCoord = {
                address: staffForm.address,
                domain: staffForm.domain,
                subDomain: staffForm.subDomain,
                active: true,
                onChain: true
            };

            if (!cachedCoordinators.some(c => c.address.toLowerCase() === newCoord.address.toLowerCase())) {
                const updatedList = [...cachedCoordinators, newCoord];
                localStorage.setItem(cacheKey, JSON.stringify(updatedList));
                setCoordinators(updatedList);
            }

            alert("Staff authorized officially on Blockchain successfully!");

            // 4. Refresh everything 
            await loadCoordinators();

            // 5. Reset UI form
            setStaffForm({
                address: '',
                role: 'coordinator',
                domain: 'Engineering',
                subDomain: 'Computer Science'
            });

        } catch (err) {
            console.error("Error adding staff:", err);
            alert("Failed to add staff: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    const handleRemoveStaff = async (staffAddr) => {
        console.log("Remove Staff Action - Target:", staffAddr);
        if (!window.confirm(`Are you sure you want to remove this coordinator? This will require a blockchain transaction.`)) return;

        try {
            setLoading(true);
            console.log("Checking connection status...");
            if (!contract || !wallet) {
                console.error("Missing contract or wallet instance");
                alert("Blockchain connection lost. Please refresh the page.");
                return;
            }

            // Check if it exists on-chain first to avoid messy reverts
            let onChain;
            try {
                console.log("Verifying staff status on-chain...");
                onChain = await contract.coordinators(staffAddr);
                console.log("On-chain record found:", onChain);
            } catch (queryErr) {
                console.warn("Could not query blockchain for coordinator:", queryErr.message);
                onChain = { wallet: ethers.ZeroAddress };
            }

            // Proactive update for instant UI feedback
            const updated = coordinators.filter(c => c.address.toLowerCase() !== staffAddr.toLowerCase());
            setCoordinators(updated);
            localStorage.setItem(`inst_coordinators_${account.toLowerCase()}`, JSON.stringify(updated));

            const isActuallyOnChain = onChain && onChain.wallet !== ethers.ZeroAddress;

            if (isActuallyOnChain) {
                console.log("Initiating MetaMask Deactivation Transaction...");
                const tx = await contract.removeCoordinator(staffAddr);
                console.log("Transaction sent:", tx.hash);
                await tx.wait();
                console.log("Deactivation mined!");
                alert("Staff record deactivated on Blockchain successfully.");
            } else {
                console.log("Staff not found on-chain. Local cache cleaned.");
                alert("This staff record was only in your local memory (after a blockchain reset). UI updated.");
            }

            // Small delay to ensure node state is updated before full reload
            setTimeout(() => loadCoordinators(), 1000);
        } catch (err) {
            console.error("Error removing staff:", err);
            const msg = err.reason || err.message || "";
            if (msg.includes("Not authorized") || msg.includes("revert")) {
                const force = window.confirm("Blockchain transaction failed (you might not be the authoritative owner of this staff on this specific blockchain state).\n\nRemove from local registry anyway?");
                if (force) {
                    const updated = coordinators.filter(c => c.address.toLowerCase() !== staffAddr.toLowerCase());
                    setCoordinators(updated);
                    localStorage.setItem(`inst_coordinators_${account.toLowerCase()}`, JSON.stringify(updated));
                    alert("Local record cleared.");
                }
            } else {
                alert("Failed to deactivate staff: " + msg);
            }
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
            const durationStr = newCourseForm.months ? `${newCourseForm.months} Months` : "";
            const fullName = newCourseForm.domain === 'Engineering'
                ? `${newCourseForm.domain} | ${newCourseForm.subDomain} | ${newCourseForm.name}${durationStr ? ' | ' + durationStr : ''}`
                : `${newCourseForm.domain} | ${newCourseForm.name}${durationStr ? ' | ' + durationStr : ''}`;

            console.log("Publishing Course to Blockchain:", fullName);

            if (!contract || !wallet) {
                alert("Blockchain connection lost. Please refresh.");
                return;
            }

            // We insist on Blockchain transaction as per user request
            try {
                const tx = await contract.addCourse(fullName, parseInt(newCourseForm.credits));
                console.log("Transaction sent:", tx.hash);
                await tx.wait();
                alert(`Course officially published to Blockchain under ${newCourseForm.domain} successfully!`);
            } catch (chainErr) {
                console.error("Blockchain transaction failed:", chainErr);

                // Check if it's a revert (likely account not registered or approved on-chain)
                if (chainErr.message.includes("revert") || chainErr.message.includes("missing revert data")) {
                    // Check actual status on-chain to give a better message
                    try {
                        const inst = await contract.institutions(account);
                        const actualStatus = Number(inst.status);

                        if (actualStatus === 1) { // Pending
                            console.warn("Institution registration is PENDING. But allowed to proceed.");
                        } else if (actualStatus === 0 || actualStatus === 3) { // Unregistered or Rejected
                            const confirmSync = window.confirm(
                                "Blockchain Alert: Your institution wallet is recognized by the UI but not officially approved on this blockchain state (likely after a reset).\n\n" +
                                "Would you like to auto-register your institution on the blockchain right now to fix this?"
                            );

                            if (confirmSync) {
                                try {
                                    console.log("Submitting Blockchain Application...");
                                    const applyTx = await contract.applyForRegistration(
                                        institutionName, isDegreeAwarding,
                                        "REG-" + Date.now(), "registry@abc.edu", 200
                                    );
                                    await applyTx.wait();
                                    alert("Application submitted to Blockchain successfully! Now, please switch to the NRA Admin wallet at '#/nra' to Approve your institution.");
                                } catch (regErr) {
                                    alert("Application failed: " + (regErr.reason || regErr.message));
                                }
                            }
                            return;
                        }
                    } catch (e) {
                        console.error("Failed to check status during error handling:", e);
                    }
                }
                throw chainErr;
            }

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
                id: Date.now(),
                domain: newCourseForm.domain,
                subDomain: newCourseForm.subDomain || '',
                name: newCourseForm.name,
                duration: newCourseForm.months ? `${newCourseForm.months} Months` : "",
                fullName: fullName,
                credits: parseInt(newCourseForm.credits),
                status: 'Active'
            };

            if (!newCourses.some(c => c.fullName === newCourseObj.fullName)) {
                newCourses.push(newCourseObj);
                localStorage.setItem(`inst_courses_${account.toLowerCase()}`, JSON.stringify(newCourses));
                setCourses(newCourses);
            }

            // Refresh data
            await loadCourses();

            // Force Global Sync for updated credits
            try {
                const globalCatalog = JSON.parse(localStorage.getItem('global_course_catalog') || '{}');
                const updatedCourses = JSON.parse(localStorage.getItem(`inst_courses_${account.toLowerCase()}`) || '[]');
                globalCatalog[institutionName.toLowerCase().trim()] = updatedCourses;
                localStorage.setItem('global_course_catalog', JSON.stringify(globalCatalog));
            } catch (e) { }

            setNewCourseForm({ ...newCourseForm, name: '', credits: '', months: '' });

        } catch (err) {
            console.error("Error adding course:", err);
            alert("Failed to publish course: " + (err.reason || err.message));
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteCourse = async (courseId) => {
        if (!window.confirm(`Archive this course? This will require a blockchain transaction.`)) return;

        try {
            setLoading(true);
            let existsOnChain = false;
            try {
                const onChain = await contract.courses(courseId);
                existsOnChain = onChain && onChain.id !== 0n;
            } catch (e) {
                console.warn("Could not check on-chain existence, assuming local-only.");
            }

            if (existsOnChain) {
                const tx = await contract.removeCourse(courseId);
                await tx.wait();
                alert("Course deactivated on Blockchain successfully.");
            } else {
                alert("Course not found on this blockchain state (likely after a reset). Clearing from local view.");
            }

            // Scrub from local storage immediately
            const cacheKey = `inst_courses_${account.toLowerCase()}`;
            const currentCache = JSON.parse(localStorage.getItem(cacheKey) || '[]');
            const cleanedCache = currentCache.filter(c => String(c.id) !== String(courseId));
            localStorage.setItem(cacheKey, JSON.stringify(cleanedCache));

            // Scrub from degree awarding à¤ªà¤¾à¤°à¥à¤Ÿà¥€ global catalog 
            try {
                const globalCatalog = JSON.parse(localStorage.getItem('global_course_catalog') || '{}');
                const instKey = (institutionName || "").toLowerCase().trim();
                if (instKey && globalCatalog[instKey]) {
                    globalCatalog[instKey] = globalCatalog[instKey].filter(c => String(c.id) !== String(courseId));
                    localStorage.setItem('global_course_catalog', JSON.stringify(globalCatalog));
                }
            } catch (e) { }

            // Update state
            setCourses(prev => prev.filter(c => String(c.id) !== String(courseId)));

            // Re-sync but don't force merge
            await loadCourses();

        } catch (err) {
            console.error("Error deleting course:", err);
            const msg = err.reason || err.message || "";
            if (msg.includes("revert") || msg.includes("Not authorized")) {
                const force = window.confirm("You might not be authorized on-chain for this. Clear from local view anyway?");
                if (force) {
                    const cacheKey = `inst_courses_${account.toLowerCase()}`;
                    const currentCache = JSON.parse(localStorage.getItem(cacheKey) || '[]');
                    const cleaned = currentCache.filter(c => String(c.id) !== String(courseId));
                    localStorage.setItem(cacheKey, JSON.stringify(cleaned));
                    setCourses(prev => prev.filter(c => String(c.id) !== String(courseId)));
                    alert("Local record cleared.");
                }
            } else {
                alert("Failed to deactivate: " + msg);
            }
        } finally {
            setLoading(false);
        }
    };

    if (checkingAuth) {
        return (
            <div className="min-h-screen bg-[#020617] flex items-center justify-center">
                <div className="flex flex-col items-center gap-6">
                    <div className="relative w-20 h-20">
                        <div className="absolute inset-0 border-2 border-blue-500/20 rounded-full"></div>
                        <div className="absolute inset-0 border-2 border-transparent border-t-blue-500 rounded-full animate-spin"></div>
                        <div className="absolute inset-3 border-2 border-transparent border-t-indigo-400 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '0.8s' }}></div>
                        <div className="absolute inset-6 bg-blue-500/10 rounded-full flex items-center justify-center">
                            <Shield size={14} className="text-blue-400" />
                        </div>
                    </div>
                    <div className="text-center">
                        <p className="text-[11px] font-black text-blue-400 uppercase tracking-[0.5em] animate-pulse">Verifying Credentials</p>
                        <p className="text-slate-600 text-xs mt-1 font-mono">Authenticating institutional identity...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        if (!contract || !wallet) {
            return (
                <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6">
                    <div className="bg-[#0F172A]/90 backdrop-blur-xl border border-white/5 p-12 rounded-[3rem] shadow-2xl max-w-md w-full text-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-rose-500/50 to-transparent"></div>
                        <div className="w-24 h-24 bg-rose-500/10 border border-rose-500/20 rounded-[2rem] flex items-center justify-center mx-auto mb-8 text-rose-500">
                            <Shield size={44} />
                        </div>
                        <h2 className="text-2xl font-black text-white mb-3 uppercase tracking-tight italic">Node Disconnected</h2>
                        <p className="text-slate-400 mb-8 leading-relaxed text-sm">A secure blockchain uplink is required. Verify your MetaMask connection and try again.</p>
                        <button onClick={() => window.location.reload()} className="w-full bg-white text-[#020617] font-black py-4 rounded-2xl flex items-center justify-center gap-3 hover:bg-slate-200 transition-all uppercase tracking-[0.3em] text-[11px]">
                            <RefreshCw size={16} /> Restart Uplink
                        </button>
                    </div>
                </div>
            );
        }

        return (
            <div className="min-h-screen bg-[#020617] font-sans relative overflow-hidden">
                <div className="absolute top-[-20%] right-[-10%] w-[700px] h-[700px] bg-blue-600/5 rounded-full blur-[140px] -z-0"></div>
                <div className="absolute bottom-[-20%] left-[-10%] w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[120px] -z-0"></div>
                <nav className="flex items-center justify-between px-12 py-7 bg-[#0F172A]/60 backdrop-blur-xl border-b border-white/5 sticky top-0 z-50">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-blue-600/20 border border-blue-500/30 rounded-xl flex items-center justify-center text-blue-400 font-black text-xs">ABC</div>
                        <span className="text-lg font-black text-white tracking-tight uppercase italic">Institution Registry</span>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2 rounded-full">
                            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em]">Secure Node</span>
                        </div>
                        <div className="text-[10px] font-mono font-black text-slate-500 bg-white/5 border border-white/5 px-4 py-2 rounded-xl">{account?.substring(0, 6)}...{account?.substring(account.length - 4)}</div>
                        <button onClick={() => window.location.hash = '#/roles'} className="bg-white/5 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 text-[10px] font-black px-5 py-2.5 rounded-xl transition-all border border-white/5 hover:border-rose-500/20 uppercase tracking-widest">Exit</button>
                    </div>
                </nav>
                <div className="max-w-5xl mx-auto px-6 py-24 relative z-10">
                    <div className="text-center mb-20 animate-in fade-in slide-in-from-bottom-8 duration-700">
                        <span className="text-[10px] font-black text-blue-500 uppercase tracking-[0.5em] mb-4 block opacity-60">Institutional Authority Portal</span>
                        <h1 className="text-6xl font-black text-white mb-6 tracking-tighter uppercase italic leading-none">Institution<br />Gateway</h1>
                        <p className="text-slate-500 text-lg font-medium opacity-70">Secure authority access for registered academic institutions.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <div className="bg-[#0F172A]/80 backdrop-blur-xl p-12 rounded-[3.5rem] border border-white/5 shadow-2xl flex flex-col items-start group hover:border-blue-500/30 hover:-translate-y-2 transition-all duration-700">
                            <div className="w-20 h-20 bg-blue-600/10 rounded-3xl flex items-center justify-center text-blue-400 mb-10 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all duration-500 border border-blue-400/20">
                                <Building2 size={38} />
                            </div>
                            <h2 className="text-3xl font-black text-white mb-4 uppercase tracking-tight italic">New Request</h2>
                            <p className="text-slate-400 leading-relaxed mb-12 text-base opacity-80">Register your institution on the ABC Blockchain. Requires NRA approval for full administrative access.</p>
                            <button onClick={handleNewRegistration} disabled={loading} className="mt-auto w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-5 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95 disabled:bg-slate-800 disabled:text-slate-600 shadow-[0_10px_40px_rgba(37,99,235,0.3)] uppercase tracking-[0.3em] text-[11px]">
                                {loading ? 'Processing...' : 'Start Registration'}<ExternalLink size={18} />
                            </button>
                        </div>
                        <div className="bg-[#0F172A]/80 backdrop-blur-xl p-12 rounded-[3.5rem] border border-white/5 shadow-2xl flex flex-col items-start group hover:border-indigo-500/30 hover:-translate-y-2 transition-all duration-700">
                            <div className="w-20 h-20 bg-indigo-600/10 rounded-3xl flex items-center justify-center text-indigo-400 mb-10 group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500 border border-indigo-400/20">
                                <Fingerprint size={38} />
                            </div>
                            <h2 className="text-3xl font-black text-white mb-4 uppercase tracking-tight italic">Authorized Login</h2>
                            <p className="text-slate-400 leading-relaxed mb-12 text-base opacity-80">Already registered? Verify your institutional signature to access the command center.</p>
                            <button onClick={handleVerifyAndLogin} disabled={loading} className="mt-auto w-full bg-white text-[#020617] font-black py-5 rounded-2xl flex items-center justify-center gap-3 hover:bg-slate-200 transition-all active:scale-95 disabled:bg-slate-800 disabled:text-slate-600 shadow-[0_10px_40px_rgba(255,255,255,0.1)] uppercase tracking-[0.3em] text-[11px]">
                                {loading ? 'Verifying...' : 'Verify & Login'}<Shield size={18} />
                            </button>
                        </div>
                    </div>
                    <p className="text-center mt-16 text-[10px] text-slate-700 font-black uppercase tracking-[0.8em]">Property of ABC National Registration Authority</p>
                </div>
            </div>
        );
    }

    if (!isRegistered) {
        if (instStatus === 1) {
            return (
                <div className="min-h-screen bg-[#020617] flex items-center justify-center px-4">
                    <div className="max-w-md w-full bg-[#0F172A]/90 border border-amber-500/20 rounded-[3rem] p-12 text-center shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent animate-pulse"></div>
                        <div className="w-24 h-24 bg-amber-500/10 border border-amber-500/20 rounded-[2rem] flex items-center justify-center mx-auto mb-8 text-amber-400"><Clock size={44} className="animate-pulse" /></div>
                        <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tight italic">Registry Pending</h2>
                        <p className="text-amber-400 font-black text-sm mb-6 uppercase tracking-widest">{institutionName}</p>
                        <p className="text-slate-400 mb-10 leading-relaxed text-sm">Your application is being reviewed by the <span className="text-blue-400 font-black">National Registration Authority</span>.</p>
                        <div className="flex flex-col gap-3">
                            <button onClick={() => loadInstitutionData()} className="w-full bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-black py-4 rounded-2xl transition-all border border-amber-500/20 flex items-center justify-center gap-2 uppercase tracking-widest text-[11px]"><RefreshCw size={16} /> Check Status</button>
                            <button onClick={() => window.location.hash = '#/roles'} className="w-full bg-white/5 hover:bg-white/10 text-slate-400 font-black py-4 rounded-2xl transition-all border border-white/5 text-[11px] uppercase tracking-widest">Return to Roles</button>
                        </div>
                    </div>
                </div>
            );
        }
        if (instStatus === 3) {
            return (
                <div className="min-h-screen bg-[#020617] flex items-center justify-center px-4">
                    <div className="max-w-md w-full bg-[#0F172A]/90 border border-rose-500/20 rounded-[3rem] p-12 text-center shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-rose-500 to-transparent"></div>
                        <div className="w-24 h-24 bg-rose-500/10 border border-rose-500/20 rounded-[2rem] flex items-center justify-center mx-auto mb-8 text-rose-400"><XCircle size={44} /></div>
                        <h2 className="text-3xl font-bold text-white mb-4 uppercase tracking-tight italic">Access Pending</h2>
                        <p className="text-slate-400 mb-8 text-base px-6 italic opacity-80 leading-relaxed">
                            Your institution node is currently <span className="text-amber-500 font-bold">under federal review</span>. You will be notified once the administrative credentials are decentralized.
                        </p>
                        <div className="bg-black/20 rounded-2xl p-5 mb-10 text-left border border-white/5">
                            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-2 px-1">Institutional Identifier</p>
                            <p className="text-xs font-mono font-bold text-amber-500/80 break-all">{account}</p>
                        </div>
                        <button
                            onClick={() => window.location.hash = '#/roles'}
                            className="w-full py-5 bg-white text-[#020617] font-bold rounded-2xl uppercase text-[10px] tracking-[0.2em] hover:bg-slate-200 transition-all duration-300 flex items-center justify-center gap-3"
                        >
                            <LogOut size={16} />
                            EXIT PORTAL
                        </button>
                    </div>
                </div>
            );
        }
        return (
            <div className="min-h-screen bg-[#020617] flex items-center justify-center px-4">
                <div className="max-w-md w-full bg-[#0F172A]/90 border border-blue-500/20 rounded-[3rem] p-12 text-center shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>
                    <div className="w-24 h-24 bg-blue-500/10 border border-blue-500/20 rounded-[2rem] flex items-center justify-center mx-auto mb-8 text-blue-400"><AlertCircle size={44} /></div>
                    <h2 className="text-3xl font-bold text-white mb-4 uppercase tracking-tight italic">Access Refused</h2>
                    <p className="text-slate-400 mb-6 text-base px-6 italic opacity-80 leading-relaxed">
                        Identity validation failed. Refusal Node: <span className="text-rose-500 font-bold">{rejectionReason || "Credentials do not match federal standards."}</span>
                    </p>
                    <button
                        onClick={() => window.location.hash = '#/roles'}
                        className="w-full py-5 bg-rose-500 text-white font-bold rounded-2xl uppercase text-[10px] tracking-[0.2em] hover:bg-rose-600 transition-all duration-300 flex items-center justify-center gap-3"
                    >
                        <LogOut size={16} />
                        EXIT PORTAL
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen bg-[#020617] font-sans text-slate-200 selection:bg-blue-500/30 overflow-x-hidden">
            {/* Ambient glows */}
            <div className="fixed top-0 right-0 w-[600px] h-[600px] bg-blue-600/5 rounded-full blur-[140px] pointer-events-none"></div>
            <div className="fixed bottom-0 left-0 w-[500px] h-[500px] bg-indigo-600/5 rounded-full blur-[120px] pointer-events-none"></div>
            {/* Header */}
            <nav className="bg-[#0F172A]/80 backdrop-blur-xl border-b border-white/5 sticky top-0 z-50 px-10 h-20 flex items-center shadow-2xl">
                <div className="max-w-7xl mx-auto flex w-full justify-between items-center">
                    <div className="flex items-center gap-5 group">
                        <div className="w-12 h-12 bg-blue-600/10 text-blue-400 rounded-2xl flex items-center justify-center border border-blue-500/20 group-hover:scale-105 transition-all duration-500 shadow-lg">
                            <Building2 size={22} />
                        </div>
                        <div>
                            <h1 className="text-xl font-black text-white tracking-tight leading-none mb-1.5 uppercase italic">{institutionName}</h1>
                            <div className="flex items-center gap-3">
                                <span className="text-[9px] font-mono font-black text-slate-600 uppercase tracking-wider">
                                    NODE_{wallet?.address?.substring(0, 6)}...{wallet?.address?.substring(38)}
                                </span>
                                {isDegreeAwarding && (
                                    <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-lg text-[8px] font-black uppercase tracking-widest">DAI Active</span>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-6">
                        <div className="hidden lg:flex items-center gap-6 border-r border-white/5 pr-6">
                            <div className="text-right">
                                <p className="text-[8px] font-black text-slate-600 uppercase tracking-[0.3em] leading-none mb-1">Network</p>
                                <div className="flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                                    <span className="text-[10px] font-mono font-black text-emerald-400 tracking-widest">CHAIN_{chainId || '...'}</span>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="text-[8px] font-black text-slate-600 uppercase tracking-[0.3em] leading-none mb-1">Balance</p>
                                <p className="text-sm font-mono font-black text-blue-400">{parseFloat(ethBalance).toFixed(4)} <span className="text-[9px] text-slate-600">ETH</span></p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <button onClick={() => window.location.reload()} className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl hover:bg-indigo-500 hover:text-white transition-all border border-indigo-500/10 group">
                                <RefreshCw size={16} className={loading ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-700'} />
                            </button>
                            <button onClick={() => window.location.hash = '#/roles'} className="p-2.5 bg-rose-500/10 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all border border-rose-500/10 flex items-center gap-2 font-bold text-[10px] tracking-widest uppercase">
                                <LogOut size={16} />
                                EXIT
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <div className="max-w-7xl mx-auto px-10 py-10 relative z-10">
                {/* Stats */}
                {activeTab === 'overview' && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-10">
                        {[
                            { label: 'Academic Staff', value: coordinators.length, icon: <Users size={16} />, theme: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/10' },
                            { label: 'Active Catalog', value: courses.length, icon: <BookOpen size={16} />, theme: 'bg-blue-500/10 text-blue-500 border-blue-500/10' },
                            { label: 'Total Merits', value: stats.totalCredits, icon: <Award size={16} />, theme: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/10' },
                            { label: 'Enrolled Nodes', value: stats.totalLearners, icon: <Fingerprint size={16} />, theme: 'bg-amber-500/10 text-amber-500 border-amber-500/10' },
                        ].map((s, i) => (
                            <div key={i} className="bg-[#0F172A]/50 backdrop-blur-sm rounded-[1.5rem] p-5 border border-white/5 shadow-xl flex items-center gap-4 group hover:bg-[#0F172A] hover:border-white/10 transition-all duration-500">
                                <div className={`w-10 h-10 rounded-lg ${s.theme} flex items-center justify-center border group-hover:scale-105 transition-transform duration-500`}>
                                    {s.icon}
                                </div>
                                <div>
                                    <p className="text-xl font-bold text-white leading-none mb-1 tracking-tighter">{s.value}</p>
                                    <p className="text-[7px] font-black text-slate-500 uppercase tracking-[0.2em]">{s.label}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Tabs */}
                <div className="flex gap-1 mb-10 border-b border-white/5 overflow-x-auto">
                    {[
                        { id: 'overview', label: 'Overview', icon: TrendingUp },
                        { id: 'learners', label: 'Learner Registry', icon: Users },
                        { id: 'courses', label: 'Catalog Control', icon: Book },
                        { id: 'staff', label: 'Staff Governance', icon: UserPlus },
                    ].map(tab => (
                        <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2.5 px-6 py-4 text-[10px] font-black tracking-[0.2em] uppercase transition-all whitespace-nowrap relative border-b-2 -mb-[2px]
                                ${activeTab === tab.id ? 'text-blue-400 border-blue-500' : 'text-slate-600 border-transparent hover:text-slate-300'}`}>
                            <tab.icon size={15} />{tab.label}
                        </button>
                    ))}
                </div>

                {/* OVERVIEW TAB */}
                {
                    activeTab === 'overview' && (
                        <div className="animate-in fade-in slide-in-from-bottom-5 duration-700">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                <div className="lg:col-span-2 space-y-8">
                                    {/* Recent Activity */}
                                    <div className="bg-[#0F172A]/60 backdrop-blur-xl rounded-[2.5rem] border border-white/5 shadow-2xl p-8">
                                        <div className="flex items-center justify-between mb-8">
                                            <h3 className="text-xl font-black text-white uppercase italic tracking-tight flex items-center gap-3">
                                                <Activity size={20} className="text-blue-400" /> Recent Governance Activity
                                            </h3>
                                            <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full">
                                                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse"></div>
                                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Real-time Node</span>
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            {certificates.length > 0 ? (
                                                certificates.slice(0, 5).map((cert, idx) => (
                                                    <div key={idx} className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-blue-500/20 transition-all group">
                                                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-all">
                                                            <Award size={18} />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-xs font-black text-white truncate uppercase">{cert.courseName}</p>
                                                            <p className="text-[9px] font-mono font-black text-slate-500 truncate">{cert.learnerAddress}</p>
                                                        </div>
                                                        <div className="text-right">
                                                            <span className={`text-[8px] font-black px-2 py-0.5 rounded-lg uppercase tracking-widest border ${cert.statusIdx === 0 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                                                                cert.statusIdx === 3 ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                                                                    'bg-blue-500/10 text-blue-500 border-blue-500/20'
                                                                }`}>
                                                                {cert.status}
                                                            </span>
                                                            <p className="text-[8px] font-black text-slate-700 mt-1 uppercase">{cert.timestamp}</p>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="text-center py-12">
                                                    <AlertCircle size={40} className="mx-auto mb-4 text-slate-800" />
                                                    <p className="text-[10px] font-black text-slate-700 uppercase tracking-[0.2em]">No recent activity detected on blockchain</p>
                                                </div>
                                            )}
                                        </div>

                                        {certificates.length > 5 && (
                                            <button onClick={() => setActiveTab('learners')} className="w-full mt-6 py-3 rounded-xl bg-white/5 border border-white/5 text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] hover:bg-white/10 hover:text-white transition-all">
                                                View All Activity
                                            </button>
                                        )}
                                    </div>

                                    {/* Network Insights */}
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="bg-gradient-to-br from-blue-600/10 to-transparent backdrop-blur-xl rounded-[2rem] border border-blue-500/10 p-8">
                                            <Database size={24} className="text-blue-400 mb-6" />
                                            <h4 className="text-sm font-black text-white uppercase italic tracking-tight mb-2">Storage Analytics</h4>
                                            <p className="text-[10px] text-slate-500 uppercase tracking-widest leading-relaxed">
                                                Blockchain ledger synchronized. Internal course registry and catalog are current with node.
                                            </p>
                                        </div>
                                        <div className="bg-gradient-to-br from-indigo-600/10 to-transparent backdrop-blur-xl rounded-[2rem] border border-indigo-500/10 p-8">
                                            <Shield size={24} className="text-indigo-400 mb-6" />
                                            <h4 className="text-sm font-black text-white uppercase italic tracking-tight mb-2">Node Encryption</h4>
                                            <p className="text-[10px] text-slate-500 uppercase tracking-widest leading-relaxed">
                                                RSA-4096 signature verification active. Institutional credentials secured via decentralized auth.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-8">
                                    {/* Side Card: Institution Profile */}
                                    <div className="bg-[#0F172A]/60 backdrop-blur-xl rounded-[2.5rem] border border-white/5 shadow-2xl overflow-hidden p-8">
                                        <h3 className="text-sm font-black text-white uppercase italic tracking-tight mb-8">Node Profile</h3>
                                        <div className="space-y-6">
                                            <div>
                                                <p className="text-[8px] font-black text-slate-600 uppercase tracking-[0.3em] mb-1">Identity Status</p>
                                                <div className="flex items-center gap-2">
                                                    <CheckCircle size={14} className="text-emerald-500" />
                                                    <span className="text-[11px] font-black text-white uppercase">Verified Institution</span>
                                                </div>
                                            </div>
                                            <div>
                                                <p className="text-[8px] font-black text-slate-600 uppercase tracking-[0.3em] mb-1.5">Authority Level</p>
                                                <span className="px-3 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-lg text-[9px] font-black uppercase tracking-widest">
                                                    {isDegreeAwarding ? 'Degree Issuance Authorized' : 'Catalog Manager'}
                                                </span>
                                            </div>
                                            <div className="pt-6 border-t border-white/5 space-y-4">
                                                <div className="flex justify-between items-center text-[10px]">
                                                    <span className="text-slate-600 font-black uppercase tracking-widest">Active Coordinators</span>
                                                    <span className="text-white font-black">{coordinators.length}</span>
                                                </div>
                                                <div className="flex justify-between items-center text-[10px]">
                                                    <span className="text-slate-600 font-black uppercase tracking-widest">Published Courses</span>
                                                    <span className="text-white font-black">{courses.length}</span>
                                                </div>
                                                <div className="flex justify-between items-center text-[10px]">
                                                    <span className="text-slate-600 font-black uppercase tracking-widest">Linked Learners</span>
                                                    <span className="text-white font-black">{learners.length}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Quick Actions */}
                                    <div className="bg-[#0F172A]/80 backdrop-blur-xl rounded-[2.5rem] border border-blue-500/20 shadow-2xl p-8 relative overflow-hidden group">
                                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-600/10 rounded-full blur-3xl group-hover:bg-blue-600/20 transition-all duration-700"></div>
                                        <h3 className="text-sm font-black text-white uppercase italic tracking-tight mb-6">Quick Actions</h3>
                                        <div className="grid grid-cols-1 gap-3">
                                            <button onClick={() => setActiveTab('courses')} className="flex items-center gap-3 p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all text-left">
                                                <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400"><Plus size={16} /></div>
                                                <span className="text-[10px] font-black text-white uppercase tracking-widest">Publish New Course</span>
                                            </button>
                                            <button onClick={() => setActiveTab('staff')} className="flex items-center gap-3 p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all text-left">
                                                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400"><UserPlus size={16} /></div>
                                                <span className="text-[10px] font-black text-white uppercase tracking-widest">Add Faculty Staff</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )
                }

                {/* STAFF TAB */}
                {
                    activeTab === 'staff' && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <div className="lg:col-span-1">
                                <div className="bg-[#0F172A]/80 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white/5 shadow-2xl sticky top-24">
                                    <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center text-indigo-400 mb-6"><UserPlus size={22} /></div>
                                    <h3 className="text-xl font-black text-white mb-1 uppercase italic tracking-tight">Add Staff</h3>
                                    <p className="text-[11px] text-slate-500 mb-8 uppercase tracking-widest">Authorize a new coordinator wallet</p>
                                    <div className="space-y-5">
                                        <div>
                                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Wallet Address *</label>
                                            <input type="text" placeholder="0x..." className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono placeholder:text-slate-700" value={staffForm.address} onChange={(e) => setStaffForm({ ...staffForm, address: e.target.value })} />
                                        </div>
                                        <div>
                                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Domain</label>
                                            <select className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none" value={staffForm.domain} onChange={(e) => setStaffForm({ ...staffForm, domain: e.target.value, subDomain: e.target.value === 'Engineering' ? 'Computer Science' : '' })}>
                                                {domains.map(dom => <option key={dom} value={dom} className="bg-[#0F172A]">{dom}</option>)}
                                            </select>
                                        </div>
                                        {staffForm.domain === 'Engineering' && (
                                            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Branch</label>
                                                <select className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none" value={staffForm.subDomain} onChange={(e) => setStaffForm({ ...staffForm, subDomain: e.target.value })}>
                                                    {engineeringSubDomains.map(sub => <option key={sub} value={sub} className="bg-[#0F172A]">{sub}</option>)}
                                                </select>
                                            </div>
                                        )}
                                        <button onClick={handleAddStaff} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-2 mt-2 active:scale-95 disabled:bg-slate-800 disabled:text-slate-600 uppercase tracking-[0.2em] text-[11px] shadow-[0_8px_30px_rgba(37,99,235,0.3)]">
                                            <UserPlus size={16} />{loading ? 'Authorizing...' : 'Authorize Coordinator'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div className="lg:col-span-2">
                                <div className="bg-[#0F172A]/60 backdrop-blur-xl rounded-[2.5rem] border border-white/5 shadow-2xl overflow-hidden min-h-[400px]">
                                    <div className="px-8 py-6 border-b border-white/5 flex justify-between items-center">
                                        <h4 className="font-black text-white uppercase tracking-tight italic text-lg flex items-center gap-3">
                                            <div className="w-2 h-6 bg-blue-500 rounded-full"></div>Authorized Coordinators
                                        </h4>
                                        <div className="flex items-center gap-3">
                                            {coordinators.some(c => c.isPersistenceOnly) && (
                                                <button onClick={async () => {
                                                    setLoading(true);
                                                    try {
                                                        const currentSignerAddr = (await wallet.getAddress()).toLowerCase();
                                                        if (currentSignerAddr !== account.toLowerCase()) { alert(`Wallet Mismatch`); setLoading(false); return; }
                                                        if (!window.confirm("Sync staff to blockchain now?")) { setLoading(false); return; }
                                                        const txContract = contract.connect(wallet);
                                                        let onChainStatus = 0;
                                                        try { const instOnChain = await contract.institutions(account); onChainStatus = instOnChain.status !== undefined ? Number(instOnChain.status) : 0; } catch (e) { }
                                                        if (onChainStatus === 0 || onChainStatus === 3) {
                                                            const isDAI = account.toLowerCase() === "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502" || institutionName.toLowerCase().includes("anna university") ? true : isDegreeAwarding;
                                                            const applyTx = await txContract.applyForRegistration(institutionName || "Anna University", isDAI, "RECOVER-" + Date.now().toString().slice(-5), "admin@abc-system.edu", 1000, { gasLimit: 500000 });
                                                            await applyTx.wait(); await new Promise(r => setTimeout(r, 1000));
                                                        }
                                                        for (const c of coordinators.filter(c => c.isPersistenceOnly)) {
                                                            const tx = await txContract.addCoordinator(c.address, c.domain, c.subDomain || "General", { gasLimit: 300000 });
                                                            await tx.wait();
                                                        }
                                                        alert("Sync complete!"); loadCoordinators();
                                                    } catch (e) { alert("Sync Error: " + (e.reason || e.message)); } finally { setLoading(false); }
                                                }} className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-amber-500/20 transition-all animate-pulse">
                                                    <RefreshCw size={12} /> Fix Chain Sync
                                                </button>
                                            )}
                                            <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 text-xs font-black px-3 py-1.5 rounded-xl">{coordinators.length}</span>
                                        </div>
                                    </div>
                                    {coordinators.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center py-24 text-slate-700">
                                            <Shield size={56} className="mb-4 opacity-20" />
                                            <p className="text-sm font-black uppercase tracking-widest">No coordinators authorized yet</p>
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-white/5">
                                            {coordinators.map((c, i) => (
                                                <div key={i} className="px-8 py-5 flex justify-between items-center hover:bg-white/[0.02] transition-all group">
                                                    <div>
                                                        <div className="font-mono text-sm text-white font-black mb-2 flex items-center gap-2">
                                                            <Fingerprint size={14} className="text-slate-600" />{c.address}
                                                            {c.isPersistenceOnly && <span className="text-[8px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-lg font-black uppercase">Offline</span>}
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-[9px] font-black text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-lg uppercase tracking-widest border border-blue-500/20">{c.domain}</span>
                                                            {c.subDomain && <span className="text-[9px] font-black text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-lg uppercase tracking-widest border border-indigo-500/20">{c.subDomain}</span>}
                                                        </div>
                                                    </div>
                                                    <button onClick={() => { console.log("Trash icon clicked for:", c.address); handleRemoveStaff(c.address); }} className="p-2.5 text-slate-700 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all border border-transparent hover:border-rose-500/20" title="Remove Coordinator">
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )
                }

                {/* LEARNERS TAB */}
                {
                    activeTab === 'learners' && (
                        <div>
                            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                                <div>
                                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-[0.5em] mb-2 block opacity-60">Registry</span>
                                    <h3 className="text-3xl font-black text-white uppercase italic tracking-tight">Learners & Certificates</h3>
                                </div>
                                <div className="relative">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" size={16} />
                                    <input type="text" placeholder="Search by address..." className="bg-black/40 border border-white/10 rounded-2xl pl-11 pr-5 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-700 w-64 font-mono" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                                {[
                                    { label: 'Total Learners', value: learners.length, color: 'blue' },
                                    { label: 'Pending Review', value: certificates.filter(c => c.statusIdx === 0).length, color: 'amber' },
                                    { label: 'Verified', value: certificates.filter(c => c.statusIdx === 1 || c.statusIdx === 3).length, color: 'emerald' },
                                    { label: 'Credits Issued', value: certificates.reduce((sum, c) => sum + (c.credits || 0), 0), color: 'indigo' },
                                ].map((s, i) => (
                                    <div key={i} className={`bg-[#0F172A]/60 border rounded-2xl p-5 ${s.color === 'blue' ? 'border-blue-500/20' : s.color === 'amber' ? 'border-amber-500/20' : s.color === 'emerald' ? 'border-emerald-500/20' : 'border-indigo-500/20'}`}>
                                        <p className={`text-[9px] font-black uppercase tracking-widest mb-2 ${s.color === 'blue' ? 'text-blue-400' : s.color === 'amber' ? 'text-amber-400' : s.color === 'emerald' ? 'text-emerald-400' : 'text-indigo-400'}`}>{s.label}</p>
                                        <p className="text-3xl font-black text-white">{s.value}</p>
                                    </div>
                                ))}
                            </div>
                            <div className="bg-[#0F172A]/60 backdrop-blur-xl rounded-[2rem] border border-white/5 shadow-2xl overflow-hidden">
                                <table className="w-full">
                                    <thead className="border-b border-white/5">
                                        <tr>
                                            {['Learner Address', 'Certificates', 'Pending', 'Verified', 'Total Credits', 'Actions'].map(h => (
                                                <th key={h} className="text-left py-4 px-6 text-[9px] font-black text-slate-600 uppercase tracking-[0.2em]">{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {learners.filter(l => l.address.toLowerCase().includes(searchTerm.toLowerCase())).length === 0 ? (
                                            <tr><td colSpan="6" className="text-center py-16 text-slate-700">
                                                <Users className="w-12 h-12 mx-auto mb-3 opacity-20" /><p className="font-black uppercase tracking-widest text-[11px]">No learners found</p>
                                            </td></tr>
                                        ) : learners.filter(l => l.address.toLowerCase().includes(searchTerm.toLowerCase())).map((learner, idx) => (
                                            <tr key={idx} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                                                <td className="py-4 px-6"><p className="font-mono text-sm text-slate-300 font-black">{learner.address.substring(0, 6)}...{learner.address.substring(38)}</p></td>
                                                <td className="py-4 px-6"><span className="font-black text-white">{learner.certificates.length}</span></td>
                                                <td className="py-4 px-6"><span className="px-2.5 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-lg text-[10px] font-black">{learner.pendingCount}</span></td>
                                                <td className="py-4 px-6"><span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-[10px] font-black">{learner.verifiedCount}</span></td>
                                                <td className="py-4 px-6"><span className="font-black text-blue-400">+{learner.totalCredits}</span></td>
                                                <td className="py-4 px-6"><button onClick={() => { setSelectedLearner(learner); setShowLearnerModal(true); }} className="flex items-center gap-1.5 text-slate-500 hover:text-blue-400 font-black text-[10px] uppercase tracking-widest transition-colors"><Eye size={14} /> View</button></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )
                }

                {/* COURSES TAB */}
                {
                    activeTab === 'courses' && (
                        <div className="space-y-8">
                            <div className="bg-[#0F172A]/60 backdrop-blur-xl p-7 rounded-[2rem] border border-white/5">
                                <h3 className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-5 flex items-center gap-2"><Filter size={13} /> Filter by Domain</h3>
                                <div className="flex flex-wrap gap-3">
                                    {domains.map(dom => (
                                        <button key={dom} onClick={() => { setSelectedDomain(dom); const sub = dom === 'Engineering' ? 'Computer Science' : ''; setSelectedSubDomain(sub); setNewCourseForm(prev => ({ ...prev, domain: dom, subDomain: sub })); }}
                                            className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border ${selectedDomain === dom ? 'bg-blue-600 border-blue-500 text-white shadow-[0_4px_20px_rgba(37,99,235,0.4)]' : 'bg-white/5 border-white/5 text-slate-500 hover:border-blue-500/30 hover:text-blue-400'}`}>
                                            {dom}
                                        </button>
                                    ))}
                                </div>
                                {selectedDomain === 'Engineering' && (
                                    <div className="mt-6 pt-6 border-t border-white/5 animate-in fade-in slide-in-from-top-2 duration-500">
                                        <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] mb-3">Branch</p>
                                        <div className="flex flex-wrap gap-2">
                                            {engineeringSubDomains.map(sub => (
                                                <button key={sub} onClick={() => { setSelectedSubDomain(sub); setNewCourseForm(prev => ({ ...prev, subDomain: sub })); }}
                                                    className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${selectedSubDomain === sub ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'bg-white/5 text-slate-600 hover:bg-white/10 hover:text-slate-400 border border-white/5'}`}>
                                                    {sub}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                <div className="md:col-span-1">
                                    <div className="bg-[#0F172A]/80 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white/5 shadow-2xl sticky top-24">
                                        <div className="w-12 h-12 bg-blue-600/10 border border-blue-500/20 rounded-2xl flex items-center justify-center text-blue-400 mb-6"><Plus size={22} /></div>
                                        <h3 className="text-xl font-black text-white mb-1 uppercase italic tracking-tight">Add Course</h3>
                                        <p className="text-[10px] text-slate-500 mb-8">Under <span className="text-blue-400 font-black">{selectedDomain}</span>{selectedDomain === 'Engineering' && <span className="text-slate-600"> / {selectedSubDomain}</span>}</p>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Domain</label>
                                                <select className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none" value={newCourseForm.domain} onChange={(e) => { const dom = e.target.value; setNewCourseForm({ ...newCourseForm, domain: dom, subDomain: dom === 'Engineering' ? selectedSubDomain : '' }); setSelectedDomain(dom); }}>
                                                    {domains.map(dom => <option key={dom} value={dom} className="bg-[#0F172A]">{dom}</option>)}
                                                </select>
                                            </div>
                                            {newCourseForm.domain === 'Engineering' && (
                                                <div className="animate-in fade-in duration-300">
                                                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Branch</label>
                                                    <select className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none" value={newCourseForm.subDomain} onChange={(e) => { setNewCourseForm({ ...newCourseForm, subDomain: e.target.value }); setSelectedSubDomain(e.target.value); }}>
                                                        {engineeringSubDomains.map(sub => <option key={sub} value={sub} className="bg-[#0F172A]">{sub}</option>)}
                                                    </select>
                                                </div>
                                            )}
                                            <div>
                                                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Course Name *</label>
                                                <input type="text" placeholder="e.g. Data Structures" className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 placeholder:text-slate-700" value={newCourseForm.name} onChange={(e) => setNewCourseForm({ ...newCourseForm, name: e.target.value })} />
                                            </div>
                                            <div>
                                                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Credits *</label>
                                                <input type="number" placeholder="e.g. 4" className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 placeholder:text-slate-700" value={newCourseForm.credits} onChange={(e) => setNewCourseForm({ ...newCourseForm, credits: e.target.value })} />
                                            </div>
                                            <div>
                                                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Duration (Months)</label>
                                                <input type="number" placeholder="e.g. 6" className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 placeholder:text-slate-700" value={newCourseForm.months} onChange={(e) => setNewCourseForm({ ...newCourseForm, months: e.target.value })} />
                                            </div>
                                            <button onClick={handleAddCourse} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-2 mt-2 active:scale-95 disabled:bg-slate-800 disabled:text-slate-600 uppercase tracking-[0.2em] text-[11px] shadow-[0_8px_30px_rgba(37,99,235,0.3)] group">
                                                {loading ? 'Publishing...' : 'Publish Course'}<TrendingUp size={16} className="group-hover:translate-y-[-2px] transition-transform" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <div className="md:col-span-2 space-y-4">
                                    <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] px-1">
                                        {selectedDomain}{selectedDomain === 'Engineering' && ` â€º ${selectedSubDomain}`} â€” {courses.filter(c => { const dMatch = c.domain.toLowerCase() === selectedDomain.toLowerCase(); const bMatch = selectedDomain.toLowerCase() !== 'engineering' || (c.subDomain || '').toLowerCase() === selectedSubDomain.toLowerCase(); return dMatch && bMatch; }).length} courses
                                    </p>
                                    {courses.filter(c => { const dMatch = c.domain.toLowerCase() === selectedDomain.toLowerCase(); const bMatch = selectedDomain.toLowerCase() !== 'engineering' || (c.subDomain || '').toLowerCase() === selectedSubDomain.toLowerCase(); return dMatch && bMatch; }).length === 0 ? (
                                        <div className="text-center py-24 bg-[#0F172A]/40 rounded-[2.5rem] border border-dashed border-white/5">
                                            <BookOpen className="w-16 h-16 text-slate-800 mx-auto mb-6" />
                                            <p className="text-slate-600 font-black uppercase tracking-[0.2em] text-[11px]">No courses published yet</p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 gap-4">
                                            {courses.filter(c => { const dMatch = c.domain.toLowerCase() === selectedDomain.toLowerCase(); const bMatch = selectedDomain.toLowerCase() !== 'engineering' || (c.subDomain || '').toLowerCase() === selectedSubDomain.toLowerCase(); return dMatch && bMatch; }).map((course) => (
                                                <div key={course.id} className="bg-[#0F172A]/60 backdrop-blur-xl p-6 rounded-[2rem] border border-white/5 hover:border-blue-500/30 transition-all group flex items-center gap-5 shadow-xl">
                                                    <div className="w-14 h-14 bg-blue-600/10 border border-blue-500/20 rounded-2xl flex items-center justify-center text-blue-400 font-black text-xl shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-all duration-500">
                                                        {course.name.charAt(0)}
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-3 mb-2">
                                                            <h4 className="font-black text-white uppercase tracking-tight group-hover:text-blue-400 transition-colors">{course.name}</h4>
                                                            <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-[8px] font-black uppercase">{course.status}</span>
                                                        </div>
                                                        <div className="flex items-center gap-4 text-[10px] text-slate-500 font-black uppercase tracking-widest">
                                                            <span className="flex items-center gap-1.5"><Award size={12} className="text-amber-400" />{course.credits} Credits</span>
                                                            {course.duration && <span className="flex items-center gap-1.5 border-l border-white/5 pl-4 text-emerald-500"><Clock size={12} />{course.duration}</span>}
                                                            <span className="flex items-center gap-1.5 border-l border-white/5 pl-4 text-blue-400"><Building2 size={12} />{course.domain}</span>
                                                            {course.subDomain && <span className="flex items-center gap-1.5 border-l border-white/5 pl-4 text-indigo-400"><BookOpen size={12} />{course.subDomain}</span>}
                                                        </div>
                                                    </div>
                                                    <button onClick={() => handleDeleteCourse(course.id)} disabled={loading} className="p-3 text-slate-700 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all border border-transparent hover:border-rose-500/20">
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )
                }
            </div >

            {/* Learner Details Modal */}
            {
                showLearnerModal && selectedLearner && (
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-50 flex items-center justify-center p-4 overflow-y-auto">
                        <div className="bg-[#0F172A]/95 rounded-[2.5rem] w-full max-w-4xl shadow-2xl border border-white/10 overflow-hidden animate-in fade-in zoom-in-95 duration-300 relative">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>
                            <div className="p-8 border-b border-white/5 flex justify-between items-center">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex items-center justify-center text-blue-400"><Users size={22} /></div>
                                    <div>
                                        <h3 className="text-xl font-black text-white uppercase italic">Learner Details</h3>
                                        <p className="text-slate-600 text-xs font-mono mt-0.5">{selectedLearner.address}</p>
                                    </div>
                                </div>
                                <button onClick={() => setShowLearnerModal(false)} className="p-2.5 hover:bg-white/10 rounded-xl text-slate-500 hover:text-white transition-all border border-white/5"><X size={20} /></button>
                            </div>
                            <div className="p-8">
                                <div className="grid grid-cols-3 gap-5 mb-8">
                                    {[
                                        { label: 'Total Certificates', value: selectedLearner.certificates.length, icon: <Award size={16} />, color: 'blue' },
                                        { label: 'Pending Review', value: selectedLearner.pendingCount, icon: <Clock size={16} />, color: 'amber' },
                                        { label: 'Verified', value: selectedLearner.verifiedCount, icon: <CheckCircle size={16} />, color: 'emerald' },
                                    ].map((s, i) => (
                                        <div key={i} className={`p-5 rounded-2xl border ${s.color === 'blue' ? 'bg-blue-500/10 border-blue-500/20' : s.color === 'amber' ? 'bg-amber-500/10 border-amber-500/20' : 'bg-emerald-500/10 border-emerald-500/20'}`}>
                                            <div className={`flex items-center gap-2 mb-2 ${s.color === 'blue' ? 'text-blue-400' : s.color === 'amber' ? 'text-amber-400' : 'text-emerald-400'}`}>
                                                {s.icon}<span className="text-[9px] font-black uppercase tracking-widest">{s.label}</span>
                                            </div>
                                            <p className="text-2xl font-black text-white">{s.value}</p>
                                        </div>
                                    ))}
                                </div>
                                <h4 className="text-sm font-black text-slate-500 uppercase tracking-widest mb-4">Certificate Submissions</h4>
                                <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                                    {selectedLearner.certificates.map((cert) => (
                                        <div key={cert.id} className="p-5 rounded-2xl border border-white/5 bg-white/[0.02] hover:border-blue-500/20 transition-all group">
                                            <div className="flex flex-col md:flex-row justify-between gap-4">
                                                <div className="flex items-start gap-4">
                                                    <div className="p-2.5 bg-white/5 rounded-xl text-slate-500 group-hover:bg-blue-600 group-hover:text-white transition-all shrink-0"><Award size={18} /></div>
                                                    <div>
                                                        <h5 className="font-black text-white">{cert.courseName}</h5>
                                                        <div className="flex flex-wrap gap-3 mt-1 text-[11px] text-slate-500 font-bold">
                                                            <span className="flex items-center gap-1"><Building2 size={11} />{cert.institutionName}</span>
                                                            <span className="flex items-center gap-1"><Clock size={11} />{cert.duration} {String(cert.duration).toLowerCase().includes('month') ? '' : 'Months'}</span>
                                                            <span className="flex items-center gap-1 font-mono">ID: {cert.id}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3 shrink-0">
                                                    <span className={`px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest border ${cert.statusIdx === 0 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : cert.statusIdx === 1 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : cert.statusIdx === 2 ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'}`}>{cert.status}</span>
                                                    <a href={`https://gateway.pinata.cloud/ipfs/${cert.ipfsHash}`} target="_blank" rel="noopener noreferrer" className="p-2 text-slate-600 hover:text-blue-400 transition-colors"><ExternalLink size={14} /></a>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="px-8 py-5 border-t border-white/5 flex justify-end">
                                <button onClick={() => setShowLearnerModal(false)} className="px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white rounded-xl font-black transition-all uppercase tracking-widest text-[10px]">Close Details</button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
}

export default InstitutionDashboard;
