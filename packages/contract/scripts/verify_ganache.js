const hre = require("hardhat");

async function main() {
    console.log("\n--- Checking Ganache Balances (Network: http://127.0.0.1:7545) ---\n");

    const addresses = [
        "0x0DFa1AD417Db48EF5C3846459E93f1898238215D", // NRA Admin (Account 0)
        "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502", // Anna University (Account 1)
        "0xBA9494c1C095C0546FD6866C86Eeab9378EcE6b1", // Udemy (Imported Account)
    ];

    // Try to get signer address if possible
    try {
        const [signer] = await hre.ethers.getSigners();
        if (!addresses.includes(signer.address)) {
            addresses.unshift(signer.address);
        }
    } catch (e) { }

    for (const address of addresses) {
        try {
            const balance = await hre.ethers.provider.getBalance(address);
            console.log(`Address: ${address}`);
            console.log(`Balance: ${hre.ethers.formatEther(balance)} ETH`);
            console.log("------------------------------------------");
        } catch (err) {
            console.error(`Error checking balance for ${address}:`, err.message);
        }
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
