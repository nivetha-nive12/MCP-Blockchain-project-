const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contract = await hre.ethers.getContractAt("ABCSystem", artifact.address);

    console.log("--- Blockchain Certificates State ---");
    const nextId = await contract.nextCertificateId();
    for (let i = 0; i < Number(nextId); i++) {
        const cert = await contract.certificates(i);
        console.log(`ID: ${i} | Learner: ${cert.learnerWallet} | Course: "${cert.courseName}" | Status: ${cert.status}`);
    }
}

main().catch(console.error);
