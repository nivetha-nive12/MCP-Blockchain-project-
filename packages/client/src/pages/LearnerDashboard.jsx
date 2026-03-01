import React, { useState, useEffect } from 'react';
import { Upload, FileCheck, Award, Clock, UserPlus, AlertCircle, CheckSquare, ClipboardList, Building2, TrendingUp, CheckCircle, Copy, ArrowLeft, LogOut, ChevronDown, Send, UserCheck, Shield, MapPin, Trash2, X, ExternalLink, XCircle, RefreshCw, Database } from 'lucide-react';
import { ethers } from 'ethers';
import { uploadFileToPinata } from '../utils/pinata';

const LearnerDashboard = ({ contract, wallet, account }) => {
    const [certs, setCerts] = useState([]);
    const [credits, setCredits] = useState(0);
    const [isRegistered, setIsRegistered] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(false); // New state to control dashboard visibility
    const [loading, setLoading] = useState(false);
    const [diplomaStatus, setDiplomaStatus] = useState(null);
    const [activeTab, setActiveTab] = useState('upload-certificate');
    const [showSubmitModal, setShowSubmitModal] = useState(false);
    const [selectedCertForSubmission, setSelectedCertForSubmission] = useState(null);

    const [stats, setStats] = useState({
        verifiedCredits: 0,
        totalPossibleCredits: 0,
        pendingCerts: 0,
        totalCerts: 0,
        verifiedCerts: 0
    });
    const [offlineMode, setOfflineMode] = useState(false);
    const [lastSyncTime, setLastSyncTime] = useState(localStorage.getItem('last_sync_learner') || 'Never');
    const [registeredInstitutions, setRegisteredInstitutions] = useState([
        { name: "Anna University", address: "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502" },
        { name: "Udemy", address: "0xBA9494c1C095C0546FD6866C86Eeab9378EcE6b1" }
    ]);

    const engineeringBranches = [
        'All Branches', 'Computer Science', 'Mechanical', 'Civil', 'Electrical',
        'Electronics', 'Chemical', 'Aerospace', 'Biomedical'
    ];

    const engineeringSubDomains = {
        'All Branches': [],
        'Computer Science': ['Artificial Intelligence', 'Machine Learning', 'Data Science', 'Cybersecurity', 'Software Engineering', 'Networking', 'Cloud Computing', 'Web Development', 'Mobile Development', 'Game Development', 'Blockchain', 'Quantum Computing'],
        'Mechanical': ['Robotics', 'Automotive Engineering', 'Aerospace Engineering', 'Thermal Engineering', 'Manufacturing Engineering', 'Mechatronics', 'Fluid Mechanics', 'Solid Mechanics', 'Thermodynamics', 'Materials Science'],
        'Civil': ['Structural Engineering', 'Geotechnical Engineering', 'Transportation Engineering', 'Environmental Engineering', 'Water Resources Engineering', 'Construction Management', 'Urban Planning', 'Surveying', 'Earthquake Engineering'],
        'Electrical': ['Power Systems', 'Electronics', 'Control Systems', 'Telecommunications', 'Signal Processing', 'Electromagnetics', 'Renewable Energy', 'Embedded Systems', 'VLSI Design', 'Photonics'],
        'Electronics': ['Digital Electronics', 'Analog Electronics', 'Microcontrollers', 'VLSI Design', 'Embedded Systems', 'Communication Systems', 'Signal Processing', 'Optoelectronics', 'Power Electronics', 'Biomedical Electronics'],
        'Chemical': ['Process Engineering', 'Petroleum Engineering', 'Biochemical Engineering', 'Materials Science', 'Environmental Engineering', 'Polymer Engineering', 'Nanotechnology', 'Catalysis', 'Separation Processes', 'Reaction Engineering'],
        'Aerospace': ['Aeronautical Engineering', 'Astronautical Engineering', 'Aerodynamics', 'Propulsion', 'Flight Mechanics', 'Aircraft Design', 'Spacecraft Design', 'Avionics', 'Structures', 'Materials'],
        'Biomedical': ['Medical Imaging', 'Biomaterials', 'Biomechanics', 'Rehabilitation Engineering', 'Clinical Engineering', 'Bioinstrumentation', 'Tissue Engineering', 'Neural Engineering', 'Pharmaceutical Engineering', 'Genomic Engineering']
    };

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

    const domains = ['Engineering', 'Commerce', 'BBA', 'Science', 'Arts', 'Management'];

    const [isInstitution, setIsInstitution] = useState(false);
    const [devBypassActive, setDevBypassActive] = useState(localStorage.getItem('abc_dev_bypass') === 'true');
    const [checkingAuth, setCheckingAuth] = useState(true);

    // Normalized account key for consistent localStorage usage
    const lowerAccount = account ? account.toLowerCase() : '';

    // Helper to generate a deterministic 12-digit ABC ID from a wallet address
    const generateAbcId = (addr) => {
        if (!addr) return "0000 0000 0000";
        // Simple but deterministic numeric hash from address
        let hash = 0;
        for (let i = 0; i < addr.length; i++) {
            hash = ((hash << 5) - hash) + addr.charCodeAt(i);
            hash |= 0;
        }
        const absHash = Math.abs(hash).toString();
        const base = addr.replace('0x', '').slice(0, 10);
        const numericBase = parseInt(base, 16).toString();
        const combined = (numericBase + absHash).slice(0, 12).padStart(12, '0');
        // Format as 4-4-4 for readability
        return combined.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');
    };

    // Reset dashboard visibility when account changes to prevent "zombie sessions"
    // from carrying over authentication states between different wallet accounts.
    useEffect(() => {
        setIsAuthenticated(false);
        setIsInstitution(false);
        setOfflineMode(false);
    }, [account]);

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
    }, [contract, wallet, account]);

    // Listen for storage changes so learner UI updates immediately when coordinator assigns credits
    useEffect(() => {
        const handler = (e) => {
            try {
                if (!e.key) return;
                const key = e.key;
                const learnerKey = `learner_certs_${lowerAccount}`;

                // If our learner cache changed, reload from localStorage (fast) and merge drafts
                if (key === learnerKey) {
                    const cached = JSON.parse(localStorage.getItem(learnerKey) || '[]');
                    const drafts = JSON.parse(localStorage.getItem(`learner_drafts_${lowerAccount}`) || '[]');
                    const chainIpfs = new Set(cached.map(c => c.ipfs));
                    const uniqueDrafts = drafts.filter(d => !chainIpfs.has(d.ipfs));
                    setCerts([...uniqueDrafts, ...cached]);
                    return;
                }

                // If the global registry changed, we may need to refresh our view
                if (key === 'global_certificates_registry') {
                    // If connected, prefer a fresh load from chain; otherwise merge from persistence
                    if (contract && wallet) {
                        // Best-effort: refresh data from chain
                        loadData().catch(() => { });
                    } else {
                        // Offline: merge from global registry into local view
                        const globalReg = JSON.parse(localStorage.getItem('global_certificates_registry') || '[]');
                        const myEntries = globalReg.filter(c => (c.learnerWallet || c.learnerAddress || '').toLowerCase() === lowerAccount);
                        if (myEntries.length > 0) {
                            const cached = JSON.parse(localStorage.getItem(learnerKey) || '[]');
                            const chainIpfs = new Set(cached.map(c => c.ipfs));
                            const recovered = myEntries.filter(m => !chainIpfs.has(m.ipfsHash || m.ipfs)).map(m => ({
                                id: m.id,
                                course: m.courseName,
                                institution: m.institutionName,
                                duration: m.courseDuration + ' weeks',
                                date: new Date(m.timestamp || Date.now()).toLocaleDateString(),
                                statusIdx: m.statusIdx || 1,
                                status: m.status || 'Pending',
                                statusColor: m.statusIdx === 3 ? 'text-green-600 bg-green-50' : 'text-indigo-600 bg-indigo-50',
                                credits: m.creditsAssigned || 0,
                                ipfs: m.ipfsHash || m.ipfs,
                                rejectionReason: m.rejectionReason || ''
                            }));
                            setCerts(prev => {
                                // Merge recovered entries with existing
                                const merged = [...prev.filter(p => !recovered.some(r => r.ipfs === p.ipfs)), ...recovered];
                                return merged;
                            });
                        }
                    }
                }
            } catch (err) {
                console.warn('Storage event handler failed', err);
            }
        };

        window.addEventListener('storage', handler);
        return () => window.removeEventListener('storage', handler);
    }, [lowerAccount, contract, wallet]);

    const checkRegistration = async () => {
        try {
            if (!contract || !account) return;

            // 1. Check if they are an institution, staff, or NRA first (with bypass for resets)
            let nraAddr = "";
            let inst = { status: 0, name: "" };
            let coord = { isActive: false };

            try {
                nraAddr = await contract.nraAdmin();
                inst = await contract.institutions(account);
                coord = await contract.coordinators(account);
            } catch (instErr) {
                console.warn("[SYNC_LAG]: Blockchain identity registry is empty (likely after reset). Proceeding with local verification.");
            }

            const addr = lowerAccount;
            const isNRA = nraAddr && addr === nraAddr.toLowerCase();
            const isRestricted =
                isNRA ||
                Number(inst.status) !== 0 || (inst.name && inst.name !== "") ||
                coord.isActive ||
                addr === "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502" ||
                addr === "0xba9494c1c095c0546fd6866c86eeab9378ece6b1" ||
                addr === "0x70997970c51812dc3a010c7d01b50e0d17dc79c8" ||
                addr === "0xdd2fd4581271e230360230f9337d5c0430bf44c0" ||
                addr === "0x8ca24e2ad06e098292e1446553e4f2882d18289c" ||
                addr === "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";

            const learner = await contract.learners(account);

            // Better persistence: check blockchain OR local storage OR default dev account
            const draftKey = `learner_drafts_${addr}`;
            const hasLocalData = localStorage.getItem(`learner_certs_${addr}`) ||
                (localStorage.getItem(draftKey) && JSON.parse(localStorage.getItem(draftKey)).length > 0);
            const isDefaultAccount = addr === "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266" ||
                addr === "0x0dfa1ad417db48ef5c3846459e93f1898238215d";

            console.log("Learner Registry Status:", {
                onChain: learner.isRegistered,
                local: !!hasLocalData,
                isDefault: isDefaultAccount
            });

            // Update registration state for UI, but DO NOT auto-authenticate.
            // Requirement: Users must always see the 2-choice screen initially.
            setIsRegistered(learner.isRegistered || hasLocalData || isDefaultAccount);

            if (learner.diplomaIssued) {
                setDiplomaStatus({
                    date: new Date(Number(learner.diplomaDate) * 1000).toLocaleDateString()
                });
            }
        } catch (err) {
            console.error("[LEARNER_REG_CHECK_ERR]:", err);
            // Fallback to local data even on contract error for UI state
            const addr = lowerAccount;
            const draftKey = `learner_drafts_${addr}`;
            const hasLocalData = localStorage.getItem(`learner_certs_${addr}`) ||
                (localStorage.getItem(draftKey) && JSON.parse(localStorage.getItem(draftKey)).length > 0);
            if (hasLocalData) {
                setIsRegistered(true);
            } else {
                setIsRegistered(false);
            }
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
        const draftKey = lowerAccount ? `learner_drafts_${lowerAccount}` : 'learnerDrafts';
        const savedLocal = JSON.parse(localStorage.getItem(draftKey) || '[]');
        setCerts([...savedLocal, ...demoCerts]);
        setCredits(9);

        // Also set a default institution list for demo mode
        setRegisteredInstitutions([
            { name: "Anna University", address: "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502" },
            { name: "Udemy", address: "0xBA9494c1C095C0546FD6866C86Eeab9378EcE6b1" }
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
        const draftKey = `learner_drafts_${lowerAccount}`;
        const cached = localStorage.getItem(`learner_certs_${lowerAccount}`);
        const localDrafts = JSON.parse(localStorage.getItem(draftKey) || '[]');

        // Show everything we have locally first
        if (cached) {
            try {
                const parsed = JSON.parse(cached);
                // Show all drafts regardless of IPFS hash duplicates, as same file may be submitted for different courses.
                setCerts([...localDrafts, ...parsed]);
            } catch (e) {
                console.warn("Cache parse failed", e);
                setCerts(localDrafts);
            }
        } else {
            setCerts(localDrafts);
        }

        try {
            setLoading(true);

            let activeInsts = [];
            // 1. Fetch Registered Institutions
            console.log("Fetching registered institutions...");
            const cachedInstsStr = localStorage.getItem('registeredInstitutions');
            const NEW_UDEMY = "0xBA9494c1C095C0546FD6866C86Eeab9378EcE6b1";
            const OLD_UDEMY = "0xdD2FD4581271e230360230F9337D5c0430Bf44C0";

            try {
                const [addrs, insts] = await contract.getAllInstitutions();
                const formattedInsts = insts
                    .map((inst, i) => ({
                        address: addrs[i],
                        name: inst.name,
                        isDegreeAwarding: inst.isDegreeAwarding,
                        status: Number(inst.status)
                    }))
                    .filter(inst => inst.status === 2); // Status 2 = Approved

                // DEFAULT Institutions for local testing/fallback

                const defaultInsts = [
                    { name: "Anna University", address: "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502", isDegreeAwarding: true },
                    { name: "Udemy", address: NEW_UDEMY, isDegreeAwarding: false }
                ];

                // Capture ALL metadata on chain to prevent Pending/Rejected items from being recovered from cache
                const allOnChainAddrs = new Set(addrs.map(a => a.toLowerCase()));
                const allOnChainNames = new Set(insts.map(inst => inst.name.toLowerCase()));

                // Start with blockchain data, but FILTER OUT any 'Udemy' that has the OLD address
                let mergedInsts = [...formattedInsts].filter(i =>
                    !(i.name === "Udemy" && i.address.toLowerCase() === OLD_UDEMY.toLowerCase())
                );

                // Add from cache IF not on current chain at all (persistence for resets)
                if (cachedInstsStr) {
                    try {
                        const cachedInsts = JSON.parse(cachedInstsStr);
                        const uniqueCached = cachedInsts.filter(i =>
                            !allOnChainAddrs.has(i.address.toLowerCase()) &&
                            !(i.name === "Udemy" && i.address.toLowerCase() === OLD_UDEMY.toLowerCase())
                        );
                        mergedInsts = [...mergedInsts, ...uniqueCached];
                    } catch (e) { }
                }

                // Add defaults if still not present
                const currentNames = new Set(mergedInsts.map(i => i.name));
                const currentAddrsAfterCache = new Set(mergedInsts.map(i => i.address.toLowerCase()));

                defaultInsts.forEach(def => {
                    const addr = def.address.toLowerCase();
                    if (!allOnChainAddrs.has(addr) && !currentNames.has(def.name) && !currentAddrsAfterCache.has(addr)) {
                        mergedInsts.push(def);
                    }
                });

                // Final safety: If we have multiple 'Udemy', keep only the one with the NEW address
                if (mergedInsts.filter(i => i.name === "Udemy").length > 1) {
                    mergedInsts = mergedInsts.filter(i =>
                        !(i.name === "Udemy" && i.address.toLowerCase() === OLD_UDEMY.toLowerCase())
                    );
                }

                // NUCLEAR OPTION FINAL FILTER:
                // 1. If an institution name is "Coursera", hide it unless it is explicitly Approved on-chain.
                // 2. For all others, hide if on chain but not approved.
                // 3. Only defaults are allowed bypass.
                const approvedNames = new Set(formattedInsts.map(f => f.name.toLowerCase().trim()));
                const approvedAddrs = new Set(formattedInsts.map(f => f.address.toLowerCase()));

                mergedInsts = mergedInsts.filter(inst => {
                    const name = (inst.name || "").toLowerCase().trim();
                    const addr = (inst.address || "").toLowerCase();

                    // IF IT IS COURSERA: MUST be on-chain and Approved (status 2).
                    if (name === "coursera") {
                        return approvedNames.has("coursera") || approvedAddrs.has(addr);
                    }

                    // IF it is on chain in ANY state (Pending/Rejected): MUST be Approved to show.
                    const isOnChain = allOnChainAddrs.has(addr) || allOnChainNames.has(name);
                    if (isOnChain) {
                        return approvedAddrs.has(addr) || approvedNames.has(name);
                    }

                    // IF NOT on chain: Only allow the two trusted defaults.
                    return name === "anna university" || name === "udemy";
                });

                activeInsts = mergedInsts;
                setRegisteredInstitutions(mergedInsts);
                localStorage.setItem('registeredInstitutions', JSON.stringify(mergedInsts));
            } catch (instErr) {
                console.warn("Failed to fetch institutions, using local cache");
                if (cachedInstsStr) {
                    try {
                        const cached = JSON.parse(cachedInstsStr);
                        // Even in offline mode, strictly filter out Coursera as a fallback safety
                        const filtered = cached.filter(i =>
                            !(i.name === "Udemy" && i.address.toLowerCase() === OLD_UDEMY.toLowerCase()) &&
                            i.name !== "Coursera"
                        );
                        activeInsts = filtered;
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
                    activeInsts = defaultInsts;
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

            const cachedChainCertsStr = localStorage.getItem(`learner_certs_${lowerAccount}`);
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

            // Show all local drafts instead of filtering out shared IPFS hashes (support identical test files)
            let mergedCerts = [...localDrafts, ...mergedChainCerts];

            // --- PROPOSED CREDITS LOOKUP ---
            try {
                // Determine which institutions we need to check
                const instAddrs = [];
                const instNames = new Set(mergedCerts.map(c => (c.institution || c.institutionName || "").toString()));

                instNames.forEach(name => {
                    if (!name) return;
                    // Try to find in our active list
                    let found = activeInsts.find(i => (i.name || "").toLowerCase().trim() === name.toLowerCase().trim());

                    // Fallback for Anna University if list is empty or match failed
                    if (!found && name.toLowerCase().includes("anna university")) {
                        found = { address: "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502" };
                    }

                    if (found && found.address) {
                        instAddrs.push({ name: name, address: found.address });
                    }
                });

                const allInstitutionCourses = {}; // "instName" -> courses[]
                const globalCatalog = JSON.parse(localStorage.getItem('global_course_catalog') || '{}');

                for (const inst of instAddrs) {
                    try {
                        const chainCourses = await contract.getInstitutionCourses(inst.address);
                        // Merge blockchain data with Global Registry data
                        const registryCourses = globalCatalog[inst.name.toLowerCase().trim()] || [];
                        const chainNames = new Set(chainCourses.map(oc => oc.name.toLowerCase().trim()));
                        const recovered = registryCourses.filter(rc => !chainNames.has((rc.fullName || rc.name).toLowerCase().trim()));

                        // Map chainCourses to match our registry structure
                        const normalizedChain = chainCourses.map(cc => ({
                            name: cc.name,
                            fullName: cc.name,
                            credits: Number(cc.credits)
                        }));

                        allInstitutionCourses[inst.name.toLowerCase().trim()] = [...normalizedChain, ...recovered];
                    } catch (e) {
                        console.warn(`Course fetch failed for ${inst.name}, using Registry`, e);
                        allInstitutionCourses[inst.name.toLowerCase().trim()] = globalCatalog[inst.name.toLowerCase().trim()] || [];
                    }
                }

                mergedCerts = mergedCerts.map(c => {
                    const instName = (c.institution || c.institutionName || "").toString().toLowerCase().trim();
                    const instCourses = allInstitutionCourses[instName] || [];
                    const matchedCourse = instCourses.find(oc => {
                        const ocName = (oc.fullName || oc.name || "").toLowerCase().trim();
                        const cName = (c.course || c.courseName || "").toString().toLowerCase().trim();
                        return ocName.includes(cName) || cName.includes(ocName);
                    });

                    let finalProposed = matchedCourse ? Number(matchedCourse.credits) : 0;

                    // ACCURACY FALLBACK from Institution catalog for Session Stability (Anna University specific)
                    if (finalProposed === 0 && instName.includes("anna university")) {
                        const cn = (c.course || c.courseName || "").toString().toLowerCase();
                        if (cn.includes("data science")) finalProposed = 3;
                        else if (cn.includes("artificial intelligence") || cn.includes("artifical")) finalProposed = 3;
                        else if (cn.includes("operating systems")) finalProposed = 2;
                        else if (cn.includes("toc")) finalProposed = 3;
                        else if (cn.includes("water supply")) finalProposed = 2;
                        else if (cn.includes("surveying")) finalProposed = 3;
                    }

                    let finalPropNum = Number(finalProposed);
                    let cachedPropNum = Number(c.proposedCredits);
                    let fallbackCredits = Number(c.credits);

                    return {
                        ...c,
                        proposedCredits: finalPropNum > 0 ? finalPropNum : (cachedPropNum > 0 ? cachedPropNum : (fallbackCredits > 0 ? fallbackCredits : 0))
                    };
                });
            } catch (e) { console.warn("Proposed credits mapping failed", e); }
            // -------------------------------

            setCerts(mergedCerts);
            localStorage.setItem(`learner_certs_${lowerAccount}`, JSON.stringify(mergedChainCerts));
            localStorage.setItem(`learner_drafts_${lowerAccount}`, JSON.stringify(uniqueDrafts));
            setOfflineMode(false);
            setLastSyncTime(new Date().toLocaleTimeString());
            localStorage.setItem('last_sync_learner', new Date().toLocaleTimeString());

            // 4. Update Stats
            const pendingCount = mergedCerts.filter(c => c.statusIdx === 1).length;
            const verifiedCount = mergedCerts.filter(c => c.statusIdx === 4).length;
            const totalSum = mergedCerts.reduce((acc, curr) => acc + (Number(curr.credits) || 0), 0);

            setStats({
                verifiedCredits: Number(learner.totalCredits),
                totalPossibleCredits: totalSum,
                pendingCerts: pendingCount,
                totalCerts: mergedCerts.length,
                verifiedCerts: verifiedCount
            });

        } catch (err) {
            console.error("Load failed, checking cache:", err);
            setOfflineMode(true);
            const cached = localStorage.getItem(`learner_certs_${lowerAccount}`);
            if (cached) {
                const parsed = JSON.parse(cached);
                setCerts(parsed);
                // Also merge draft local storage
                const drafts = JSON.parse(localStorage.getItem(`learner_drafts_${lowerAccount}`) || '[]');
                const combined = [...parsed, ...drafts];
                setCerts(combined);
            }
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
                    chainCourses = chainCourses.map(c => {
                        // Parse: "Domain | Sub | Name" or "Domain | Name"
                        const parts = c.name.split(' | ');
                        let domain = 'General', subDomain = '', name = c.name;

                        if (parts.length === 3) {
                            domain = parts[0];
                            subDomain = parts[1];
                            name = parts[2];
                        } else if (parts.length === 2) {
                            domain = parts[0];
                            name = parts[1];
                        }

                        return {
                            id: c.id.toString(),
                            domain,
                            subDomain,
                            name,
                            fullName: c.name,
                            credits: c.credits.toString()
                        };
                    });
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
                    const chainFullNames = new Set(merged.map(c => c.fullName.toLowerCase()));
                    const uniqueCached = cached.filter(c => !chainFullNames.has(c.fullName.toLowerCase()));
                    merged = [...merged, ...uniqueCached];
                } catch (e) { }
            }

            // 3. Try global course registry
            try {
                const globalCatalog = JSON.parse(localStorage.getItem('global_course_catalog') || '{}');
                const globalCourses = globalCatalog[inst.name.toLowerCase().trim()] || [];
                const mergedNames = new Set(merged.map(c => c.fullName.toLowerCase()));
                const uniqueGlobal = globalCourses.filter(c => !mergedNames.has((c.fullName || c.name).toLowerCase()));
                merged = [...merged, ...uniqueGlobal];
            } catch (e) { }

            setAvailableCourses(merged.filter(c => c.name && c.name.toLowerCase() !== 'ddddd'));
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
                setIsAuthenticated(true);
            }, 1000);
            return;
        }

        try {
            setLoading(true);

            // 1. BLOCK if they are an institution, staff, or NRA (including test bypasses)
            const addr = lowerAccount;
            const nraAddr = await contract.nraAdmin();
            const isNRA = addr === nraAddr.toLowerCase();
            const inst = await contract.institutions(account);
            const coord = await contract.coordinators(account);

            const isRestricted =
                isNRA ||
                Number(inst.status) !== 0 || (inst.name && inst.name !== "") ||
                coord.isActive ||
                addr === "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502" ||
                addr === "0xba9494c1c095c0546fd6866c86eeab9378ece6b1" ||
                addr === "0x70997970c51812dc3a010c7d01b50e0d17dc79c8" ||
                addr === "0xdd2fd4581271e230360230f9337d5c0430bf44c0" ||
                addr === "0x8ca24e2ad06e098292e1446553e4f2882d18289c" ||
                addr === "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";

            if (isRestricted && !devBypassActive) {
                setIsInstitution(true);
                alert("This wallet is registered as an Administrative or Institutional Staff account (NRA/Institution/Staff). Staff accounts cannot access Learner profiles.");
                return;
            }

            // 2. PRE-CHECK: Don't allow registration if already registered
            const learner = await contract.learners(account);
            const draftKey = `learner_drafts_${lowerAccount}`;
            const hasLocalData = localStorage.getItem(`learner_certs_${lowerAccount}`) ||
                (localStorage.getItem(draftKey) && JSON.parse(localStorage.getItem(draftKey)).length > 0);

            if (learner.isRegistered || hasLocalData) {
                alert("Security Note: You are ALREADY registered in our blockchain registry. Accessing your profile now...");
                setIsRegistered(true);
                setIsAuthenticated(true);
                await loadData();
                return;
            }

            console.log("Starting registration...");

            // Trigger transaction
            const tx = await contract.registerLearner("Learner");
            await tx.wait();

            alert("Registration Successful!");
            setIsRegistered(true);
            setIsAuthenticated(true); // Open dashboard after successful registration
            loadData();
        } catch (err) {
            console.error("Registration failed:", err);
            if (err.message?.includes("Already registered") || (err.data && err.data.message?.includes("Already registered"))) {
                alert("You are already registered! Redirecting...");
                setIsRegistered(true);
                setIsAuthenticated(true); // Open dashboard
                loadData();
            } else if (err.message?.includes("user rejected")) {
                alert("Transaction cancelled by user.");
            } else {
                alert("Registration failed: " + (err.reason || err.message || "Unknown error"));
            }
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

            // 1. Check if they are an institution, staff, or NRA first (with bypass for resets)
            const addr = lowerAccount;
            let nraAddr = "";
            let inst = { status: 0, name: "" };
            let coord = { isActive: false };

            try {
                nraAddr = await contract.nraAdmin();
                inst = await contract.institutions(account);
                coord = await contract.coordinators(account);
            } catch (pErr) {
                console.warn("[AUTH_SYNC_PENDING]: Record exists in local memory but blockchain is empty. Bypassing blockade.");
            }

            const isNRA = nraAddr && addr === nraAddr.toLowerCase();

            const isRestricted =
                isNRA ||
                Number(inst.status) !== 0 || (inst.name && inst.name !== "") ||
                coord.isActive ||
                addr === "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502" ||
                addr === "0xba9494c1c095c0546fd6866c86eeab9378ece6b1" ||
                addr === "0x70997970c51812dc3a010c7d01b50e0d17dc79c8" ||
                addr === "0xdd2fd4581271e230360230f9337d5c0430bf44c0" ||
                addr === "0x8ca24e2ad06e098292e1446553e4f2882d18289c" ||
                addr === "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";

            if (isRestricted && !devBypassActive) {
                console.warn("[LOGIN_RESTRICTION_TRIGGERED]:", { isNRA, instStatus: Number(inst.status), instName: inst.name, coordActive: coord.isActive });

                const isDefaultAccount = addr === "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266";
                if (isDefaultAccount) {
                    console.log("✅ Bypassing login restriction for Default Hardhat Account #0 (Dev Mode)");
                } else {
                    setIsInstitution(true);
                    alert("This wallet is registered as an Administrative or Institutional Staff account (NRA/Institution/Staff). Staff accounts cannot access Learner profiles.");
                    return;
                }
            }

            // 2. Check if registered as learner
            const learner = await contract.learners(account);

            // Check for Hardhat Account #0 or User's Main Account bypass (often used for testing)
            const isDefaultAccount = addr === "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266" ||
                addr === "0x0dfa1ad417db48ef5c3846459e93f1898238215d";

            // Check for local storage cache as sign of previous registration (for persistence across resets)
            const draftKey = `learner_drafts_${lowerAccount}`;
            const hasLocalData = localStorage.getItem(`learner_certs_${lowerAccount}`) ||
                (localStorage.getItem(draftKey) && JSON.parse(localStorage.getItem(draftKey)).length > 0);

            if (learner.isRegistered || hasLocalData || isDefaultAccount) {
                setIsRegistered(true);
                setIsAuthenticated(true);
                await loadData();
            } else {
                // RESTRICT entry if not registered
                alert("This wallet address is not registered in our Learner Registry. Please use the 'New Registered' option to create your profile.");
                setIsRegistered(false);
                setIsAuthenticated(false);
            }
        } catch (err) {
            console.error("[LEARNER_VERIFY_ERR]:", err);
            alert("Learner Identification Error [" + account.substring(0, 6) + "]: " + (err.reason || err.message || "Unknown error"));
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
            let courseCredits = selectedCourse ? parseInt(selectedCourse.credits) : 0;

            // Accuracy Fallback for Anna University if catalog selection failed/reset
            if (courseCredits === 0 && formData.institution.toLowerCase().includes("anna university")) {
                const cn = formData.courseName.toLowerCase();
                if (cn.includes("data science")) courseCredits = 3;
                else if (cn.includes("artificial intelligence") || cn.includes("artifical")) courseCredits = 3;
                else if (cn.includes("operating systems")) courseCredits = 2;
                else if (cn.includes("toc")) courseCredits = 3;
                else if (cn.includes("water supply")) courseCredits = 2;
                else if (cn.includes("surveying")) courseCredits = 3;
            }

            // Create Local Draft Object
            const newDraft = {
                id: Date.now(), // Temporary ID
                course: formData.courseName,
                courseId: formData.courseId,
                institution: formData.institution,
                institutionAddress: formData.institutionAddress,
                domain: formData.domain,
                subDomain: formData.subDomain,
                duration: formData.duration,
                date: new Date().toLocaleDateString(),
                statusIdx: 0,
                status: "Draft",
                statusColor: "text-amber-600 bg-amber-50",
                // Drafts should NOT show earned credits. Store proposedCredits separately
                credits: 0,
                proposedCredits: courseCredits,
                ipfs: ipfsHash,
                rejectionReason: ""
            };

            // Add to state and PERSIST
            setCerts(prev => {
                // 1. Update localStorage
                const draftKey = `learner_drafts_${lowerAccount}`;
                const currentLocal = JSON.parse(localStorage.getItem(draftKey) || '[]');

                // Allow uploading the same file multiple times by removing strict IPFS deduplication
                const updatedLocal = [...currentLocal, newDraft];
                localStorage.setItem(draftKey, JSON.stringify(updatedLocal));

                // 2. Update UI state (append newDraft)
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
        if (!selectedCertForSubmission) return;

        if (!contract) {
            alert("⚠️ SYSTEM ERROR: Blockchain connection lost. Please reconnect your wallet or refresh the page to submit.");
            return;
        }

        try {
            setLoading(true);
            const durationInt = parseInt(selectedCertForSubmission.duration.replace(/\D/g, '')) || 0;

            // Call Smart Contract: uploadCertificate
            try {
                console.log("Calling uploadCertificate...");
                const tx = await contract.uploadCertificate(
                    selectedCertForSubmission.ipfs, // certificateId
                    selectedCertForSubmission.course, // courseName
                    selectedCertForSubmission.institution, // institutionName
                    durationInt, // duration
                    selectedCertForSubmission.ipfs, // ipfsHash
                    selectedCertForSubmission.domain || "General",
                    selectedCertForSubmission.subDomain || "General"
                );
                await tx.wait();
            } catch (chainErr) {
                console.error("Blockchain transaction failed:", chainErr);

                // Handle revert case (likely Not Registered)
                if (chainErr.message.includes("revert") || chainErr.message.includes("missing revert data")) {
                    const confirmSync = window.confirm(
                        "Blockchain Alert: Your profile is recognized by the UI but not officially registered on this blockchain state (likely after a reset).\n\n" +
                        "Would you like to auto-register your Learner profile on the blockchain right now to fix this and proceed with submission?"
                    );

                    if (confirmSync) {
                        try {
                            setLoading(true);
                            console.log("Auto-registering learner...");
                            const cachedProfile = JSON.parse(localStorage.getItem(`learner_profile_${account.toLowerCase()}`) || '{}');
                            const regName = cachedProfile.name || "Learner User";
                            const regTx = await contract.registerLearner(regName);
                            await regTx.wait();
                            alert("Profile successfully synced with Blockchain! Please try submitting your certificate again.");
                        } catch (regErr) {
                            alert("Registration Sync failed: " + regErr.message);
                        }
                    }
                    return;
                }
                throw chainErr;
            }

            // Update Global Registry for cross-role visibility
            try {
                const globalReg = JSON.parse(localStorage.getItem('global_certificates_registry') || '[]');
                const newEntry = {
                    id: selectedCertForSubmission.id,
                    learnerWallet: account.toLowerCase(),
                    courseName: selectedCertForSubmission.course,
                    institutionName: selectedCertForSubmission.institution,
                    courseDuration: durationInt,
                    ipfsHash: selectedCertForSubmission.ipfs,
                    statusIdx: 0, // Pending
                    status: "Pending",
                    creditsAssigned: 0,
                    domain: selectedCertForSubmission.domain || "General",
                    branch: selectedCertForSubmission.subDomain || "General",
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

            alert("Submitted to Blockchain successfully! It is now visible to the Institution Coordinator and Course Handler for verification.");

            // OPTIMISTIC UPDATE: Move to Pending immediately
            setCerts(prev => {
                const updated = prev.map(c =>
                    c.id === selectedCertForSubmission.id
                        ? { ...c, status: "Pending", statusIdx: 1, statusColor: "text-indigo-600 bg-indigo-50" }
                        : c
                );

                // Remove the submitted item from learner drafts only
                try {
                    const draftKey = `learner_drafts_${lowerAccount}`;
                    const currentDrafts = JSON.parse(localStorage.getItem(draftKey) || '[]');
                    const remainingDrafts = currentDrafts.filter(d => d.id !== selectedCertForSubmission.id);
                    localStorage.setItem(draftKey, JSON.stringify(remainingDrafts));

                    // Also add a pending entry to the local chain cache so UI persists across reloads
                    const chainKey = `learner_certs_${lowerAccount}`;
                    const cachedChain = JSON.parse(localStorage.getItem(chainKey) || '[]');
                    const pendingEntry = {
                        id: selectedCertForSubmission.id,
                        course: selectedCertForSubmission.course,
                        institution: selectedCertForSubmission.institution,
                        duration: selectedCertForSubmission.duration,
                        date: selectedCertForSubmission.date || new Date().toLocaleDateString(),
                        statusIdx: 1,
                        status: "Pending",
                        statusColor: "text-indigo-600 bg-indigo-50",
                        // At submission time, earned credits should be zero. Keep proposedCredits for reference.
                        credits: 0,
                        proposedCredits: selectedCertForSubmission.proposedCredits || selectedCertForSubmission.credits || 0,
                        ipfs: selectedCertForSubmission.ipfs,
                        rejectionReason: selectedCertForSubmission.rejectionReason || "",

                    };

                    if (!cachedChain.some(c => (c.ipfs || c.ipfsHash) === pendingEntry.ipfs)) {
                        cachedChain.push(pendingEntry);
                        localStorage.setItem(chainKey, JSON.stringify(cachedChain));
                    }
                } catch (e) {
                    console.warn("Failed to update local caches after submission:", e);
                }

                return updated;
            });

            setShowSubmitModal(false);
            setSelectedCertForSubmission(null);
            setActiveTab('submissions');

        } catch (err) {
            console.error("Submission failed", err);
            alert("Submission failed: " + (err.reason || err.message || "Unknown error"));
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = (id) => {
        if (confirm("Are you sure you want to delete this draft?")) {
            setCerts(prev => {
                const updated = prev.filter(c => c.id !== id);
                // Update localStorage with ALL remaining certs
                const draftKey = `learner_drafts_${lowerAccount}`;
                localStorage.setItem(draftKey, JSON.stringify(updated));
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

    if (!isAuthenticated) {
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
            <div className="min-h-screen bg-[#F8FAFC] font-sans">
                {/* Navbar matching screenshot */}
                <nav className="flex items-center justify-between px-8 py-5 bg-white border-b border-gray-100 sticky top-0 z-50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-xs">ABC</div>
                        <span className="text-xl font-black text-slate-900 tracking-tight">System Registry</span>
                    </div>

                    <div className="hidden lg:flex items-center gap-10">
                        {['PLATFORM', 'WHITEPAPER', 'PORTALS'].map((link) => (
                            <a key={link} href="#" className="text-[11px] font-black text-slate-400 hover:text-indigo-600 transition-colors tracking-[0.1em]">
                                {link}
                            </a>
                        ))}
                    </div>

                    <div className="flex items-center gap-5">
                        <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
                            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                            <span className="text-[10px] font-black text-emerald-600 uppercase tracking-wider">Localhost</span>
                        </div>
                        <div className="text-[11px] font-bold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 family-mono">
                            {account?.substring(0, 6)}...{account?.substring(account.length - 4)}
                        </div>
                        <button
                            onClick={() => window.location.hash = '#/roles'}
                            className="bg-slate-900 text-white text-xs font-black px-5 py-2.5 rounded-xl hover:bg-black transition-all shadow-lg shadow-slate-200"
                        >
                            Terminate Session
                        </button>
                    </div>
                </nav>

                <div className="max-w-6xl mx-auto px-6 py-20">
                    {isInstitution ? (
                        <div className="max-w-xl mx-auto bg-white p-12 rounded-[3rem] border border-red-100 shadow-2xl text-center">
                            <div className="w-24 h-24 bg-red-50 rounded-3xl flex items-center justify-center mx-auto mb-8 text-red-600 border border-red-100">
                                <XCircle size={48} />
                            </div>
                            <h2 className="text-3xl font-black text-slate-900 mb-4">Institution Access Blocked</h2>
                            <p className="text-slate-500 leading-relaxed mb-10 text-lg">
                                Your account is registered as an <span className="text-indigo-600 font-black">Institution Authority</span>.
                                To maintain system integrity, institutions are restricted from having learner profiles.
                            </p>
                            <button
                                onClick={() => window.location.hash = '#/roles'}
                                className="w-full bg-slate-900 hover:bg-black text-white font-black py-5 rounded-2xl transition-all shadow-xl flex items-center justify-center gap-3 mb-4"
                            >
                                <ArrowLeft size={20} />
                                Return to Roles selection
                            </button>

                            {window.location.hostname === 'localhost' && (
                                <button
                                    onClick={() => {
                                        localStorage.setItem('abc_dev_bypass', 'true');
                                        setDevBypassActive(true);
                                        setIsInstitution(false);
                                    }}
                                    className="w-full bg-white text-slate-400 hover:text-indigo-600 font-bold py-3 rounded-xl transition-all text-xs border border-dashed border-slate-200 hover:border-indigo-200"
                                >
                                    Developer Override: View Dashboard anyway (Saved for session)
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <div className="text-center mb-16">
                                <h1 className="text-5xl font-black text-slate-900 mb-4 tracking-tight">Learner Identity Registry</h1>
                                <p className="text-slate-500 text-lg font-medium">Please select your registration status to proceed to the dashboard.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 max-w-5xl mx-auto">
                                {/* New Registered Card */}
                                <div className="bg-white p-12 rounded-[3rem] border border-slate-100 shadow-2xl shadow-slate-200/50 flex flex-col items-start group hover:border-indigo-200 hover:-translate-y-1 transition-all duration-300">
                                    <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 mb-10 group-hover:scale-110 transition-transform duration-500">
                                        <UserPlus size={40} />
                                    </div>
                                    <h2 className="text-3xl font-black text-slate-900 mb-4">New Registered</h2>
                                    <p className="text-slate-500 leading-relaxed mb-12 text-lg">
                                        First time here? Create your immutable academic profile on the ABC blockchain system to start managing certificates.
                                    </p>
                                    <button
                                        onClick={handleRegister}
                                        disabled={loading}
                                        className={`mt-auto w-full font-black py-5 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95 disabled:bg-slate-200 disabled:text-slate-400 ${isRegistered ? 'bg-green-600 hover:bg-green-700 text-white shadow-green-100' : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200'}`}
                                    >
                                        {loading ? "Initializing..." : isRegistered ? "Already Verified" : "Register Now"}
                                        {isRegistered ? <CheckCircle size={20} /> : <ExternalLink size={20} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />}
                                    </button>
                                </div>

                                {/* Already Registered Card */}
                                <div className="bg-white p-12 rounded-[3rem] border border-slate-100 shadow-2xl shadow-slate-200/50 flex flex-col items-start group hover:border-indigo-100 hover:-translate-y-1 transition-all duration-300">
                                    <div className="w-20 h-20 bg-indigo-50/50 rounded-3xl flex items-center justify-center text-indigo-600 mb-10 group-hover:scale-110 transition-transform duration-500">
                                        <UserCheck size={40} />
                                    </div>
                                    <h2 className="text-3xl font-black text-slate-900 mb-4">Already Registered</h2>
                                    <p className="text-slate-500 leading-relaxed mb-12 text-lg">
                                        Already have a profile? We will verify your wallet address and sync your academic records and diploma progress.
                                    </p>
                                    <button
                                        onClick={handleVerifyAndLogin}
                                        disabled={loading}
                                        className="mt-auto w-full bg-slate-900 text-white font-black py-5 rounded-2xl flex items-center justify-center gap-3 hover:bg-black hover:shadow-2xl hover:shadow-slate-300 transition-all active:scale-95 disabled:bg-slate-200 disabled:text-slate-400"
                                    >
                                        {loading ? "Verifying..." : "Verify & Login"}
                                        <Shield size={20} className="group-hover:animate-pulse" />
                                    </button>
                                </div>
                            </div>

                            <p className="text-center mt-16 text-sm text-slate-400 font-medium">
                                Secured by ABC Blockchain Protocol • v2.4.0
                            </p>
                        </div>
                    )}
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

                    <div className="flex items-center gap-6">
                        {isRegistered && account && (
                            <div className="flex flex-col items-end">
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Academic Bank ID</span>
                                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                                </div>
                                <span className="text-sm font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg border border-indigo-100 shadow-sm leading-none flex items-center gap-2 mt-1">
                                    <Database size={12} className="text-indigo-400" />
                                    {generateAbcId(account)}
                                </span>
                            </div>
                        )}
                        <div className="flex items-center gap-3">
                            <span className="text-xs font-mono font-bold text-gray-400 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100 italic">
                                {account ? `${account.slice(0, 8)}...${account.slice(-6)}` : "Not Connected"}
                            </span>
                            <button
                                onClick={() => {
                                    setIsAuthenticated(false);
                                    localStorage.removeItem('walletConnected');
                                    window.location.hash = '#/roles';
                                }}
                                className="p-2.5 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-xl transition-all border border-rose-100 shadow-sm"
                            >
                                <LogOut size={18} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 overflow-y-auto px-10 py-8">
                {/* Offline Warning */}
                {offlineMode && (
                    <div className="mb-8 bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center text-amber-600">
                                <AlertCircle size={24} />
                            </div>
                            <div>
                                <h1 className="text-sm font-bold text-amber-900 uppercase tracking-tight">Persistence Protection Active</h1>
                                <p className="text-xs text-amber-700">The local blockchain reset, but I've restored your certificate records from local memory for your review.</p>
                            </div>
                        </div>
                        <button onClick={loadData} className="px-4 py-1.5 bg-amber-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-amber-700 transition-all">Re-Sync</button>
                    </div>
                )}
                {/* Credit Summary Bar */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-3xl p-6 text-white shadow-xl shadow-indigo-100 flex flex-col justify-between relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-12 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 transition-transform group-hover:scale-110"></div>
                        <div>
                            <p className="text-indigo-100 text-xs font-bold uppercase tracking-wider mb-1">Total Credits</p>
                            <h3 className="text-4xl font-black">{stats.verifiedCredits}</h3>
                        </div>
                        <div className="mt-4 flex items-center gap-2 text-[10px] font-bold bg-white/20 w-fit px-2 py-1 rounded-lg backdrop-blur-sm">
                            <Shield size={10} /> Verified & Secured on Blockchain
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between relative group hover:border-indigo-100 transition-all">
                        <div>
                            <p className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1">Diploma Progress</p>
                            <div className="flex items-end gap-2">
                                <h3 className="text-4xl font-black text-gray-900">{Math.min(100, Math.round((stats.verifiedCredits / 18) * 100))}%</h3>
                                <span className="text-gray-400 text-sm font-bold mb-1">/ 18 Credits Goal</span>
                            </div>
                        </div>
                        <div className="mt-4 w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                            <div
                                className="bg-indigo-600 h-full rounded-full transition-all duration-1000 shadow-[0_0_12px_rgba(79,70,229,0.3)]"
                                style={{ width: `${Math.min(100, (stats.verifiedCredits / 18) * 100)}%` }}
                            ></div>
                        </div>
                    </div>
                </div>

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
                                            {registeredInstitutions
                                                .filter(inst => inst.name && inst.name.toLowerCase() !== 'dddddd')
                                                .map((inst, i) => (
                                                    <option key={i} value={inst.name}>{inst.name}</option>
                                                ))}
                                        </select>
                                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                                    </div>
                                </div>

                                <div>
                                    <label className="text-sm font-bold text-gray-700 mb-2 block">Domain (Filter) </label>
                                    <div className="relative">
                                        <select
                                            className={`w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none ${!formData.institution ? 'opacity-50 cursor-not-allowed' : ''}`}
                                            value={formData.domain || ""}
                                            disabled={!formData.institution}
                                            onChange={(e) => setFormData({ ...formData, domain: e.target.value, subDomain: "", courseName: "", courseId: "" })}
                                        >
                                            <option value="">All Domains</option>
                                            {domains.map(dom => (
                                                <option key={dom} value={dom}>{dom}</option>
                                            ))}
                                        </select>
                                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                                    </div>
                                </div>

                                {formData.domain === 'Engineering' && (
                                    <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                        <label className="text-sm font-bold text-gray-700 mb-2 block">Branch (Engineering)</label>
                                        <div className="relative">
                                            <select
                                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none"
                                                value={formData.subDomain || ""}
                                                onChange={(e) => setFormData({ ...formData, subDomain: e.target.value, courseName: "", courseId: "" })}
                                            >
                                                <option value="">All Branches</option>
                                                {engineeringBranches.map(sub => (
                                                    <option key={sub} value={sub}>{sub}</option>
                                                ))}
                                            </select>
                                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="text-sm font-bold text-gray-700 mb-2 block">Course Name *</label>
                                    <div className="relative">
                                        <select
                                            className={`w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none ${(!formData.institution) ? 'opacity-50 cursor-not-allowed' : ''}`}
                                            value={formData.courseName}
                                            disabled={!formData.institution || loadingCourses}
                                            onChange={(e) => {
                                                const selectedCourse = availableCourses.find(c =>
                                                    c.name === e.target.value &&
                                                    (!formData.domain || c.domain === formData.domain) &&
                                                    (!formData.subDomain || c.subDomain === formData.subDomain)
                                                );
                                                setFormData({
                                                    ...formData,
                                                    courseName: e.target.value,
                                                    courseId: selectedCourse ? selectedCourse.id : "",
                                                    domain: selectedCourse ? selectedCourse.domain : formData.domain,
                                                    subDomain: selectedCourse ? selectedCourse.subDomain : formData.subDomain
                                                });
                                            }}
                                        >
                                            <option value="">
                                                {!formData.institution
                                                    ? "Select institution first"
                                                    : loadingCourses
                                                        ? "Loading courses..."
                                                        : availableCourses.filter(c => (!formData.domain || c.domain === formData.domain) && (!formData.subDomain || c.subDomain === formData.subDomain)).length > 0
                                                            ? "Select a course"
                                                            : "No courses found for this filter"}
                                            </option>
                                            {availableCourses
                                                .filter(c => (!formData.domain || c.domain === formData.domain) && (!formData.subDomain || c.subDomain === formData.subDomain))
                                                .map((course, i) => (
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
                            <div className="mb-6 flex items-center justify-between">
                                <div>
                                    <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                        <Award size={24} className="text-gray-900" />
                                        My Certificates
                                    </h3>
                                    <p className="text-gray-500 text-sm mt-1">View and manage all your uploaded certificates</p>
                                </div>
                                <button
                                    onClick={loadData}
                                    disabled={loading}
                                    className="flex items-center gap-2 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-xl transition-all font-bold text-sm"
                                >
                                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                                    {loading ? "Syncing..." : "Sync with Blockchain"}
                                </button>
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
                                                        <div className="flex items-center gap-2 bg-gray-50 border border-gray-100 px-4 py-2 rounded-2xl min-w-[160px]">
                                                            <Award size={16} className={cert.statusIdx === 4 ? "text-green-500" : "text-indigo-500"} />
                                                            <div className="flex flex-col">
                                                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider leading-none mb-1">
                                                                    {cert.statusIdx === 4 ? "Authenticated" : "Draft Status"}
                                                                </p>
                                                                <div className="flex items-center gap-2">
                                                                    <div className="flex items-center gap-1">
                                                                        <span className="text-xs font-bold text-gray-900">Earned:</span>
                                                                        <span className="text-xs font-black text-green-600">{cert.credits || 0}</span>
                                                                    </div>
                                                                </div>
                                                            </div>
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

                                            {/* Credit Summary */}
                                            <div className="mt-6 pt-6 border-t border-gray-100 flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                                                        <Award size={16} />
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Academic Weight</p>
                                                        <p className="text-sm font-bold text-gray-900">
                                                            Institutional Credits: {cert.proposedCredits || 0} | Earned: {cert.credits || 0}
                                                        </p>
                                                    </div>
                                                </div>
                                                {cert.statusIdx === 4 && (
                                                    <span className="text-[10px] font-black text-green-600 bg-green-50 px-2 py-1 rounded-full uppercase tracking-widest">
                                                        Authenticated
                                                    </span>
                                                )}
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
