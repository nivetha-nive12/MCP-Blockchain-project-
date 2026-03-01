const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(artifact.address);

    const instToReview = "0x0Bf28FC6471e0cF23B34BAABC798B1344F3aeCae";

    const instData = await contract.institutions(instToReview);
    console.log("Inst name:", instData.name);
    console.log("Inst status:", instData.status);

    const adminStr = "0xADa43d3261155b3BB9e1950F9F5c4aeB1CBC127F";
    await hre.network.provider.request({
        method: "hardhat_impersonateAccount",
        params: [adminStr]
    });
    const adminSigner = await hre.ethers.getSigner(adminStr);

    try {
        console.log("Estimating gas for review...");
        await contract.connect(adminSigner).estimateGas.reviewInstitution(instToReview, true, "");
        console.log("Estimate successful!");
    } catch (e) {
        console.error("Estimate failed:", e);
    }
}

main().catch(console.error);
