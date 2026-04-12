const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const target = "0x0dfa1ad417db48ef5c3846459e93f1898238215d";

    console.log("--- ON-CHAIN IDENTITY CHECK ---");
    console.log("Checking wallet:", target);

    const coord = await contract.coordinators(target);
    console.log("Coordinator Status:");
    console.log(" - Active:", coord.isActive);
    console.log(" - Domain:", coord.assignedDomain);
    console.log(" - Branch:", coord.assignedBranch);
    console.log(" - Institution:", coord.institutionWallet);

    const admin = await contract.nraAdmin();
    console.log("\nNRA Admin on chain:", admin);

    // Check Anna status
    const anna = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";
    const inst = await contract.institutions(anna);
    console.log("\nAnna University Status:");
    console.log(" - Status (2=Approved):", Number(inst.status));
    console.log(" - Is Degree Awarding:", inst.isDegreeAwarding);

    // Check certificate 1 domain/branch
    try {
        const cert = await contract.certificates(1);
        console.log("\nCertificate 1 Details (The one usually at the top):");
        console.log(" - Domain:", cert.domain);
        console.log(" - Branch:", cert.branch);
    } catch (e) { }
}

main().catch(console.error);
