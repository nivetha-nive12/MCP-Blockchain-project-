const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contract = await hre.ethers.getContractAt("ABCSystem", artifact.address);

    const addresses = [
        "0x8ca24e2ad06e098292e1446553e4f2882d18289c",
        "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b"
    ];

    for (const addr of addresses) {
        const c = await contract.coordinators(addr);
        console.log(`ADDR:${addr}|Active:${c.isActive}|Branch:${c.assignedBranch}`);
    }
}

main().catch(console.error);
