const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const [admin] = await hre.ethers.getSigners();
    console.log("Using Admin Signer:", admin.address);

    const testAccounts = [
        {
            address: "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502",
            name: "Anna University",
            isDegreeAwarding: true,
            studentCount: 10000,
            regNumber: "AU-REG-001",
            email: "admin@annauniv.edu"
        },
        {
            address: "0xba9494c1c095c0546fd6866c86eeab9378ece6b1",
            name: "Udemy",
            isDegreeAwarding: false,
            studentCount: 50000,
            regNumber: "UDEMY-REG-002",
            email: "support@udemy.com"
        }
    ];

    console.log("--- Bootstrapping Test Accounts ---");

    for (const acc of testAccounts) {
        console.log(`\nRegistering/Approving ${acc.name} (${acc.address})...`);
        try {
            const tx = await contract.connect(admin).registerInstitution(
                acc.address,
                acc.name,
                acc.isDegreeAwarding,
                acc.studentCount,
                acc.regNumber,
                acc.email
            );
            await tx.wait();
            console.log(`✅ ${acc.name} is now Approved on-chain.`);
        } catch (e) {
            console.warn(`Failed to register ${acc.name}: ${e.message}`);
        }
    }
}

main().catch(console.error);
