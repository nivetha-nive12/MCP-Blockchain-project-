const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    console.log("--- Registered Institutions ---");
    const [addrs, insts] = await contract.getAllInstitutions();
    for (let i = 0; i < addrs.length; i++) {
        console.log(`Address: ${addrs[i]} | Name: "${insts[i].name}" | Status: ${insts[i].status}`);
    }

    console.log("\n--- Certificates ---");
    const nextId = await contract.nextCertificateId();
    for (let i = 0; i < nextId; i++) {
        const cert = await contract.certificates(i);
        console.log(`ID: ${i} | Learner: ${cert.learnerWallet} | Course: "${cert.courseName}" | Institution: "${cert.institutionName}" | Status: ${cert.status}`);
    }
}

main().catch(console.error);
