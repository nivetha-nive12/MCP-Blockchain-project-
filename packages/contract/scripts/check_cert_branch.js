const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contract = await hre.ethers.getContractAt("ABCSystem", artifact.address);

    const nextId = await contract.nextCertificateId();
    for (let i = 0; i < Number(nextId); i++) {
        const cert = await contract.certificates(i);
        console.log(`ID:${i}|Course:"${cert.courseName}"|Domain:"${cert.domain}"|Branch:"${cert.branch}"`);
    }
}

main().catch(console.error);
