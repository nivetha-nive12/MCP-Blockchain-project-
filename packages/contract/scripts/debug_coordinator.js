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
    const anna = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";

    console.log("Checking Coordinator Status for:", target);

    const coord = await contract.coordinators(target);
    console.log("Is Active:", coord.isActive);
    console.log("Institution Wallet:", coord.institutionWallet);
    console.log("Anna Univ Wallet:", anna);

    if (coord.institutionWallet.toLowerCase() === anna.toLowerCase()) {
        console.log("MATCH: Institution is correct.");
    } else {
        console.log("MISMATCH: Institution is NOT Anna University.");
    }

    const nextId = await contract.nextCertificateId();
    console.log("Certificates on chain:", nextId.toString());

    if (nextId > 0) {
        const cert = await contract.certificates(0); // Check the first one
        console.log("First Cert Institution Name:", cert.institutionName);
    }
}

main().catch(console.error);
