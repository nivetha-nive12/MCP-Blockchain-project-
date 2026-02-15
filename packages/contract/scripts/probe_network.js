const { ethers } = require("ethers");

async function main() {
    const provider = new ethers.JsonRpcProvider("http://127.0.0.1:7545");
    try {
        const network = await provider.getNetwork();
        console.log("Connected to RPC locally...");
        console.log("Chain ID:", network.chainId.toString());

        const accounts = await provider.listAccounts();
        if (accounts.length > 0) {
            const balance = await provider.getBalance(accounts[1].address);
            console.log(`Account 1 (${accounts[1].address}) Balance: ${ethers.formatEther(balance)} ETH`);
        }
    } catch (e) {
        console.error("Error connecting to RPC:", e.message);
    }
}

main();
