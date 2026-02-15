// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ABCSystem {
    // Roles
    address public nraAdmin;
    address public abcAdmin; // The Academic Bank of Credits System Admin

    enum InstStatus { Unregistered, Pending, Approved, Rejected }
    enum CertStatus { Pending, Verified, Rejected, Credited }

    struct Institution {
        string name;
        InstStatus status;
        address wallet;
        bool isDegreeAwarding;
        string registrationNumber;
        string email;
        string rejectionReason;
        uint256 studentCount; // Reported by institution
        uint256 courseCount;  // Tracked by system
    }

    struct Coordinator {
        address wallet;
        address institutionWallet;
        bool isActive;
    }

    struct CourseHandler {
        address wallet;
        address institutionWallet;
        bool isActive;
    }

    struct Learner {
        string name;
        uint256 totalCredits;
        uint256[] certificateIds;
        bool isRegistered;
        bool diplomaIssued;
        uint256 diplomaDate;
    }

    struct Course {
        uint256 id;
        string name;
        uint256 credits; // Default credits
        address institutionWallet;
        bool isActive;
    }

    struct Certificate {
        uint256 id;
        address learnerWallet;

        // Manual input fields
        string certificateId;
        string courseName;
        string institutionName;
        uint256 courseDuration; // In hours
        string ipfsHash;

        // System fields
        uint256 courseId; // 0 if external/manual, or linked to internal Course
        CertStatus status;
        address verifiedBy; // Coordinator
        address creditedBy; // Handler
        uint256 creditsAssigned;
        uint256 timestamp;
        string rejectionReason;
    }

    // State Variables
    mapping(address => Institution) public institutions;
    mapping(address => Coordinator) public coordinators;
    mapping(address => CourseHandler) public handlers;
    mapping(address => Learner) public learners;
    mapping(uint256 => Course) public courses;
    mapping(uint256 => Certificate) public certificates;
    mapping(address => mapping(address => bool)) public enrolledLearners; // institution => learner => bool

    address[] public institutionAddresses;
    address[] public learnerAddressesList;

    uint256 public nextCourseId = 1;
    uint256 public nextCertificateId = 1;

    // Events
    event InstitutionApplied(address indexed wallet, string name);
    event InstitutionRegistered(address indexed wallet, string name, bool approved);
    event LearnerRegistered(address indexed wallet, string name);
    event CourseAdded(uint256 indexed courseId, string name, address indexed institution);
    event CertificateUploaded(uint256 indexed certId, address indexed learner, string courseName);
    event CertificateVerified(uint256 indexed certId, address indexed verifier, bool approved);
    event CreditsAssigned(uint256 indexed certId, address indexed handler, uint256 credits);
    event DiplomaIssued(address indexed learner, uint256 date);
    event StudentEnrolled(address indexed institution, address indexed learner);

    modifier onlyAdmin() {
        require(msg.sender == nraAdmin, "Only NRA Admin can perform this action");
        _;
    }

    modifier onlyInstitution() {
        require(institutions[msg.sender].status == InstStatus.Approved, "Only approved Institution can perform this action");
        _;
    }

    modifier onlyCoordinator() {
        require(coordinators[msg.sender].isActive, "Only active Coordinator can perform this action");
        _;
    }

    modifier onlyHandler() {
        require(handlers[msg.sender].isActive, "Only active Course Handler can perform this action");
        _;
    }

    modifier onlyDegreeAwarding() {
        require(institutions[msg.sender].status == InstStatus.Approved && institutions[msg.sender].isDegreeAwarding, "Only Degree Awarding Inst can perform this");
        _;
    }

    constructor() {
        nraAdmin = msg.sender;
        abcAdmin = msg.sender; // For simplicity, deployer is also ABC
    }

    // --- Admin Functions ---
    
    function transferNraAdmin(address _newAdmin) external onlyAdmin {
        require(_newAdmin != address(0), "New admin cannot be zero address");
        nraAdmin = _newAdmin;
    }

    function transferAbcAdmin(address _newAdmin) external {
        require(msg.sender == abcAdmin, "Only ABC Admin can perform this");
        require(_newAdmin != address(0), "New admin cannot be zero address");
        abcAdmin = _newAdmin;
    }

    // Institution applies for registration
    function applyForRegistration(
        string memory _name, 
        bool _isDegreeAwarding, 
        string memory _regNumber, 
        string memory _email,
        uint256 _studentCount
    ) external {
        require(institutions[msg.sender].status == InstStatus.Unregistered || institutions[msg.sender].status == InstStatus.Rejected, "Already applied or approved");
        
        if (institutions[msg.sender].status == InstStatus.Unregistered) {
            institutionAddresses.push(msg.sender);
        }

        institutions[msg.sender] = Institution(
            _name, 
            InstStatus.Pending, 
            msg.sender, 
            _isDegreeAwarding, 
            _regNumber, 
            _email, 
            "", 
            _studentCount,
            0
        );
        emit InstitutionApplied(msg.sender, _name);
    }

    // NRA Admin reviews the application
    function reviewInstitution(address _wallet, bool _approved, string memory _reason) external onlyAdmin {
        require(institutions[_wallet].status != InstStatus.Unregistered, "Institution not in registry");
        
        if (_approved) {
            institutions[_wallet].status = InstStatus.Approved;
            institutions[_wallet].rejectionReason = "";
        } else {
            institutions[_wallet].status = InstStatus.Rejected;
            institutions[_wallet].rejectionReason = _reason;
        }
        
        emit InstitutionRegistered(_wallet, institutions[_wallet].name, _approved);
    }

    // For backward compatibility and manual bootstrap
    function registerInstitution(
        address _wallet, 
        string memory _name, 
        bool _isDegreeAwarding, 
        uint256 _studentCount,
        string memory _regNumber,
        string memory _email
    ) external onlyAdmin {
        if (institutions[_wallet].status == InstStatus.Unregistered) {
            institutionAddresses.push(_wallet);
        }
        institutions[_wallet] = Institution(
            _name, 
            InstStatus.Approved, 
            _wallet, 
            _isDegreeAwarding, 
            _regNumber, 
            _email, 
            "", 
            _studentCount,
            institutions[_wallet].courseCount
        );
        
        emit InstitutionRegistered(_wallet, _name, true);
    }

    // --- Institution Functions ---
    function addCoordinator(address _coordinatorWallet) external onlyInstitution {
        coordinators[_coordinatorWallet] = Coordinator(_coordinatorWallet, msg.sender, true);
    }

    function addCourseHandler(address _handlerWallet) external onlyInstitution {
        handlers[_handlerWallet] = CourseHandler(_handlerWallet, msg.sender, true);
    }

    function addCourse(string memory _name, uint256 _credits) external onlyInstitution {
        courses[nextCourseId] = Course(nextCourseId, _name, _credits, msg.sender, true);
        institutions[msg.sender].courseCount++;
        emit CourseAdded(nextCourseId, _name, msg.sender);
        nextCourseId++;
    }

    // --- Learner Functions ---
    function registerLearner(string memory _name) external {
        require(institutions[msg.sender].status != InstStatus.Approved, "Approved institutions cannot act as learners");
        if (!learners[msg.sender].isRegistered) {
            learnerAddressesList.push(msg.sender);
            uint256[] memory emptyIds;
            learners[msg.sender] = Learner(_name, 0, emptyIds, true, false, 0);
        } else {
            // Update name if already registered
            learners[msg.sender].name = _name;
        }
        emit LearnerRegistered(msg.sender, _name);
    }

    // Internal helper to find institution by name (simple for demo)
    function findInstitutionByName(string memory _name) internal view returns (address) {
        for (uint i = 0; i < institutionAddresses.length; i++) {
            if (keccak256(bytes(institutions[institutionAddresses[i]].name)) == keccak256(bytes(_name))) {
                return institutionAddresses[i];
            }
        }
        return address(0);
    }

    function uploadCertificate(
        string memory _certificateId,
        string memory _courseName,
        string memory _institutionName,
        uint256 _duration,
        string memory _ipfsHash
    ) external {
        require(learners[msg.sender].isRegistered, "Learner not registered");

        certificates[nextCertificateId] = Certificate({
            id: nextCertificateId,
            learnerWallet: msg.sender,
            certificateId: _certificateId,
            courseName: _courseName,
            institutionName: _institutionName,
            courseDuration: _duration,
            ipfsHash: _ipfsHash,
            courseId: 0, // Manual upload
            status: CertStatus.Pending,
            verifiedBy: address(0),
            creditedBy: address(0),
            creditsAssigned: 0,
            timestamp: block.timestamp,
            rejectionReason: ""
        });

        // Dynamic Student Count Assignment
        address instAddr = findInstitutionByName(_institutionName);
        if (instAddr != address(0) && !enrolledLearners[instAddr][msg.sender]) {
            enrolledLearners[instAddr][msg.sender] = true;
            institutions[instAddr].studentCount++;
            emit StudentEnrolled(instAddr, msg.sender);
        }

        learners[msg.sender].certificateIds.push(nextCertificateId);
        emit CertificateUploaded(nextCertificateId, msg.sender, _courseName);
        nextCertificateId++;
    }

    // --- Coordinator Functions ---
    function verifyCertificate(uint256 _certId, bool _isValid, string memory _reason) external onlyCoordinator {
        Certificate storage cert = certificates[_certId];
        require(cert.id != 0, "Certificate not found");
        require(cert.status == CertStatus.Pending, "Not pending verification");
        
        if (_isValid) {
            cert.status = CertStatus.Verified;
            cert.verifiedBy = msg.sender;
        } else {
            cert.status = CertStatus.Rejected;
            cert.verifiedBy = msg.sender;
            cert.rejectionReason = _reason;
        }
        emit CertificateVerified(_certId, msg.sender, _isValid);
    }

    // --- Course Handler Functions ---
    function assignCredits(uint256 _certId, uint256 _credits) external onlyHandler {
        Certificate storage cert = certificates[_certId];
        require(cert.id != 0, "Certificate not found");
        require(cert.status == CertStatus.Verified, "Certificate must be verified first");
        
        cert.creditsAssigned = _credits;
        cert.creditedBy = msg.sender;
        cert.status = CertStatus.Credited;

        // Update learner total
        Learner storage learner = learners[cert.learnerWallet];
        learner.totalCredits += _credits;

        emit CreditsAssigned(_certId, msg.sender, _credits);
    }

    // --- Degree Awarding Institution (DAI) Functions ---
    function issueDiploma(address _learnerWallet) external onlyDegreeAwarding {
        Learner storage learner = learners[_learnerWallet];
        require(learner.isRegistered, "Learner not registered");
        require(learner.totalCredits >= 18, "Not eligible: Insufficient credits");
        require(!learner.diplomaIssued, "Diploma already issued");

        learner.diplomaIssued = true;
        learner.diplomaDate = block.timestamp;
        
        emit DiplomaIssued(_learnerWallet, block.timestamp);
    }


    // --- View Functions ---
    function getLearnerCertificates(address _learner) external view returns (Certificate[] memory) {
        uint256[] memory ids = learners[_learner].certificateIds;
        Certificate[] memory certs = new Certificate[](ids.length);
        for (uint i = 0; i < ids.length; i++) {
            certs[i] = certificates[ids[i]];
        }
        return certs;
    }
    
    function getAllCertificates() external view returns (Certificate[] memory) {
        // Warning: This is expensive in prod, but fine for small scale demo
        Certificate[] memory allCerts = new Certificate[](nextCertificateId - 1);
        for (uint i = 1; i < nextCertificateId; i++) {
            allCerts[i-1] = certificates[i];
        }
        return allCerts;
    }

    function getAllLearners() external view returns (address[] memory, Learner[] memory) {
        uint256 length = learnerAddressesList.length;
        Learner[] memory allLearners = new Learner[](length);
        
        for (uint i = 0; i < length; i++) {
            allLearners[i] = learners[learnerAddressesList[i]];
        }
        
        return (learnerAddressesList, allLearners);
    }

    function getAllInstitutions() external view returns (address[] memory, Institution[] memory) {
        uint256 length = institutionAddresses.length;
        Institution[] memory allInsts = new Institution[](length);
        
        for (uint i = 0; i < length; i++) {
            allInsts[i] = institutions[institutionAddresses[i]];
        }
        
        return (institutionAddresses, allInsts);
    }

    function getInstitutionCourses(address _institution) external view returns (Course[] memory) {
        uint256 count = 0;
        for (uint i = 1; i < nextCourseId; i++) {
            if (courses[i].institutionWallet == _institution) {
                count++;
            }
        }
        
        Course[] memory instCourses = new Course[](count);
        uint256 index = 0;
        for (uint i = 1; i < nextCourseId; i++) {
            if (courses[i].institutionWallet == _institution) {
                instCourses[index] = courses[i];
                index++;
            }
        }
        return instCourses;
    }
}
