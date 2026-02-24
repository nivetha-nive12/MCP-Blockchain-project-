const hre = require("hardhat");

async function main() {
    const addresses = [
        "0xaf4996f745D8aD91788E3A364848C4dAc0970348", // Yesterday's contract
        "0xee039b701202D6D77591f6dBe837122116A8253e"  // Today's contract in contract.json
    ];

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");

    for (const addr of addresses) {
        console.log(`\n--- Checking Contract: ${addr} ---`);
        const contract = ABCSystem.attach(addr);
        try {
            const nextId = await contract.nextCertificateId();
            console.log("Next Cert ID:", nextId.toString());

            const certs = await contract.getAllCertificates();
            console.log("Certificate Count (getAllCertificates):", certs.length);

            const [addrs, insts] = await contract.getAllInstitutions();
            console.log("Registered Institutions:", insts.length);
            insts.forEach((inst, i) => {
                console.log(`  - ${inst.name} (${addrs[i]}) | Status: ${inst.status}`);
            });
        } catch (e) {
            console.log(`Error checking ${addr}:`, e.message);
        }
    }
}

main().catch(console.error);
