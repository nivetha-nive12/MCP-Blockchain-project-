const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(artifact.address);

    const adminAddr = "0x0DFa1AD417Db48EF5C3846459E93f1898238215D"; // Hardhat Account #0
    const annaUni = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";
    const csCoord = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
    const civilCoord = "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";

    const signers = await hre.ethers.getSigners();
    const adminSigner = signers.find(s => s.address.toLowerCase() === adminAddr.toLowerCase());
    const annaSigner = signers.find(s => s.address.toLowerCase() === annaUni.toLowerCase());

    console.log("--- FULL SYSTEM RECONSTRUCTION ---");

    if (!adminSigner || !annaSigner) {
        console.error("Signers not found");
        return;
    }

    try {
        console.log("Force Registering Anna University via Admin...");
        await contract.connect(adminSigner).registerInstitution(
            annaUni,
            "Anna University",
            true,
            5000,
            "AU-2026",
            "admin@annauniv.edu"
        );
        console.log("✅ Anna University Registered & Approved");
    } catch (e) { console.log(e.message) }

    // 3. Setup Staff & Courses
    if (annaSigner) {
        console.log("Registering Courses...");
        const courses = [
            { name: "Operating Systems", credits: 3 },
            { name: "Engineering | Civil | Water Supply", credits: 2 },
            { name: "Engineering | Civil | Surveying", credits: 3 },
            { name: "Data Science", credits: 4 },
            { name: "Engineering Mechanics", credits: 3 }
        ];

        for (const c of courses) {
            try {
                await contract.connect(annaSigner).addCourse(c.name, c.credits);
                console.log(`✅ Course Added: ${c.name}`);
            } catch (e) { console.log(`- Course ${c.name}:`, e.message); }
        }

        console.log("Adding Coordinators...");
        try {
            await contract.connect(annaSigner).addCoordinator(csCoord, "Engineering", "Computer Science");
            console.log("✅ CS Coordinator Added.");
        } catch (e) { console.log("- CS Coord:", e.message); }

        try {
            await contract.connect(annaSigner).addCoordinator(civilCoord, "Engineering", "Civil");
            console.log("✅ Civil Coordinator Added.");
        } catch (e) { console.log("- Civil Coord:", e.message); }
    }

    console.log("--- RECONSTRUCTION COMPLETE ---");
}

main().catch(console.error);
