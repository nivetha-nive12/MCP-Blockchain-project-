const hre = require("hardhat");

async function main() {
    const contractAddress = "0x9A676e781A523b5d0C0e43731313A708CB607508";
    console.log("Connecting to ABCSystem contract at:", contractAddress);

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const [deployer] = await hre.ethers.getSigners();
    console.log("Admin Address:", deployer.address);

    const userAnnaUniv = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";
    const userUdemy = "0xdD2FD4581271e230360230F9337D5c0430Bf44C0";

    console.log("\n--- Registering Institutions ---");

    // 1. Anna University
    console.log("Registering Anna University...");
    const tx1 = await contract.registerInstitution(
        userAnnaUniv,
        "Anna University",
        true
    );
    await tx1.wait();
    console.log("✅ Anna University registered at:", userAnnaUniv);

    // 2. Udemy
    console.log("Registering Udemy...");
    const tx2 = await contract.registerInstitution(
        userUdemy,
        "Udemy",
        false
    );
    await tx2.wait();
    console.log("✅ Udemy registered at:", userUdemy);

    // Also register some others for the dropdown
    await (await contract.registerInstitution(
        "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // Account 1
        "Delhi University",
        false
    )).wait();
    console.log("✅ Delhi University registered");

    await (await contract.registerInstitution(
        "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", // Account 2
        "Birla Institute of Technology",
        true
    )).wait();
    console.log("✅ BIT registered");
}

main().catch(console.error);
