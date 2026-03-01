const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contract = await hre.ethers.getContractAt("ABCSystem", artifact.address);

    const nextId = await contract.nextCertificateId();
    console.log(`TOTAL_ON_CHAIN:${nextId}`);
    for (let i = 0; i < Number(nextId); i++) {
        const cert = await contract.certificates(i);
        console.log(`CERT:${i}|${cert.learnerWallet}|${cert.courseName}|${cert.status}`);
    }
}

main().catch(console.error);
