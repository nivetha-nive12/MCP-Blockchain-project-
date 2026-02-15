const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const addr = "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502";
    const courses = await contract.getInstitutionCourses(addr);

    console.log("Anna University Courses:");
    courses.forEach((c, idx) => {
        console.log(`${idx + 1}. ${c.name}`);
    });
}

main().catch(console.error);
