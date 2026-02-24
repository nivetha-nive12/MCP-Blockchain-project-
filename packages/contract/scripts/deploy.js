/*
 * Deployment script
 *
 * Notes for using Ganache (local Ethereum simulator):
 * 1. Start Ganache (GUI) or run `npx ganache` or `npx ganache-cli -p 7545` to start a local chain (default RPC http://127.0.0.1:7545, chainId 5777).
 * 2. In MetaMask, add a Custom RPC with URL http://127.0.0.1:7545 and Chain ID 5777, then switch to that network.
 * 3. Run this script with `npx hardhat run scripts/deploy.js --network localhost` (or configure a `ganache` network in `hardhat.config.js` and use that name).
 * 4. The script will save the deployed contract address to `packages/client/.env.development` so the frontend can pick it up.
 */

const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    console.log(`Deploying to network: ${hre.network.name}`);

    const [deployer] = await hre.ethers.getSigners();
    console.log(`Using deployer: ${deployer.address}`);
    try {
        const bal = await deployer.getBalance();
        console.log(`Deployer balance: ${hre.ethers.formatEther(bal)} ETH`);
    } catch (e) {
        // Some providers don't support getBalance on the signer returned; ignore
    }

    const abcSystem = await hre.ethers.deployContract("ABCSystem");

    await abcSystem.waitForDeployment();

    const address = abcSystem.target;
    console.log(`ABCSystem deployed to ${address}`);

    // Transfer Admin Rights - DISABLED FOR LOCAL DEV SIMPLICITY
    // const NEW_ADMIN = "0xADa43d3261155b3BB9e1950F9F5c4aeB1CBC127F";
    // console.log(`Transferring NRA Admin rights to: ${NEW_ADMIN}...`);

    // try {
    //     const tx1 = await abcSystem.transferNraAdmin(NEW_ADMIN);
    //     await tx1.wait();
    //     const tx2 = await abcSystem.transferAbcAdmin(NEW_ADMIN);
    //     await tx2.wait();
    //     console.log("✅ Admin rights successfully transferred to the new account!");
    // } catch (err) {
    //     console.warn("Could not transfer admin rights - you may need to do this manually if not using Account #1 for deployment.");
    // }

    // Also write a small JSON artifact into the frontend for easy import
    const frontendJsonPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = {
        name: 'ABCSystem',
        address,
        abi: JSON.parse(abcSystem.interface.formatJson()),
        network: hre.network.name,
        chainId: hre.network.config && hre.network.config.chainId ? hre.network.config.chainId : null,
        deployedAt: new Date().toISOString(),
    }
    try {
        fs.writeFileSync(frontendJsonPath, JSON.stringify(artifact, null, 2), 'utf8');
        console.log(`Wrote contract JSON to ${frontendJsonPath}`);
    } catch (err) {
        console.warn(`Failed to write contract JSON to frontend: ${err.message}`);
    }

    // Save to client .env (Vite requires VITE_ prefix to expose env to frontend)
    const clientEnvPath = path.join(__dirname, '..', '..', 'client', '.env.development');
    try {
        let envContent = '';
        if (fs.existsSync(clientEnvPath)) {
            envContent = fs.readFileSync(clientEnvPath, 'utf8');
            if (/^VITE_CONTRACT_ADDRESS=.*$/m.test(envContent)) {
                envContent = envContent.replace(/^VITE_CONTRACT_ADDRESS=.*$/m, `VITE_CONTRACT_ADDRESS=${address}`);
            } else {
                // append preserving existing content
                envContent = envContent.trim() + `\nVITE_CONTRACT_ADDRESS=${address}\n`;
            }
        } else {
            envContent = `VITE_CONTRACT_ADDRESS=${address}\n`;
        }
        fs.writeFileSync(clientEnvPath, envContent, 'utf8');
        console.log(`Saved contract address to ${clientEnvPath}`);
        console.log('Note: If the frontend dev server (Vite) is already running you may need to restart it to pick up the new env variable.');
    } catch (err) {
        console.warn(`Failed to write contract address to client .env: ${err.message}`);
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
