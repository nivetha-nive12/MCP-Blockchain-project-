# Using Ganache with ABC DApp

Quick steps to use Ganache as your local blockchain for this project.

1. Install Ganache (optional GUI) or use the CLI with npx:
   - GUI: https://www.trufflesuite.com/ganache
   - CLI: npx ganache (or npx ganache-cli -p 7545)

2. Start Ganache and note the RPC URL (usually http://127.0.0.1:7545) and Chain ID (usually 5777).

3. Configure MetaMask:
   - Open MetaMask → Settings → Networks → Add Network
   - RPC URL: http://127.0.0.1:7545
   - Chain ID: 5777
   - Network Name: Ganache (or any name you choose)
   - Save and switch MetaMask to this network.

4. Deploy contracts to Ganache:
   - If you are using Hardhat's `localhost` network, run from project root:
     - `npx hardhat run scripts/deploy.js --network localhost`
   - If you configured a `ganache` network in `hardhat.config.js` use that name instead:
     - `npx hardhat run scripts/deploy.js --network ganache`

5. The deploy script writes the deployed contract address into `packages/client/.env.development` as:

   VITE_CONTRACT_ADDRESS=0xYourContractAddress

   Start the frontend (Vite) after deployment so it can read the env file:
   - cd packages/client && npm run dev

6. Connect MetaMask to the Ganache account (import one of the private keys from Ganache into MetaMask or use the 'Connect' button in the app and approve the connection).

7. If you need to revoke permissions for the site in MetaMask, open MetaMask → Connected sites and remove this site.

---

If you prefer to use the Hardhat node instead of Ganache, the `run-project.bat` will start a Hardhat node and deploy automatically. Both approaches are supported, but make sure MetaMask is connected to the same network you deployed to.
