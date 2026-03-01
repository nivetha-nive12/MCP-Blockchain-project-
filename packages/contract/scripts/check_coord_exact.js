const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contract = await hre.ethers.getContractAt("ABCSystem", artifact.address);

    const addr = "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";
    const c = await contract.coordinators(addr);
    console.log(`Active:${c.isActive}`);
    console.log(`Domain:"${c.assignedDomain}"`);
    console.log(`Branch:"${c.assignedBranch}"`);
}

main().catch(console.error);
