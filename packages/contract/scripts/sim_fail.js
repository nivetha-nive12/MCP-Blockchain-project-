const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contract = await hre.ethers.getContractAt("ABCSystem", artifact.address);

    const coordAddr = "0x8ca24e2ad06e098292e1446553e4f2882d18289c";
    const certId = 3; // Structural Analysis cert ID from my previous check

    console.log(`Simulating call from ${coordAddr} for cert ${certId}...`);

    // We need to impersonate the account if we are on Hardhat. 
    // On Ganache, we might need a signer.
    const accounts = await hre.ethers.getSigners();
    let signer;
    for (const s of accounts) {
        if (s.address.toLowerCase() === coordAddr.toLowerCase()) {
            signer = s;
            break;
        }
    }

    if (!signer) {
        console.log("Signer for coord not found in local nodes. Trying to use first account as impersonator (if Hardhat) or just skip.");
        return;
    }

    try {
        await contract.connect(signer).validateAndCredit.staticCall(certId, true, 3, "test");
        console.log("SUCCESS: Simulation passed!");
    } catch (e) {
        console.log("FAILURE:", e.message);
    }
}

main().catch(console.error);
