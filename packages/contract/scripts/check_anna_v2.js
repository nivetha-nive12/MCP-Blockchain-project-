const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const address = "0x383F0F3c813DdcD68Eb645A3Ad761C8B91B70502";
    console.log(`Checking address: [${address}]`);

    try {
        const courses = await contract.getInstitutionCourses(address);
        console.log(`COUNT:${courses.length}`);
        for (let i = 0; i < courses.length; i++) {
            console.log(`C[${i}]: NAME:"${courses[i].name}" CREDITS:${courses[i].credits}`);
        }
    } catch (e) {
        console.log("EXEC_ERROR:", e.message);
    }
}

main().catch(console.error);
