const hre = require("hardhat");

async function main() {
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const addr = "0xee039b701202D6D77591f6dBe837122116A8253e";
    const contract = ABCSystem.attach(addr);

    console.log("START_CHECK");
    try {
        const nextId = await contract.nextCertificateId();
        console.log("NEXT_ID:" + nextId.toString());

        const [addrs, insts] = await contract.getAllInstitutions();
        console.log("INST_COUNT:" + insts.length);
        for (let i = 0; i < insts.length; i++) {
            console.log("INST:" + insts[i].name + ":" + insts[i].status);
        }
    } catch (e) {
        console.log("ERROR:" + e.message);
    }
    console.log("END_CHECK");
}

main().catch(console.error);
