const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const csCoord = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
    const civilCoord = "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";
    const annaUni = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const signers = await hre.ethers.getSigners();
    let annaSigner = null;
    for (const s of signers) {
        if (s.address.toLowerCase() === annaUni.toLowerCase()) {
            annaSigner = s;
            break;
        }
    }

    if (!annaSigner) {
        console.log("Anna University wallet not found in local signers. Attempting to use Account #0 as pseudo-admin if possible.");
        // We might need to impersonate or the user might be using a specific Ganache setup where they have the keys.
        return;
    }

    console.log("Found Anna University signer. Setting up both coordinators...");

    // Setup CS Coordinator
    const tx1 = await contract.connect(annaSigner).addCoordinator(csCoord, "Engineering", "Computer Science");
    await tx1.wait();
    console.log("✅ CS Coordinator (0x8cA) Activated for Anna University.");

    // Setup Civil Coordinator
    const tx2 = await contract.connect(annaSigner).addCoordinator(civilCoord, "Engineering", "Civil");
    await tx2.wait();
    console.log("✅ Civil Coordinator (0x4ae) Activated for Anna University.");
}

main().catch(console.error);
