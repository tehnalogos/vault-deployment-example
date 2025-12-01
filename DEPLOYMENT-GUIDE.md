# Shared Implementation Deployment Guide

This guide explains how to deploy a shared LSP9Vault implementation that ALL users on a network can use.

## Why Share the Implementation?

The proxy pattern saves ~94% gas, but only if everyone uses the SAME implementation contract:

- ❌ **Without shared implementation**: Each user deploys their own implementation (~800k gas each)
- ✅ **With shared implementation**: One person deploys it once, everyone else just deploys proxies (~45k gas)

## Deployment Process

### Step 1: Deploy the Implementation

The **first user** to use this app on a network will deploy the implementation automatically. The console will show:

```
✅ Implementation deployed at: 0x1234...5678
📋 To share with others, add to constants/networks.ts:
   vaultImplementation: '0x1234...5678'
```

**Save this address!** This is the implementation that should be shared with all users.

### Step 2: Add to Network Config

Update `constants/networks.ts` with the deployed implementation address:

#### For Mainnet (Chain ID 42):
```typescript
42: {
  name: 'LUKSO Mainnet',
  chainId: 42,
  rpcUrl: 'https://42.rpc.thirdweb.com',
  // ... other config
  vaultImplementation: '0x1234...5678', // ← Add deployed address here
},
```

#### For Testnet (Chain ID 4201):
```typescript
4201: {
  name: 'LUKSO Testnet',
  chainId: 4201,
  rpcUrl: 'https://4201.rpc.thirdweb.com',
  // ... other config
  vaultImplementation: '0xabcd...efgh', // ← Add deployed address here
},
```

### Step 3: Commit and Share

Once the implementation address is in the config:
1. Commit the changes to your repository
2. All users who pull the latest code will use the shared implementation
3. Everyone saves ~94% gas on every vault deployment!

## Pre-Deploying Implementations (Recommended)

For production apps, you should pre-deploy implementations before users start using the app:

### Using the App

1. Open the app on the target network
2. Connect your wallet
3. Click "Deploy New Vault"
4. The implementation will be deployed
5. Copy the address from the console
6. Add it to `constants/networks.ts`

### Using a Script (Advanced)

Create a deployment script:

```typescript
import { luksoTypechain } from '@lukso/lsp-utils';
import { ethers } from 'ethers';

async function deployImplementation() {
  const provider = new ethers.JsonRpcProvider('https://42.rpc.thirdweb.com');
  const signer = new ethers.Wallet(process.env.PRIVATE_KEY!, provider);

  const factory = new luksoTypechain.LSP9Vault__factory(signer);
  const implementation = await factory.deploy(
    '0x0000000000000000000000000000000000000000'
  );

  await implementation.waitForDeployment();
  const address = await implementation.getAddress();

  console.log('Implementation deployed at:', address);
  return address;
}

deployImplementation();
```

## Verifying the Implementation

After adding the implementation address to the config, verify it's being used:

1. Open the browser console
2. Deploy a vault
3. Look for: `Using pre-deployed shared implementation: 0x...`
4. You should see: `✅ Using shared implementation (all users benefit!)`

## Security Considerations

### Is It Safe to Share an Implementation?

**Yes!** Each proxy has isolated storage:
- ✅ Vault 1 cannot access Vault 2's assets
- ✅ Each vault has its own owner
- ✅ Implementation has no access to proxy storage

### Who Should Deploy the Implementation?

Anyone can deploy it, but typically:
- **Development**: First developer to test the app
- **Production**: Project maintainer or team

### Can the Implementation Be Changed?

**No!** Once a proxy is deployed:
- The implementation address is hardcoded in the proxy bytecode
- It cannot be changed (immutable)
- To use a different implementation, deploy new proxies

## Example: Deploying for Both Networks

### 1. Deploy on Testnet

```bash
# Switch to testnet in UP Browser Extension
# Deploy a vault
# Console shows: Implementation deployed at: 0xtest...1234
```

Update `constants/networks.ts`:
```typescript
4201: {
  // ...
  vaultImplementation: '0xtest...1234',
},
```

### 2. Deploy on Mainnet

```bash
# Switch to mainnet in UP Browser Extension
# Deploy a vault
# Console shows: Implementation deployed at: 0xmain...5678
```

Update `constants/networks.ts`:
```typescript
42: {
  // ...
  vaultImplementation: '0xmain...5678',
},
```

### 3. Commit and Deploy

```bash
git add constants/networks.ts
git commit -m "Add shared vault implementations for mainnet and testnet"
git push

# Deploy your app
npm run build
# Deploy to production
```

Now ALL users on both networks will use the shared implementations!

## Troubleshooting

### Users Are Still Deploying Their Own Implementations

**Cause**: They're using an old version of the code without the implementation addresses.

**Solution**:
1. Ensure `constants/networks.ts` has the correct addresses
2. Users need to pull the latest code or refresh the deployed app
3. Clear browser cache if needed

### How Do I Check If Implementation Is Shared?

Look at the browser console when deploying:
- ✅ Shared: `Using pre-deployed shared implementation`
- ❌ Not shared: `Using cached implementation from localStorage`
- ⚠️ New: `Deploying new LSP9Vault implementation...`

### Can I Change the Implementation Later?

**For existing proxies**: No, they're immutable

**For new proxies**: Yes, by:
1. Deploying a new implementation
2. Updating the address in `constants/networks.ts`
3. New proxies will use the new implementation
4. Old proxies will continue using the old implementation

## Cost Comparison

### Without Shared Implementation

Each user deploys their own:
- User 1: 845k gas
- User 2: 845k gas
- User 3: 845k gas
- **Total**: 2.535M gas

### With Shared Implementation

One person deploys, others reuse:
- User 1: 845k gas (deploys implementation)
- User 2: 45k gas (proxy only)
- User 3: 45k gas (proxy only)
- **Total**: 935k gas (63% savings!)

**The more users, the more everyone saves!**

## Summary

1. ✅ First user deploys implementation automatically
2. ✅ Copy the address from console
3. ✅ Add to `constants/networks.ts`
4. ✅ Commit and deploy
5. ✅ All users save 94% gas!

**Key Principle**: Implementation is deployed ONCE PER NETWORK, shared by ALL USERS.
