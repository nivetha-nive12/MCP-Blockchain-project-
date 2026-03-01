const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const target = "0x0dfa1ad417db48ef5c3846459e93f1898238215d";

    // Find a pending certificate
    const nextId = await contract.nextCertificateId();
    let pendingId = -1;
    for (let i = 0; i < nextId; i++) {
        const cert = await contract.certificates(i);
        if (cert.status == 0) { // Pending
            pendingId = i;
            break;
        }
    }

    if (pendingId === -1) {
        console.log("No pending certificates found to test.");
        return;
    }

    console.log(`Testing validation of cert ${pendingId} by ${target}...`);

    // Get signer for target
    const accounts = await hre.ethers.getSigners();
    let signer;
    for (const s of accounts) {
        if (s.address.toLowerCase() === target.toLowerCase()) {
            signer = s;
            break;
        }
    }

    if (!signer) {
        console.log("Target signer not found in local accounts. Simulation will fail if not using impersonation.");
        return;
    }

    try {
        console.log("Attempting static call (simulation)...");
        await contract.connect(signer).validateAndCredit.staticCall(pendingId, true, 3, "Good job");
        console.log("SUCCESS: Simulation passed!");
    } catch (e) {
        console.error("FAILURE: Simulation reverted:", e.message);
    }
}

main().catch(console.error);
