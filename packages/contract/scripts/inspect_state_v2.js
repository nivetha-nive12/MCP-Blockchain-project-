const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contract = await hre.ethers.getContractAt("ABCSystem", artifact.address);

    const coordAddr = "0x8ca24e2ad06e098292e1446553e4f2882d18289c";
    const coord = await contract.coordinators(coordAddr);
    console.log(`COORD ${coordAddr}: Active=${coord.isActive}, Domain="${coord.assignedDomain}", Branch="${coord.assignedBranch}"`);

    const nextId = await contract.nextCertificateId();
    for (let i = 0; i < Number(nextId); i++) {
        const cert = await contract.certificates(i);
        console.log(`CERT ${i}: Course="${cert.courseName}", Domain="${cert.domain}", Branch="${cert.branch}", Status=${cert.status}`);
    }
}

main().catch(console.error);
