const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(artifact.address);

    const coursera = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

    const instData = await contract.institutions(coursera);
    console.log("Coursera data from mapping:", instData);
    console.log("wallet:", instData.wallet, instData[2]);

    // Attempt auto-register
    const fallbackInst = [
        {
            address: "0x70997970c51812dc3a010c7d01b50e0d17dc79c8",
            name: "Coursera",
            status: 2,
            isDegreeAwarding: false,
            regNumber: "NRA-CS-2024",
            email: "support@coursera.org"
        }
    ].find(i => i.address.toLowerCase() === coursera.toLowerCase());

    if (fallbackInst) {
        if (!instData[2] || instData[2] === "0x0000000000000000000000000000000000000000") {
            console.log("Match zero address! Auto-registering...");
            try {
                const adminStr = "0xADa43d3261155b3BB9e1950F9F5c4aeB1CBC127F";
                const adminSigner = await hre.ethers.getSigner(adminStr);
                const tx = await contract.connect(adminSigner).registerInstitution(
                    fallbackInst.address,
                    fallbackInst.name,
                    fallbackInst.isDegreeAwarding,
                    5000,
                    fallbackInst.regNumber,
                    fallbackInst.email
                );
                await tx.wait();
                console.log("Registered successfully.");
            } catch (e) {
                console.error("reg failed", e);
            }
        }
    }
}

main().catch(console.error);
