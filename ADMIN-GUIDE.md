# Admin Guide: Pre-Deploying Vault Implementations

This guide explains how to deploy vault implementations as an admin, saving all users 94% gas on vault deployments.

## Why Deploy as Admin?

### Without Admin Pre-Deployment
```
User 1: Deploys implementation + vault = 845k gas ($8-40)
User 2: Deploys vault proxy = 45k gas ($0.50-2)
User 3: Deploys vault proxy = 45k gas ($0.50-2)
```

**Problem**: First user pays 18x more gas than everyone else!

### With Admin Pre-Deployment
```
Admin:  Deploys implementation = 800k gas ($8-40) [one-time cost]
User 1: Deploys vault proxy = 45k gas ($0.50-2)
User 2: Deploys vault proxy = 45k gas ($0.50-2)
User 3: Deploys vault proxy = 45k gas ($0.50-2)
```

**Benefit**: All users get 94% gas savings immediately!

## How to Deploy as Admin

### Option 1: Using the Admin Panel (Recommended)

1. **Navigate to Admin Panel**
   - Go to http://localhost:3000/admin
   - Or click "🔧 Admin Panel" in the footer

2. **Connect Your Wallet**
   - Connect with your UP Browser Extension
   - Make sure you're on the correct network (Testnet or Mainnet)

3. **Deploy Implementation**
   - Click "Deploy Implementation"
   - Approve the transaction (~800k gas)
   - Wait for confirmation

4. **Verify Deployment**
   - Implementation address will be displayed
   - Status will show "✅ Implementation deployed"
   - Users can now deploy vaults for only ~45k gas!

### Option 2: Using Code

```typescript
import { deployImplementationOnly } from '@/utils/proxyDeployment';
import { BrowserProvider } from 'ethers';

const provider = new BrowserProvider(window.lukso);
const chainId = 4201; // or 42 for mainnet

const implementationAddress = await deployImplementationOnly(provider, chainId);
console.log('Implementation deployed at:', implementationAddress);
```

### Option 3: Set Pre-Deployed Address

If you deployed the implementation outside this app:

1. Go to Admin Panel
2. Scroll to "Set Implementation Manually"
3. Paste the implementation address (0x...)
4. Click "Set Implementation Address"

## What Gets Deployed

The implementation contract:
- **Contract**: LSP9Vault
- **Owner**: Zero address (0x0000...0000)
- **Purpose**: Shared logic for all vault proxies
- **Cost**: ~800,000 gas
- **Storage**: Empty (never used directly)

Each user then deploys:
- **Contract**: Minimal Proxy (EIP-1167)
- **Size**: 45 bytes
- **Owner**: User's Universal Profile
- **Purpose**: Delegates to implementation
- **Cost**: ~45,000 gas
- **Storage**: User's vault data

## Network-Specific Deployments

Implementations are **per-network**:
- Deploy once on Testnet (chain 4201)
- Deploy once on Mainnet (chain 42)

Users can deploy vaults on **any network** with an implementation.

## Verification

### Check Implementation Exists

```typescript
import { hasImplementation } from '@/utils/proxyDeployment';

const exists = hasImplementation(4201);
console.log('Implementation exists:', exists);
```

### Get Implementation Address

```typescript
import { getImplementationAddress } from '@/utils/proxyDeployment';

const address = getImplementationAddress(4201);
console.log('Implementation at:', address);
```

### Verify on Block Explorer

1. Copy implementation address from Admin Panel
2. Visit explorer:
   - Testnet: https://explorer.execution.testnet.lukso.network
   - Mainnet: https://explorer.execution.mainnet.lukso.network
3. Search for the address
4. Verify it's a LSP9Vault contract

## Managing Implementations

### Clear Implementation (Advanced)

If you need to deploy a new implementation (e.g., contract upgrade):

**Via Admin Panel:**
1. Click "Clear Implementation"
2. Confirm the action
3. Deploy new implementation

**Via Code:**
```typescript
import { clearImplementation } from '@/utils/proxyDeployment';

clearImplementation(4201); // Testnet
clearImplementation(42);   // Mainnet
```

**⚠️ Warning**: Clearing removes the cached address. Existing vaults continue working but use the old implementation. New vaults will deploy a new implementation.

### Update Implementation (NOT Supported)

This app uses **immutable proxies** (EIP-1167):
- ✅ Gas efficient (~45k per vault)
- ✅ Simple and secure
- ❌ Cannot upgrade implementation

If you need upgradeable vaults, consider EIP-1967 transparent proxies (higher gas cost).

## Storage Location

Implementation addresses are stored in **localStorage**:

```javascript
// Storage keys
localStorage.getItem('vault-implementation-42');    // Mainnet
localStorage.getItem('vault-implementation-4201');  // Testnet
```

**Important**: Users must visit the app at least once for their browser to cache the implementation. The app automatically detects and uses the implementation on first visit.

## Cost Analysis

### Admin Deployment Costs

