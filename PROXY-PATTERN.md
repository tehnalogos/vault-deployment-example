# Proxy Pattern for Gas-Efficient Vault Deployment

This app uses the **EIP-1167 Minimal Proxy** pattern to dramatically reduce gas costs for vault deployments.

## The Problem

Deploying a full LSP9Vault contract costs approximately **800,000 gas** per deployment. If you want to deploy multiple vaults, the costs add up quickly:

- 1 vault: ~800k gas (~$8-40 depending on gas prices)
- 10 vaults: ~8M gas (~$80-400)
- 100 vaults: ~80M gas (~$800-4,000)

## The Solution: Proxy Pattern

Instead of deploying a full contract each time, we use a **proxy pattern**:

1. **Deploy the implementation once** (~800k gas)
2. **Deploy minimal proxies** for each vault (~45k gas each)

### Gas Savings

| Deployment | Traditional | With Proxies | Savings |
|------------|-------------|--------------|---------|
| 1st vault | 800k gas | 845k gas (impl + proxy) | -45k |
| 2nd vault | 1.6M total | 890k total | **710k (44%)** |
| 10th vault | 8M total | 1.25M total | **6.75M (84%)** |
| 100th vault | 80M total | 5.35M total | **74.65M (93%)** |

**After the first vault, you save ~94% gas on every deployment!**

## How It Works

### EIP-1167 Minimal Proxy

The minimal proxy is a tiny contract (only 45 bytes) that does one thing: **delegate all calls to the implementation**.

**Key Principle**: ONE implementation per network, shared by ALL users!

```
┌────────────────┐
│   User 1       │
│   Proxy 1      │ ──┐
│  (45 bytes)    │   │
└────────────────┘   │
                     │
┌────────────────┐   │    ┌─────────────────────────┐
│   User 2       │   │    │   SHARED Implementation │
│   Proxy 2      │   ├───▶│      (LSP9Vault)        │
│  (45 bytes)    │   │    │  Deployed ONCE by any   │
└────────────────┘   │    │  user, reused by ALL    │
                     │    └─────────────────────────┘
┌────────────────┐   │
│   User 3       │   │
│   Proxy 3      │ ──┘
│  (45 bytes)    │
└────────────────┘

All users on the network use the SAME implementation!
```

### Proxy Bytecode

The minimal proxy bytecode is standardized (EIP-1167):

```
0x3d602d80600a3d3981f3363d3d373d3d3d363d73 [implementation address] 5af43d82803e903d91602b57fd5bf3
```

This tiny contract:
1. Copies calldata from the caller
2. Delegates the call to the implementation
3. Returns the result to the caller

### Deployment Flow

#### First User on Network (Deploys Implementation)
```
1. Check network config for shared implementation
   └─▶ Not found (first deployment on network)

2. Deploy LSP9Vault implementation with zero address as owner
   └─▶ ~800,000 gas
   └─▶ Address added to constants/networks.ts (shared)
   └─▶ Also cached in localStorage (fallback)

3. Deploy minimal proxy pointing to implementation
   └─▶ ~45,000 gas

4. Initialize proxy with actual owner (your UP address)
   └─▶ ~30,000 gas (part of deployment)

Total: ~845,000 gas

⚠️ Implementation address should be added to network config
   so all other users can reuse it!
```

#### All Other Users (Reuse Shared Implementation)
```
1. Check network config for shared implementation
   └─▶ Found! Use shared implementation address
   └─▶ 0 gas (everyone uses the same address)

2. Deploy minimal proxy pointing to shared implementation
   └─▶ ~45,000 gas

3. Initialize proxy with actual owner
   └─▶ ~30,000 gas (part of deployment)

Total: ~45,000 gas (94% savings!)

✅ Using shared implementation benefits EVERYONE!
```

## Code Implementation

### proxyDeployment.ts

```typescript
// EIP-1167 bytecode template
const MINIMAL_PROXY_BYTECODE = '0x3d602d80600a3d3981f3363d3d373d3d3d363d73';
const MINIMAL_PROXY_SUFFIX = '0x5af43d82803e903d91602b57fd5bf3';

// Deploy proxy
const proxyBytecode =
  MINIMAL_PROXY_BYTECODE +
  implementationAddress.slice(2) +
  MINIMAL_PROXY_SUFFIX;

const tx = await signer.sendTransaction({ data: proxyBytecode });
```

### Shared Implementation Strategy

Implementations are shared across ALL users using a three-tier approach:

#### Tier 1: Network Config (Recommended - Truly Shared)
```typescript
// constants/networks.ts
export const NETWORKS = {
  42: {
    vaultImplementation: '0x1234...5678', // ← Shared by ALL users
  },
};
```
✅ **Best**: All users automatically use this address
✅ **Shared**: Works across all browsers and users
✅ **Production-ready**: Recommended for deployed apps

#### Tier 2: LocalStorage (Fallback - Per Browser)
```typescript
// Stored per browser if no network config exists
localStorage.setItem('vault-implementation-42', '0x...');
```
⚠️ **Fallback**: Only this browser knows about it
⚠️ **Not shared**: Other users will deploy their own
⚠️ **Temporary**: Until added to network config

#### Tier 3: Deploy New (First Time Only)
```typescript
// No implementation found anywhere - deploy new one
const impl = await factory.deploy('0x0000...');
```
🆕 **First user**: Deploys the implementation
📋 **Action needed**: Add address to network config
✅ **Becomes shared**: Once added to config

**Recommendation**: Always add deployed implementation addresses to `constants/networks.ts` so all users can benefit!

