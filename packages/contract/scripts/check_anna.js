const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const address = "0x383F0F3c813DdcD68Eb645A3Ad761C8B91B70502";
    console.log("Checking courses for Anna Uni at", address);

    try {
        const courses = await contract.getInstitutionCourses(address);
        console.log(`Found ${courses.length} courses:`);
        courses.forEach(c => {
            console.log(`- ID:${c.id} | Name:"${c.name}" | Credits:${c.credits}`);
        });
    } catch (e) {
        console.log("Error:", e.message);
    }
}

main().catch(console.error);
