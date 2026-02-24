const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const coordWallet = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
    const annaUni = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    // Try to find a signer that is the institution
    const signers = await hre.ethers.getSigners();
    let instSigner = null;
    for (const s of signers) {
        if (s.address.toLowerCase() === annaUni.toLowerCase()) {
            instSigner = s;
            break;
        }
    }

    if (!instSigner) {
        console.log("Anna University wallet not in signer list. Using Account #0 to FORCE register if possible, or using impersonation if on localnode.");
        // If we can't find it, we might need the user to run it in the browser
        // OR we can try to find who added it.
    } else {
        console.log("Found Anna University signer. Registering coordinator...");
        const tx = await contract.connect(instSigner).addCoordinator(
            coordWallet,
            "Engineering",
            "Computer Science"
        );
        await tx.wait();
        console.log("✅ Coordinator successfully added for Anna University!");
    }
}

main().catch(console.error);
