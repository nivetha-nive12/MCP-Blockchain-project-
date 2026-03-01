const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(artifact.address);

    const adminStr = "0xADa43d3261155b3BB9e1950F9F5c4aeB1CBC127F";
    const instToReview = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

    // Check status
    const instData = await contract.institutions(instToReview);
    console.log("Inst name:", instData.name);
    console.log("Inst status:", instData.status);

    const txData = contract.interface.encodeFunctionData("reviewInstitution", [
        instToReview, false, ""
    ]);

    try {
        await hre.ethers.provider.call({
            to: contract.address,
            data: txData,
            from: adminStr
        });
        console.log("Call passed!");
    } catch (e) {
        console.error("Call failed:", e.reason || e.message);
    }
}

main().catch(console.error);
