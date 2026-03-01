const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contract = await hre.ethers.getContractAt("ABCSystem", artifact.address);

    const c3 = await contract.certificates(3);
    const c4 = await contract.certificates(4);

    console.log(`C3 IPFS: ${c3.ipfsHash}`);
    console.log(`C4 IPFS: ${c4.ipfsHash}`);
}

main().catch(console.error);
