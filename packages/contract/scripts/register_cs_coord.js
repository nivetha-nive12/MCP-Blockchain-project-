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
    const targetCoord = "0x8ca24e2ad06e098292e1446553e4f2882d18289c";

    let annaSigner;
    for (const s of accounts) {
        if (s.address.toLowerCase() === annaAddress.toLowerCase()) {
            annaSigner = s;
            break;
        }
    }

    if (!annaSigner) {
        console.log("Anna Signer not found in local accounts. Trying impersonation or skip.");
        // Usually account[1] is Anna in bootstrap. Let's try it.
        annaSigner = accounts[1];
    }

    console.log(`Setting up 0x8ca2... as CS Coordinator for Anna University...`);

    // Add Coordinator: wallet, domain, branch
    // The contract expects msg.sender to be ONLY Anna University
    try {
        const tx = await contract.connect(annaSigner).addCoordinator(targetCoord, "Engineering", "Computer Science");
        await tx.wait();
        console.log("SUCCESS: Coordinator added.");
    } catch (e) {
        console.error("FAILED to add coordinator:", e.message);
    }

    // Also check the Certs again to see their domain/branch strings
    const cert = await contract.certificates(1);
    console.log(`CERT 1 check: Domain="${cert.domain}", Branch="${cert.branch}"`);
}

main().catch(console.error);
