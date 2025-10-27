# Understanding LUKSO Permissions

This document explains the permissions required for vault deployment and why each one is necessary.

## Permission Model Overview

LUKSO Universal Profiles use the **LSP6 KeyManager** standard, which implements a granular permission system. Controllers (like the UP Browser Extension) need specific permissions to perform actions on behalf of the Universal Profile.

## Permissions Required for Vault Deployment

### Core Permissions (Already in UP Browser Extension)

These are standard permissions that come with the UP Browser Extension by default:

#### 1. **DEPLOY** ✅ Required
- **What it does**: Allows deploying new smart contracts from the UP
- **Why we need it**: To deploy the LSP9Vault contract
- **Code location**: `vaultDeployment.ts:13` - `LSP9Vault__factory.deploy(upAddress)`

```typescript
const vaultContract = await vaultFactory.deploy(upAddress);
```

#### 2. **SUPER_SETDATA** ✅ Required
- **What it does**: Allows setting any data key on the UP (bypasses allowed keys restrictions)
- **Why we need it**: To register the vault in the `LSP10Vaults[]` array
- **Code location**: `vaultRegistry.ts:23` - `upContract.setDataBatch(keys, values)`

```typescript
const keys = [
  lengthKey,    // LSP10Vaults[].length
  indexKey,     // LSP10Vaults[index]
  mapKey,       // LSP10VaultsMap:<address>
];
await upContract.setDataBatch(keys, values);
```

#### 3. **SETDATA**
- **What it does**: Allows setting specific allowed data keys
- **Why we need it**: Fallback if SUPER_SETDATA isn't available
- **Note**: LSP10 keys should be in the allowed keys list

#### 4. Other Standard Permissions
- **SIGN**: Sign authentication messages
- **CALL/SUPER_CALL**: Interact with other contracts
- **TRANSFERVALUE**: Transfer LYX for gas fees
- **STATICCALL**: Read data from contracts

### Additional Permissions (For Advanced Features)

These permissions are included to match the universal-grave pattern and enable future features:

#### 5. **ADDUNIVERSALRECEIVERDELEGATE** 🔄 Optional for basic deployment
- **What it does**: Allows setting Universal Receiver Delegates (URDs) on the UP
- **Why it's included**: Enables advanced features like automatic token forwarding to vaults
- **Use case**: Setting up LSP1 delegates that automatically forward incoming LSP7/LSP8 tokens to your vault

**Example use case** (from universal-grave):
```typescript
// Set up a forwarder that sends all incoming tokens to the vault
const URDdataKey = ERC725YDataKeys.LSP1.LSP1UniversalReceiverDelegate;
await upContract.setData(URDdataKey, forwarderAddress);
```

#### 6. **CHANGEUNIVERSALRECEIVERDELEGATE** 🔄 Optional for basic deployment
- **What it does**: Allows modifying existing URDs
- **Why it's included**: Update token forwarding logic or change vault routing
- **Use case**: Switching which vault receives tokens or updating the forwarding contract

## Do I Need All These Permissions?

### For Basic Vault Deployment (This App)
**Strictly required:**
- ✅ `DEPLOY` - Deploy the vault contract
- ✅ `SUPER_SETDATA` - Register vault in LSP10

**Recommended but optional:**
- 🔄 `ADDUNIVERSALRECEIVERDELEGATE` - Future-proofing for advanced features
- 🔄 `CHANGEUNIVERSALRECEIVERDELEGATE` - Future-proofing for advanced features

### For Advanced Vault Features (Like Universal Grave)
**All permissions are required**, including:
- ✅ `ADDUNIVERSALRECEIVERDELEGATE` - Set up token forwarding
- ✅ `CHANGEUNIVERSALRECEIVERDELEGATE` - Update forwarding logic

## What Are Universal Receiver Delegates (URDs)?

URDs are smart contracts that handle incoming notifications to your Universal Profile. They're part of the **LSP1 Universal Receiver** standard.

### Common Use Cases:

1. **Automatic Token Forwarding**
   - Forward all incoming tokens to a vault automatically
   - Keep your main UP clean while storing assets safely

2. **Spam Protection**
   - Filter unwanted tokens before accepting them
   - Whitelist only trusted token addresses

3. **Custom Logic**
   - Execute custom code when receiving specific tokens
   - Implement complex asset management strategies

### Example Flow:
```
1. Someone sends LSP7 token to your UP
2. UP receives notification via LSP1
3. URD intercepts the notification
4. URD forwards token to your vault
5. Vault stores the token safely
```

## Why Did We Include URD Permissions?

We included `ADDUNIVERSALRECEIVERDELEGATE` and `CHANGEUNIVERSALRECEIVERDELEGATE` to:

1. **Match the universal-grave pattern** - This app is based on that architecture
2. **Future-proof the app** - Easy to add token forwarding features later
3. **Enable advanced workflows** - Users can extend functionality
4. **Educational purposes** - Show the full permission model

## Security Considerations

### What Can These Permissions Do?

- ✅ **Safe**: Deploy contracts, update vault registry
- ⚠️ **Powerful**: Set any data on your UP (SUPER_SETDATA)
- ⚠️ **Powerful**: Change how your UP handles incoming assets (URD permissions)

### Best Practices:

1. **Only grant permissions you need** - For basic vault deployment, you might skip URD permissions
2. **Understand each permission** - Read this document carefully
3. **Review transactions** - Always check what you're signing in the UP Browser Extension
4. **Use testnet first** - Test on LUKSO Testnet before using real assets

## Modifying Required Permissions

Want to deploy vaults WITHOUT URD permissions? Here's how:

### Option 1: Remove URD Permissions Entirely

Edit `constants/permissions.ts`:

```typescript
// Comment out or remove VAULT_CONTROLLER_PERMISSIONS
export const VAULT_CONTROLLER_PERMISSIONS = {
  // ADDUNIVERSALRECEIVERDELEGATE: true,
  // CHANGEUNIVERSALRECEIVERDELEGATE: true,
};
```

### Option 2: Make URD Permissions Optional

Edit `utils/permissions.ts` to separate basic and advanced permissions:

```typescript
// Check only basic permissions
const basicPermissions = { ...DEFAULT_UP_CONTROLLER_PERMISSIONS };
const missing = await checkMissingPermissions(controller, up, basicPermissions);
```

## Learn More

- [LSP6 KeyManager Standard](https://docs.lukso.tech/standards/universal-profile/lsp6-key-manager/)
- [LSP1 Universal Receiver](https://docs.lukso.tech/standards/generic-standards/lsp1-universal-receiver/)
- [LSP10 Received Vaults](https://docs.lukso.tech/standards/universal-profile/lsp10-received-vaults/)
- [Permission System Overview](https://docs.lukso.tech/learn/universal-profile/key-manager/grant-permissions/)

## Summary

| Permission | Required | Purpose |
|------------|----------|---------|
| DEPLOY | ✅ Yes | Deploy LSP9Vault contract |
| SUPER_SETDATA | ✅ Yes | Register vault in LSP10 array |
| SETDATA | ⚠️ Fallback | Alternative to SUPER_SETDATA |
| ADDUNIVERSALRECEIVERDELEGATE | 🔄 Optional | Enable token forwarding (future) |
| CHANGEUNIVERSALRECEIVERDELEGATE | 🔄 Optional | Update token forwarding (future) |

**Bottom line**: For basic vault deployment, you only strictly need `DEPLOY` and `SUPER_SETDATA`. The URD permissions are included for future features and to match the universal-grave architecture.
