const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(artifact.address);

    const adminStr = "0xADa43d3261155b3BB9e1950F9F5c4aeB1CBC127F";
    await hre.network.provider.request({
        method: "hardhat_impersonateAccount",
        params: [adminStr],
    });

    // Give some ETH
    await hre.network.provider.send("hardhat_setBalance", [
        adminStr,
        "0x1000000000000000000000"
    ]);

    const adminSigner = await hre.ethers.getSigner(adminStr);

    const instToReview = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

    // Check status
    const instData = await contract.institutions(instToReview);
    console.log("Inst name:", instData.name);
    console.log("Inst status:", instData.status);

    try {
        console.log("Estimating gas for reviewInstitution...");
        await contract.connect(adminSigner).estimateGas.reviewInstitution(instToReview, false, "");
        console.log("Estimate successful!");
    } catch (e) {
        console.error("Estimate failed:", e.reason || e.message);
    }
}

main().catch(console.error);