## Security Considerations

### Is It Safe?

**Yes!** The proxy pattern is:
- ✅ Battle-tested (used by OpenZeppelin, Uniswap, Aave, etc.)
- ✅ Standardized (EIP-1167)
- ✅ Audited extensively
- ✅ Each proxy has isolated storage

### Storage Isolation

Each proxy has its own storage, so:
- ✅ Vault 1 cannot access Vault 2's assets
- ✅ Each vault has its own owner
- ✅ Implementation cannot access proxy storage

```
Proxy 1 Storage: { owner: UP1, assets: [...] }
Proxy 2 Storage: { owner: UP2, assets: [...] }
Proxy 3 Storage: { owner: UP3, assets: [...] }

Implementation Storage: { } // Empty, never used
```

### Immutability

The implementation address is **immutable**:
- ✅ Hardcoded in proxy bytecode
- ✅ Cannot be changed after deployment
- ✅ No upgrade mechanism (by design)

If you want upgradeable vaults, you'd need a different proxy pattern (EIP-1967).

## Comparison to Other Patterns

### Minimal Proxy (EIP-1167) - What We Use ✅
- **Gas cost**: ~45k per vault
- **Upgradeability**: No
- **Complexity**: Low
- **Best for**: Multiple instances of the same contract

### Transparent Proxy (EIP-1967)
- **Gas cost**: ~100k per vault
- **Upgradeability**: Yes
- **Complexity**: High
- **Best for**: Contracts that need upgrading

### Clone Factory
- **Gas cost**: ~45k per vault (same as EIP-1167)
- **Upgradeability**: No
- **Complexity**: Medium
- **Best for**: Same as minimal proxy

### No Proxy (Direct Deployment)
- **Gas cost**: ~800k per vault
- **Upgradeability**: N/A
- **Complexity**: None
- **Best for**: Single instance or when gas isn't a concern

## Implementation Details

### Files Modified

1. **utils/proxyDeployment.ts** (NEW)
   - `getOrDeployImplementation()` - Deploy or retrieve cached implementation
   - `deployMinimalProxy()` - Deploy EIP-1167 proxy
   - `initializeVaultProxy()` - Initialize proxy with owner

2. **utils/vaultDeployment.ts** (MODIFIED)
   - Changed from direct deployment to proxy deployment
   - Returns deployment info (implementation address, etc.)

3. **components/VaultDeployer.tsx** (MODIFIED)
   - Shows gas savings information
   - Displays different messages for first vs subsequent deployments

4. **constants/networks.ts** (MODIFIED)
   - Added `vaultImplementation` field for pre-deployed implementations

### Storage Keys

```typescript
// Implementation addresses stored in localStorage
{
  "vault-implementation-42": "0x...",    // Mainnet
  "vault-implementation-4201": "0x..."   // Testnet
}
```

### Initialization

The implementation is deployed with zero address as owner:

```typescript
// Never used, just needs to be initialized
const implementation = await factory.deploy(
  '0x0000000000000000000000000000000000000000'
);
```

Each proxy is then initialized with the actual owner:

```typescript
// This sets the owner in the proxy's storage
await vaultProxy.initialize(upAddress);
```

## Testing

### Test on Testnet First

Always test on LUKSO Testnet (chain 4201) before deploying to mainnet:

1. Deploy first vault → Implementation + proxy (~845k gas)
2. Deploy second vault → Proxy only (~45k gas)
3. Verify both vaults work correctly
4. Check vault isolation (send assets to each)

### Verify Deployment

Check that proxies are working:

```bash
# Get implementation address
cast storage <proxy-address> 0 --rpc-url <rpc>

# Should point to implementation
```

## Costs Comparison

### Real-World Example (100 LYX = $300, 1 Gwei gas)

| Scenario | Traditional | With Proxies | Savings |
|----------|-------------|--------------|---------|
| 10 vaults | $24 | $4 | $20 (83%) |
| 50 vaults | $120 | $14 | $106 (88%) |
| 100 vaults | $240 | $27 | $213 (89%) |

**The more vaults you deploy, the more you save!**

## Limitations

### When NOT to Use Proxies

❌ Don't use proxies if:
- You need upgradeable vaults
- You want different vault implementations
- You're only deploying 1-2 vaults

✅ Use proxies when:
- Deploying multiple vaults
- All vaults have identical functionality
- Gas efficiency is important

## Clearing Cached Implementation

If you need to deploy a new implementation (e.g., updated contract):

```typescript
import { clearImplementation } from '@/utils/proxyDeployment';

// Clear cached implementation for testnet
clearImplementation(4201);
```

Or manually clear localStorage:

```javascript
localStorage.removeItem('vault-implementation-4201');
```

## Learn More

- [EIP-1167: Minimal Proxy Contract](https://eips.ethereum.org/EIPS/eip-1167)
- [OpenZeppelin Clones](https://docs.openzeppelin.com/contracts/4.x/api/proxy#Clones)
- [Proxy Patterns Comparison](https://blog.openzeppelin.com/proxy-patterns/)
- [Understanding Delegatecall](https://docs.soliditylang.org/en/latest/introduction-to-smart-contracts.html#delegatecall-callcode-and-libraries)

## Summary

✅ **94% gas savings** after first deployment
✅ **Battle-tested** EIP-1167 standard
✅ **Secure** with isolated storage
✅ **Simple** implementation
✅ **Transparent** to users

The proxy pattern is the industry standard for deploying multiple instances of the same contract. This app uses it to make vault deployments affordable at scale!
