import { BrowserProvider, Contract, ZeroAddress } from 'ethers';
import { ERC725YDataKeys } from '@lukso/lsp-smart-contracts';
import { universalProfileAbi } from '@lukso/lsp-smart-contracts/abi';

/**
 * Register a vault with a Universal Profile
 * This adds the vault to the UP's LSP10Vaults[] array
 */
export async function registerVault(
  provider: BrowserProvider,
  upAddress: string,
  vaultAddress: string
): Promise<void> {
  const signer = await provider.getSigner();
  const upContract = new Contract(upAddress, universalProfileAbi, signer);

  // Get current vaults array length
  const lengthKey = ERC725YDataKeys.LSP10['LSP10Vaults[]'].length;
  const currentLengthData = await upContract.getData(lengthKey);
  const currentLength =
    currentLengthData === '0x' ? 0 : parseInt(currentLengthData, 16);

  // Prepare data keys and values to add vault
  const newLength = currentLength + 1;
  const indexKey =
    ERC725YDataKeys.LSP10['LSP10Vaults[]'].index +
    currentLength.toString(16).padStart(32, '0');

  const keys = [
    lengthKey, // Update array length
    indexKey, // Add vault at new index
    ERC725YDataKeys.LSP10.LSP10VaultsMap + vaultAddress.substring(2), // Map vault address
  ];

  const values = [
    '0x' + newLength.toString(16).padStart(64, '0'), // New length as bytes32
    vaultAddress.toLowerCase(), // Vault address
    '0x' +
      currentLength.toString(16).padStart(32, '0') +
      '0'.padStart(32, '0'), // Interface ID + index
  ];

  // Set data on UP
  const tx = await (upContract as any).setDataBatch(keys, values);
  await tx.wait();

  console.log('Vault registered with UP:', vaultAddress);
}

/**
 * Check if a vault is already registered with a UP
 */
export async function isVaultRegistered(
  provider: BrowserProvider,
  upAddress: string,
  vaultAddress: string
): Promise<boolean> {
  const upContract = new Contract(upAddress, universalProfileAbi, provider);

  // Check if vault exists in LSP10VaultsMap
  const mapKey =
    ERC725YDataKeys.LSP10.LSP10VaultsMap + vaultAddress.substring(2);
  const mapValue = await upContract.getData(mapKey);

  return mapValue !== '0x' && mapValue !== ZeroAddress;
}

/**
 * Get all vaults registered with a UP
 */
export async function getRegisteredVaults(
  provider: BrowserProvider,
  upAddress: string
): Promise<string[]> {
  const upContract = new Contract(upAddress, universalProfileAbi, provider);

  // Get vaults array length
  const lengthKey = ERC725YDataKeys.LSP10['LSP10Vaults[]'].length;
  const lengthData = await upContract.getData(lengthKey);

  if (!lengthData || lengthData === '0x') {
    return [];
  }

  const vaultCount = parseInt(lengthData, 16);
  const vaults: string[] = [];

  // Fetch each vault address
  for (let i = 0; i < vaultCount; i++) {
    const indexKey =
      ERC725YDataKeys.LSP10['LSP10Vaults[]'].index +
      i.toString(16).padStart(32, '0');
    const vaultData = await upContract.getData(indexKey);

    if (vaultData && vaultData !== '0x') {
      // Convert bytes32 to address
      const vaultAddress = '0x' + vaultData.slice(-40);
      vaults.push(vaultAddress);
    }
  }

  return vaults;
}
