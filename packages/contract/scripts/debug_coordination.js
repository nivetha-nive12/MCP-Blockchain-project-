const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const coordWallet = "0x8cA24e2AD06e098292E1446553E4F2882d18289c"; // From console log
    const certId = 1;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const coord = await contract.coordinators(coordWallet);
    console.log("Coordinator Info:");
    console.log("- Active:", coord.isActive);
    console.log("- Domain:", coord.assignedDomain);
    console.log("- Branch:", coord.assignedBranch);

    const cert = await contract.certificates(certId);
    console.log("\nCertificate Info:");
    console.log("- ID:", cert.id.toString());
    console.log("- Domain:", cert.domain);
    console.log("- Branch:", cert.branch);
    console.log("- Status:", cert.status.toString()); // 0=Pending, 1=Verified, 2=Rejected, 3=Credited
}

main().catch(console.error);
