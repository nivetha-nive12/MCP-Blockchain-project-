const hre = require("hardhat");

/**
 * RECOVERY SCRIPT
 * Run this if your blockchain (Ganache) resets and you lose your data.
 * It re-registers Anna University and the Coordinators.
 */
async function main() {
    // 1. Setup
    const adminAddr = "0xADa43d3261155b3BB9e1950F9F5c4aeB1CBC127F";
    const annaUni = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";
    const csCoord = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
    const civilCoord = "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = await ABCSystem.attach("0xee039b701202D6D77591f6dBe837122116A8253e");

    console.log("--- STARTING SYSTEM RECOVERY ---");

    // 2. Approve Anna University (as NRA Admin)
    try {
        const signers = await hre.ethers.getSigners();
        const adminSigner = signers.find(s => s.address.toLowerCase() === adminAddr.toLowerCase());
        const annaSigner = signers.find(s => s.address.toLowerCase() === annaUni.toLowerCase());

        if (adminSigner) {
            console.log("Approving Anna University...");
            await contract.connect(adminSigner).reviewInstitution(annaUni, 1, ""); // Approved
            console.log("✅ Anna University Approved.");
        }

        // 3. Add Coordinators (as Anna Uni)
        if (annaSigner) {
            console.log("Setting up CS Coordinator...");
            await contract.connect(annaSigner).addCoordinator(csCoord, "Engineering", "Computer Science");
            console.log("✅ CS Coordinator Added.");

            console.log("Setting up Civil Coordinator...");
            await contract.connect(annaSigner).addCoordinator(civilCoord, "Engineering", "Civil");
            console.log("✅ Civil Coordinator Added.");
        }

    } catch (e) {
        console.log("Recovery status:", e.message.includes("already") ? "Already setup!" : e.message);
    }

    console.log("--- RECOVERY COMPLETE ---");
}

main().catch(console.error);
