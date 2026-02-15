const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    console.log("Connecting to ABCSystem contract at:", contractAddress);

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");

    // Use the official NRA Admin account (Account index 9 in Ganache 0xADa...)
    const signers = await hre.ethers.getSigners();
    const admin = signers.find(s => s.address.toLowerCase() === "0xADa43d3261155b3BB9e1950F9F5c4aeB1CBC127F".toLowerCase()) || signers[0];

    const contract = ABCSystem.connect(admin).attach(contractAddress);
    console.log("Using Admin Signer:", admin.address);

    const institutions = [
        {
            name: "Anna University",
            address: "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502",
            degree: true,
            students: 1,
            email: "admin@annauniv.edu",
            regId: "AU-2024-REG-001",
            courses: [
                { name: "Computer Science & Engineering", credits: 4 },
                { name: "Electronics & Communication", credits: 4 },
                { name: "Information Technology", credits: 4 },
                { name: "Mechanical Engineering", credits: 4 },
                { name: "Civil Engineering", credits: 4 },
                { name: "Electrical & Electronics", credits: 4 },
                { name: "Biotechnology", credits: 3 },
                { name: "Artificial Intelligence", credits: 4 }
            ]
        },
        {
            name: "Udemy",
            address: "0xba9494c1c095c0546fd6866c86eeab9378ece6b1",
            degree: false,
            students: 1,
            email: "partner-ops@udemy.com",
            regId: "UDM-GLOB-0992",
            courses: [
                { name: "Mastering React 19", credits: 2 },
                { name: "Fullstack Solidity Development", credits: 3 },
                { name: "Web3.js & Ethers.js Mastery", credits: 2 },
                { name: "System Design Essentials", credits: 3 },
                { name: "Python for Data Science", credits: 2 }
            ]
        },
        {
            name: "Coursera",
            address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // Account 1
            degree: false,
            students: 0,
            email: "compliance@coursera.org",
            regId: "COUR-REG-991",
            courses: [],
            isPending: true
        }
    ];

    console.log("\n--- Syncing Academic Registry ---");

    for (const inst of institutions) {
        try {
            console.log(`\nProcessing ${inst.name}...`);

            if (inst.isPending) {
                console.log(`🚀 Submitting ${inst.name} as Pending Application...`);
                const appSigner = signers.find(s => s.address.toLowerCase() === inst.address.toLowerCase());
                if (appSigner) {
                    const appContract = ABCSystem.connect(appSigner).attach(contractAddress);
                    const tx = await appContract.applyForRegistration(
                        inst.name,
                        inst.degree,
                        inst.regId,
                        inst.email,
                        inst.students
                    );
                    await tx.wait();
                    console.log(`✅ Application submitted.`);
                }
            } else {
                console.log(`🚀 Updating ${inst.name} Registry (Approved)...`);
                const txReg = await contract.registerInstitution(
                    inst.address,
                    inst.name,
                    inst.degree,
                    inst.students,
                    inst.regId,
                    inst.email
                );
                await txReg.wait();
                console.log(`✅ Registry metadata synchronized.`);

                // Sync Course Catalog
                const instSigner = signers.find(s => s.address.toLowerCase() === inst.address.toLowerCase());
                if (instSigner) {
                    const instContract = ABCSystem.connect(instSigner).attach(contractAddress);
                    const existingCourses = await contract.getInstitutionCourses(inst.address);
                    const existingNames = existingCourses.map(c => c.name);

                    for (const course of inst.courses) {
                        if (!existingNames.includes(course.name)) {
                            console.log(`   + Adding Missing Course: ${course.name}`);
                            const tx = await instContract.addCourse(course.name, course.credits);
                            await tx.wait();
                        }
                    }
                    const updated = await contract.institutions(inst.address);
                    console.log(`📊 Final Course Count: ${updated.courseCount}`);
                }
            }
        } catch (err) {
            console.error(`❌ Sync Error for ${inst.name}:`, err.message);
        }
    }

    console.log("\n--- Registry Optimization Complete ---");
}

main().catch(console.error);