| Network | Gas Price | Implementation Cost |
|---------|-----------|---------------------|
| Testnet | 1 Gwei | $0.02 |
| Testnet | 10 Gwei | $0.20 |
| Mainnet | 1 Gwei | $0.24 (100 LYX = $300) |
| Mainnet | 10 Gwei | $2.40 |

### User Savings (per vault)

| Scenario | Without Admin | With Admin | Savings |
|----------|---------------|------------|---------|
| 1st user | 845k gas | 45k gas | 800k (94%) |
| 2nd user | 45k gas | 45k gas | 0 |
| 10th user | 45k gas | 45k gas | 0 |

**Break-even**: Admin cost recovered after 1-2 users!

## Best Practices

### 1. Deploy on Testnet First
Always test on LUKSO Testnet before deploying to Mainnet:
```bash
# Test on Testnet
1. Switch to Testnet in UP Browser Extension
2. Deploy implementation via Admin Panel
3. Have test users deploy vaults
4. Verify everything works

# Then deploy on Mainnet
1. Switch to Mainnet
2. Deploy implementation
3. Share with real users
```

### 2. Announce to Users
After deploying, let users know:
```
🎉 Vault deployments now cost only ~45k gas!

The vault implementation has been pre-deployed.
Deploy your vault now and save 94% on gas!
```

### 3. Monitor Usage
Check vault deployments:
- View all vaults in Section 3
- Check block explorer for proxy deployments
- Verify gas costs in transaction receipts

### 4. Document Implementation Address
Save the implementation address externally:
```json
{
  "network": "LUKSO Mainnet",
  "chainId": 42,
  "implementationAddress": "0x...",
  "deployedBy": "admin@example.com",
  "deployedAt": "2024-01-15T10:30:00Z",
  "txHash": "0x..."
}
```

## Security Considerations

### Admin Responsibilities

✅ **Do**:
- Deploy implementations on fresh networks
- Verify contract code before sharing address
- Test on Testnet first
- Document deployment details
- Monitor for issues

❌ **Don't**:
- Deploy untrusted implementation contracts
- Share unverified addresses
- Deploy on wrong networks
- Clear implementations without reason

### Implementation Security

The implementation contract:
- ✅ Is deployed with zero address owner
- ✅ Cannot access proxy storage
- ✅ Is immutable after deployment
- ✅ Uses battle-tested EIP-1167 standard

Each proxy:
- ✅ Has isolated storage
- ✅ Cannot affect other proxies
- ✅ Is owned by user's UP
- ✅ Delegates calls to implementation

## Troubleshooting

### "Implementation already deployed"

**Cause**: Implementation exists for this network

**Solution**:
- Check Admin Panel to see existing implementation
- If you need to redeploy, clear the implementation first
- Consider if you really need a new implementation

### "Transaction failed"

**Possible causes**:
1. Insufficient LYX for gas
2. Wrong network selected
3. Browser Extension not connected
4. Network congestion

**Solutions**:
- Check your LYX balance
- Verify correct network in Extension
- Reconnect wallet
- Try again with higher gas price

### Users not seeing implementation

**Cause**: Implementation cached in localStorage per-user

**Solution**:
- Users must visit the app to cache it
- Or provide implementation address to set manually
- Implementation is detected automatically on page load

### Want to upgrade implementation

**Not possible** with EIP-1167 minimal proxies.

**Options**:
1. Deploy new implementation (existing vaults keep old one)
2. Use EIP-1967 transparent proxy pattern (higher gas)
3. Deploy factory contract for new vaults

## FAQ

### Q: Do I need to deploy on every network?
**A**: Yes, each network (Testnet, Mainnet) needs its own implementation.

### Q: Can users deploy without admin implementation?
**A**: Yes! The first user will automatically deploy the implementation. Admin deployment is optional but recommended.

### Q: What if I deploy wrong implementation?
**A**: Clear it in Admin Panel and redeploy. Existing proxies continue using the old implementation.

### Q: How many vaults can use one implementation?
**A**: Unlimited! One implementation serves infinite proxies.

### Q: Does implementation store user data?
**A**: No! Each proxy has isolated storage. Implementation only has logic.

### Q: Can implementation be upgraded?
**A**: No, EIP-1167 proxies are immutable by design.

## Resources

- [EIP-1167: Minimal Proxy Contract](https://eips.ethereum.org/EIPS/eip-1167)
- [PROXY-PATTERN.md](./PROXY-PATTERN.md) - Technical details
- [LSP9 Vault Standard](https://docs.lukso.tech/standards/universal-profile/lsp9-vault/)
- [OpenZeppelin Clones](https://docs.openzeppelin.com/contracts/4.x/api/proxy#Clones)

## Summary

✅ **Admin deploys implementation** → All users save 94% gas
✅ **One-time cost** → ~800k gas per network
✅ **Break-even** → After 1-2 users
✅ **Simple process** → Use Admin Panel
✅ **Per-network** → Deploy on Testnet & Mainnet separately

Pre-deploying implementations is the most user-friendly way to enable cheap vault deployments for everyone!
