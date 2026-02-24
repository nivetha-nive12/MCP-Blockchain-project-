const hre = require("hardhat");

async function main() {
    const addr1 = "0xaf4996f745d8ad91788e3a364848c4dac0970348"; // What I've been using
    const addr2 = "0x71f0376a7645FF37aA47c6a0739663A54B0D3A06"; // What's in contract.json

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");

    console.log("--- Checking 0xaf4... ---");
    try {
        const c1 = ABCSystem.attach(addr1);
        const certs1 = await c1.getAllCertificates();
        console.log("Certs Count:", certs1.length);
    } catch (e) { console.log("Failed:", e.message); }

    console.log("\n--- Checking 0x71f... ---");
    try {
        const c2 = ABCSystem.attach(addr2);
        const certs2 = await c2.getAllCertificates();
        console.log("Certs Count:", certs2.length);
    } catch (e) { console.log("Failed:", e.message); }
}

main().catch(console.error);
