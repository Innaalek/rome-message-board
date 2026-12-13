# Rome Board

Message board on Rome Protocol. Every published message is an on-chain transaction.
Works on two networks (switch in the UI):
- Hadrian Testnet (chain ID 200010, free test USDC)
- Rubicon Mainnet (chain ID 7531, real USDC, cents per tx)

## 1. Deploy contracts

Same contract (contracts/RomeBoard.sol) is deployed on both networks.

### Hadrian (testnet, free)
1. Get test USDC (gas token), easiest route via Ethereum Sepolia:
   - faucet.circle.com → Ethereum Sepolia → 20 test USDC to your MetaMask address.
   - Bridge Sepolia → Hadrian: https://bridge-api.testnet.romeprotocol.xyz/?chain=200010
     (or open the Rome Bridge UI from rome.builders and pick Hadrian).
2. Add network to MetaMask: Name "Rome Hadrian Testnet",
   RPC https://hadrian.testnet.romeprotocol.xyz, Chain ID 200010, symbol USDC.
3. remix.ethereum.org → new file RomeBoard.sol → paste contract → compile 0.8.20+
   → Deploy tab → Injected Provider → MetaMask on Hadrian → Deploy.
4. Copy the contract address.

### Rubicon (mainnet, a few cents)
1. Make sure your MetaMask has the Rubicon network:
   RPC https://rubicon.mainnet.romeprotocol.xyz, Chain ID 7531, symbol USDC.
2. Bridge a few USDC to Rubicon via the mainnet bridge:
   https://bridge-api.mainnet.romeprotocol.xyz/?chain=7531
   Keep $2-3 USDC in the wallet, gas is paid in USDC.
3. Same Remix flow, MetaMask on Rubicon → Deploy → copy address.

## 2. Put addresses into the frontend

Open components/MessageBoard.jsx, top of the file:

    const CONTRACTS = {
      hadrian: "0x0000...000", // replace with your Hadrian address
      rubicon: "0x0000...000", // replace with your Rubicon address
    };

## 3. Run / deploy frontend

    npm install
    npm run dev        # local test
    # production: push to GitHub and import into Vercel (framework: Next.js)

## 4. Register in Arena

arena.mainnet.romeprotocol.xyz → register your app → fill name, one-line pitch,
description, website link, GitHub. Link both contract addresses if the form allows,
otherwise the Hadrian one. Then share the app link in your X posts.
