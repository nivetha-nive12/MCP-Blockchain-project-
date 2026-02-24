const hre = require("hardhat");

async function main() {
    // Get the deployed contract address from .env or hardcoded
    const contractAddress = process.env.CONTRACT_ADDRESS || "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";

    console.log("Connecting to ABCSystem contract at:", contractAddress);

    // Get the contract
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    // Get signers
    const [deployer, account1, account2, account3] = await hre.ethers.getSigners();

    console.log("\n=== Registering Institutions ===");
    console.log("NRA Admin (deployer):", deployer.address);

    // Register Account 1 as "Anna University" (Degree Awarding)
    console.log("\n1. Registering Account 1 as Anna University (Degree Awarding)...");
    console.log("   Address:", account1.address);
    const tx1 = await contract.registerInstitution(
        account1.address,
        "Anna University",
        true, // isDegreeAwarding
        5000, // studentCount
        "AU-12345", // regNumber
        "admin@annauniv.edu" // email
    );
    await tx1.wait();
    console.log("   ✅ Anna University registered!");

    // Register Account 2 as "Delhi University" (NOT Degree Awarding)
    console.log("\n2. Registering Account 2 as Delhi University (Non-Degree Awarding)...");
    console.log("   Address:", account2.address);
    const tx2 = await contract.registerInstitution(
        account2.address,
        "Delhi University",
        false, // NOT degree awarding
        8000, // studentCount
        "DU-67890", // regNumber
        "admin@du.ac.in" // email
    );
    await tx2.wait();
    console.log("   ✅ Delhi University registered!");

    // Register Account 3 as "IIT Bombay" (Degree Awarding)
    console.log("\n3. Registering Account 3 as IIT Bombay (Degree Awarding)...");
    console.log("   Address:", account3.address);
    const tx3 = await contract.registerInstitution(
        account3.address,
        "Indian Institute of Technology Bombay",
        true, // isDegreeAwarding
        4000, // studentCount
        "IIT-55555", // regNumber
        "admin@iitb.ac.in" // email
    );
    await tx3.wait();
    console.log("   ✅ IIT Bombay registered!");

    console.log("\n=== Summary ===");
    console.log("✅ 3 Institutions registered successfully!");
    console.log("\nTo use these accounts:");
    console.log("1. Open MetaMask");
    console.log("2. Click 'Import Account'");
    console.log("3. Copy a private key from your Hardhat node terminal");
    console.log("4. Paste it into MetaMask");
    console.log("5. Switch to that account and access the Institution Dashboard");

    console.log("\n=== Account Details ===");
    console.log("Account 1 (Anna University):", account1.address);
    console.log("Account 2 (Delhi University):", account2.address);
    console.log("Account 3 (IIT Bombay):", account3.address);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
