const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const accounts = await hre.ethers.getSigners();
    const annaAddress = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";
    const civilCoord = "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";

    let annaSigner;
    for (const s of accounts) {
        if (s.address.toLowerCase() === annaAddress.toLowerCase()) {
            annaSigner = s;
            break;
        }
    }

    if (!annaSigner) {
        console.log("Anna Signer not found in local accounts. Using account[1] as fallback.");
        annaSigner = accounts[1];
    }

    console.log(`Setting up ${civilCoord} as CIVIL Coordinator for Anna University...`);

    try {
        const tx = await contract.connect(annaSigner).addCoordinator(civilCoord, "Engineering", "Civil");
        await tx.wait();
        console.log("SUCCESS: Civil Coordinator added on blockchain.");
    } catch (e) {
        console.error("FAILED to add coordinator:", e.message);
    }

    // Check if the coordinator is now active
    const status = await contract.coordinators(civilCoord);
    console.log(`Coordinator Status: Active=${status.isActive}, Domain="${status.assignedDomain}", Branch="${status.assignedBranch}"`);
}

main().catch(console.error);
