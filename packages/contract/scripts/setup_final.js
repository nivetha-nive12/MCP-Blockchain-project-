const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    // Read address from the frontend artifact
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    console.log("Setting up accounts on network:", hre.network.name);
    console.log("Contract Address:", contractAddress);

    const [deployer] = await hre.ethers.getSigners();
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const accounts = {
        anna: "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502",
        udemy: "0xdD2FD4581271e230360230F9337D5c0430Bf44C0",
        learner: "0x0DFa1AD417Db48EF5C3846459E93f1898238215D"
    };

    // 1. Fund them all
    console.log("\n--- Funding Accounts ---");
    for (const [name, addr] of Object.entries(accounts)) {
        const tx = await deployer.sendTransaction({
            to: addr,
            value: hre.ethers.parseEther("10.0")
        });
        await tx.wait();
        console.log(`✅ Funded ${name} (${addr})`);
    }

    // 2. Register Institutions
    console.log("\n--- Registering Institutions ---");

    console.log("Registering Anna University...");
    await (await contract.registerInstitution(accounts.anna, "Anna University", true)).wait();
    console.log("✅ Anna University Registered");

    console.log("Registering Udemy...");
    await (await contract.registerInstitution(accounts.udemy, "Udemy", false)).wait();
    console.log("✅ Udemy Registered");

    // 3. Register Learner
    console.log("\n--- Registering Learner ---");
    const learnerSigner = await hre.ethers.getSigner(accounts.learner);
    try {
        await (await contract.connect(learnerSigner).registerLearner("Learner Nivetha")).wait();
        console.log("✅ Learner Registered");
    } catch (e) {
        console.log("⚠️ Learner already registered or restricted");
    }

    console.log("\n--- Setup Complete! ---");
}

main().catch(console.error);
