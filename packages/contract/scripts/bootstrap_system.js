const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    // 1. Get address from contract.json
    const contractPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(contractPath, 'utf8'));
    const contractAddress = artifact.address;

    console.log("Connecting to ABCSystem at:", contractAddress);

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const [deployer] = await hre.ethers.getSigners();
    const contract = ABCSystem.attach(contractAddress);

    console.log("Admin (Deployer):", deployer.address);

    const ANNA_UNIV = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";
    const UDEMY = "0xba9494c1c095c0546fd6866c86eeab9378ece6b1";

    console.log("\n--- Registering Master Institutions ---");

    // Register Anna University
    console.log("Registering Anna University...");
    const tx1 = await contract.registerInstitution(
        ANNA_UNIV,
        "Anna University",
        true, // isDegreeAwarding
        200, // studentCount
        "AU-REG-2024", // regNumber
        "admin@annauniv.edu" // email
    );
    await tx1.wait();
    console.log("✅ Anna University registered.");

    // Register Udemy
    console.log("Registering Udemy...");
    const tx2 = await contract.registerInstitution(
        UDEMY,
        "Udemy",
        false, // NOT Degree Awarding
        500, // studentCount
        "UD-REG-2024",
        "verify@udemy.com"
    );
    await tx2.wait();
    console.log("✅ Udemy registered.");

    // Connect as Anna University to add a coordinator
    const annaSigner = await hre.ethers.getSigner(ANNA_UNIV);
    const annaContract = contract.connect(annaSigner);

    console.log("\n--- Authorizing Test Coordinators ---");
    console.log("Authorizing Test Coordinators for Anna University...");

    // 1. Computer Science
    const COORD_CS = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
    console.log("   - Authorizing CS Coordinator...");
    await (await annaContract.addCoordinator(COORD_CS, "Engineering", "Computer Science")).wait();

    // 2. Civil
    const COORD_CIVIL = "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";
    console.log("   - Authorizing Civil Coordinator...");
    await (await annaContract.addCoordinator(COORD_CIVIL, "Engineering", "Civil")).wait();

    console.log("✅ Test Coordinators authorized.");

    console.log("\n--- System Bootstrap Complete ---");
    console.log("NRA Admin: ", deployer.address);
    console.log("Anna Univ: ", ANNA_UNIV);
    console.log("CS Coordinator: ", COORD);
}

main().catch(console.error);
