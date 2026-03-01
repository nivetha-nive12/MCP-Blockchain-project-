const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const coordAddr = "0x8ca24e2ad06e098292e1446553e4f2882d18289c";
    console.log("Checking Coordinator Status for:", coordAddr);

    const coord = await contract.coordinators(coordAddr);
    console.log("Is Active:", coord.isActive);
    console.log("Domain:", coord.assignedDomain);
    console.log("Branch:", coord.assignedBranch);

    console.log("\n--- Certificates ---");
    const nextId = await contract.nextCertificateId();
    for (let i = 0; i < nextId; i++) {
        const cert = await contract.certificates(i);
        console.log(`ID: ${i} | Learner: ${cert.learnerWallet} | Course: "${cert.courseName}" | Domain: "${cert.domain}" | Branch: "${cert.branch}" | Status: ${cert.status}`);
    }
}

main().catch(console.error);
