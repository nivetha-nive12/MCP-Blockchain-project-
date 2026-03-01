const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const annaAddress = "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502";
    console.log("--- Checking Anna University Institutional Status ---");
    console.log("Contract Address:", contractAddress);
    console.log("Anna Address:", annaAddress);

    const inst = await contract.institutions(annaAddress);
    console.log("\nInstitution Details:");
    console.log("Name:", inst.name);
    console.log("Status:", inst.status.toString(), "(0=Unregistered, 1=Pending, 2=Approved, 3=Rejected)");
    console.log("Is Degree Awarding:", inst.isDegreeAwarding);
    console.log("Email:", inst.email);
}

main().catch(console.error);
