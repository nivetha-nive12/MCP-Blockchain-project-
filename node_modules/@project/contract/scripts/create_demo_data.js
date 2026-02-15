const hre = require("hardhat");

async function main() {
    const contractAddress = process.env.CONTRACT_ADDRESS || "0x5FbDB2315678afecb367f032d93F642f64180aa3";

    console.log("Connecting to ABCSystem contract at:", contractAddress);

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    // Get signers - we'll use accounts 10, 11, 12 as demo learners
    const signers = await hre.ethers.getSigners();
    const [deployer] = signers;
    const learner1 = signers[10];
    const learner2 = signers[11];

    console.log("\n=== Creating Demo Submissions for Anna University ===");

    // Register Learners
    console.log("1. Registering Demo Learners...");

    await contract.connect(learner1).registerLearner("Demo Alice");
    await contract.connect(learner2).registerLearner("Demo Bob");

    console.log("✅ Learners registered");

    // Upload Certificates
    console.log("2. Uploading Certificates...");

    // Using EXACT name "Anna University"
    const targetUni = "Anna University";

    await contract.connect(learner1).uploadCertificate(
        "DEMO-001",
        "Cloud Computing",
        targetUni,
        10,
        "QmHashDemo1"
    );

    await contract.connect(learner2).uploadCertificate(
        "DEMO-002",
        "Artificial Intelligence",
        targetUni,
        12,
        "QmHashDemo2"
    );

    console.log("✅ Certificates uploaded to", targetUni);
    console.log("\nDashboard should now show 2 learners and 2 certificates.");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
