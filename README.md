# LUKSO Vault Deployer

A minimal standalone frontend for deploying LSP9 Vaults from a LUKSO Universal Profile.

## Features

- **Single Page Application**: All functionality on one page with real-time updates
- **Network Switching**: Easily switch between LUKSO Mainnet and Testnet
- **Section 1**: Check and grant controller permissions
- **Section 2**: Deploy new LSP9 Vaults
- **Section 3**: View all your deployed vaults

## Prerequisites

1. **UP Browser Extension** - Install from [Chrome Web Store](https://chromewebstore.google.com/detail/universal-profiles/abpickdkkbnbcoepogfhkhennhfhehfn)
2. **Node.js** - Version 18 or higher
3. **A Universal Profile** - Create one at [universal.page](https://universal.page) if you don't have one
4. **LYX/LYXt** - You'll need some test LYX for transactions (use [LUKSO Testnet Faucet](https://faucet.testnet.lukso.network/))

## Installation

```bash
# Install dependencies
npm install
```

## Development

```bash
# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### 1. Connect Your UP Browser Extension

Click "Connect UP Browser Extension" and sign the message to authenticate.

**Note**: You can switch between LUKSO Mainnet and Testnet using the network selector in the footer.

### 2. Check & Grant Permissions

The app will automatically check if your UP Browser Extension controller has the required permissions:
- `DEPLOY` - Deploy new vault contracts
- `SUPER_SETDATA` - Register vaults in your UP's LSP10 array
- `ADDUNIVERSALRECEIVERDELEGATE` - Enable advanced token forwarding features (optional)
- `CHANGEUNIVERSALRECEIVERDELEGATE` - Update token forwarding logic (optional)

If permissions are missing, click "Grant Permissions" to add them.

**📚 Want to understand why each permission is needed?** See [PERMISSIONS.md](./PERMISSIONS.md) for a detailed explanation.

### 3. Deploy a Vault

Once permissions are granted, click "Deploy New Vault" to:
1. Deploy a new LSP9 Vault contract (owned by your UP)
2. Automatically register it in your UP's `LSP10Vaults[]` array

The vault list will automatically refresh after deployment.

### 4. View Your Vaults

All your deployed vaults are listed in Section 3, with links to view them on the block explorer.

## Project Structure

```
vault-deployment-example/
├── app/
│   ├── layout.tsx          # Root layout with WalletProvider
│   └── page.tsx             # Main page with wallet connection UI
├── components/
│   └── VaultDeployer.tsx    # Main component with 3 sections
├── contexts/
│   └── WalletProvider.tsx   # Wallet connection context
├── utils/
│   ├── permissions.ts       # Permission checking/granting
│   ├── vaultDeployment.ts   # Vault deployment logic
│   └── vaultRegistry.ts     # Vault registration & fetching
├── constants/
│   ├── networks.ts          # LUKSO network configs
│   └── permissions.ts       # Permission definitions
└── types/
    └── window.d.ts          # TypeScript declarations
```

## How It Works

### Vault Deployment Flow

1. **Connect Wallet**: Uses `window.lukso` (UP Browser Extension) to connect
2. **Check Permissions**: Verifies controller has `ADDUNIVERSALRECEIVERDELEGATE` and `CHANGEUNIVERSALRECEIVERDELEGATE`
3. **Grant Permissions** (if needed): Uses `setDataBatch` to update controller permissions
4. **Deploy Vault**: Uses `LSP9Vault__factory.deploy(upAddress)` to deploy a new vault
5. **Register Vault**: Adds vault to `LSP10Vaults[]` array on the UP
6. **Display Vaults**: Reads `LSP10Vaults[]` to show all registered vaults

### Real-Time Updates

- After granting permissions → auto-checks permissions again
- After deploying vault → auto-refreshes vault list
- After switching accounts → prompts for re-authentication and refreshes all data
- After switching networks → page reloads to ensure fresh state
- All sections update automatically when transactions complete

## Networks Supported

- **LUKSO Mainnet** (Chain ID: 42)
- **LUKSO Testnet** (Chain ID: 4201)

The app automatically detects which network you're connected to via the UP Browser Extension. You can easily switch networks using the network selector buttons in the footer:
- Click **Testnet** to switch to LUKSO Testnet
- Click **Mainnet** to switch to LUKSO Mainnet

The active network is highlighted in blue with a ● indicator.

## Tech Stack

- Next.js 14
- TypeScript
- Ethers.js v6
- @lukso/lsp-smart-contracts
- @erc725/erc725.js
- @lukso/lsp-utils

## Troubleshooting

### "UP Browser Extension not found"
Make sure you have the UP Browser Extension installed and enabled.

### "Missing permissions"
Click the "Grant Permissions" button in Section 1 and approve the transaction.

### "Transaction failed"
- Make sure you have enough LYX/LYXt for gas fees
- Check that you're on the correct network (Mainnet or Testnet)
- Verify your UP Browser Extension is unlocked

### Vaults not showing
Click the "Refresh Vaults" button to manually reload the vault list.

### Account or Network Changes
- **Account Change**: When you switch accounts in the UP Browser Extension, you'll be prompted to sign again to authenticate the new account. All data will refresh automatically.
- **Network Change**: When you switch networks (e.g., from Testnet to Mainnet), the page will reload automatically to ensure fresh state and prevent stale data issues.

## Resources

- [PERMISSIONS.md](./PERMISSIONS.md) - Detailed explanation of required permissions
- [LUKSO Documentation](https://docs.lukso.tech/)
- [LSP6 KeyManager (Permissions)](https://docs.lukso.tech/standards/universal-profile/lsp6-key-manager/)
- [LSP9 Vault Standard](https://docs.lukso.tech/standards/universal-profile/lsp9-vault/)
- [LSP10 Received Vaults](https://docs.lukso.tech/standards/universal-profile/lsp10-received-vaults/)
- [UP Browser Extension](https://chromewebstore.google.com/detail/universal-profiles/abpickdkkbnbcoepogfhkhennhfhehfn)

## License

MIT
