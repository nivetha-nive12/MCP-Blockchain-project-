const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(artifact.address);

    const annaUni = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";
    const csCoord = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
    const civilCoord = "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";

    const signers = await hre.ethers.getSigners();
    const annaSigner = signers.find(s => s.address.toLowerCase() === annaUni.toLowerCase());

    if (!annaSigner) {
        console.error("Anna signer not found! Ensure Ganache is running with the correct mnemonic.");
        return;
    }

    console.log("Setting up coordinators and courses for Anna University...");

    try {
        console.log("Adding Operating Systems...");
        await contract.connect(annaSigner).addCourse("Operating Systems", 3);
        console.log("Adding Water Supply and Waste Water Engineering...");
        await contract.connect(annaSigner).addCourse("Water Supply and Waste Water Engineering", 3);
        console.log("Adding Data Science...");
        await contract.connect(annaSigner).addCourse("Data Science", 3);
        console.log("Adding Surveying and Levelling...");
        await contract.connect(annaSigner).addCourse("Surveying and Levelling", 2);
        console.log("Adding TOC...");
        await contract.connect(annaSigner).addCourse("TOC", 4);
    } catch (e) { console.log("- Course error:", e.message); }

    try {
        console.log("Adding CS Coordinator...");
        await contract.connect(annaSigner).addCoordinator(csCoord, "Engineering", "Computer Science");
        console.log("Adding Civil Coordinator...");
        await contract.connect(annaSigner).addCoordinator(civilCoord, "Engineering", "Civil");
    } catch (e) { console.log("- Coordinator error:", e.message); }

    console.log("Done setting up.");
}
main().catch(console.error);
