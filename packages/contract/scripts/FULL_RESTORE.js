const hre = require("hardhat");

async function main() {
    // Current Contract Address
    const contractAddress = "0xee039b701202D6D77591f6dBe837122116A8253e";

    // Key Addresses
    const adminAddr = "0xADa43d3261155b3BB9e1950F9F5c4aeB1CBC127F";
    const annaUni = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";
    const csCoord = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
    const civilCoord = "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const signers = await hre.ethers.getSigners();
    const adminSigner = signers.find(s => s.address.toLowerCase() === adminAddr.toLowerCase());
    const annaSigner = signers.find(s => s.address.toLowerCase() === annaUni.toLowerCase());

    console.log("--- FULL SYSTEM RECONSTRUCTION ---");

    // 1. Anna Uni Apply
    if (annaSigner) {
        console.log("Anna University applying...");
        try {
            await contract.connect(annaSigner).applyForRegistration(
                "Anna University",
                true,
                "AU-2026",
                "admin@annauniv.edu",
                5000
            );
            console.log("✅ Anna University Applied.");
        } catch (e) { console.log("- Anna Apply:", e.message); }
    }

    // 2. NRA Approve
    if (adminSigner) {
        console.log("NRA Approving Anna University...");
        try {
            await contract.connect(adminSigner).reviewInstitution(annaUni, 1, ""); // 1 = Approved
            console.log("✅ Anna University Approved.");
        } catch (e) { console.log("- NRA Review:", e.message); }
    }

    // 3. Setup Staff & Courses
    if (annaSigner) {
        console.log("Registering Courses...");
        const courses = [
            { name: "Operating Systems", credits: 3 },
            { name: "Water Supply and Waste Water Engineering", credits: 3 },
            { name: "Data Science", credits: 3 },
            { name: "Surveying and Levelling", credits: 2 },
            { name: "TOC", credits: 4 }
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
