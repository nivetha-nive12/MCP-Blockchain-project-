const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(artifact.address);

    const instToReview = "0x0Bf28FC6471e0cF23B34BAABC798B1344F3aeCae";
    const adminStr = "0xADa43d3261155b3BB9e1950F9F5c4aeB1CBC127F";

    const txData = contract.interface.encodeFunctionData("reviewInstitution", [
        instToReview, true, ""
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
