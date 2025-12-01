import { BrowserProvider, Contract, ZeroAddress } from 'ethers';
import { INTERFACE_IDS, getInterfaceName } from '@/constants/interfaceIds';

/**
 * Validation result for a single vault
 */
export interface ValidationResult {
  isValid: boolean;
  address: string;
  checks: {
    supportsERC165: boolean;
    supportsLSP9: boolean;
    supportsERC725X: boolean;
    supportsERC725Y: boolean;
    supportsLSP1: boolean;
    supportsLSP14: boolean;
    supportsLSP17: boolean;
    hasOwner: boolean;
    isInitialized: boolean;
  };
  owner?: string;
  errors: string[];
}

/**
 * Minimal ABI for ERC165 and owner functions
 */
const VALIDATION_ABI = [
  'function supportsInterface(bytes4 interfaceId) view returns (bool)',
  'function owner() view returns (address)',
];

/**
 * Validate a single LSP9 Vault
 *
 * Checks:
 * 1. ERC165 support
 * 2. All required interface IDs (LSP9, ERC725X, ERC725Y, LSP1, LSP14, LSP17)
 * 3. Has owner() function
 * 4. Owner is not zero address (initialized)
 *
 * @param provider Browser provider
 * @param vaultAddress Address of the vault to validate
 * @returns Validation result with detailed checks
 */
export async function validateLSP9Vault(
  provider: BrowserProvider,
  vaultAddress: string
): Promise<ValidationResult> {
  const result: ValidationResult = {
    isValid: false,
    address: vaultAddress,
    checks: {
      supportsERC165: false,
      supportsLSP9: false,
      supportsERC725X: false,
      supportsERC725Y: false,
      supportsLSP1: false,
      supportsLSP14: false,
      supportsLSP17: false,
      hasOwner: false,
      isInitialized: false,
    },
    errors: [],
  };

  try {
    // Check if address has code (is a contract)
    const code = await provider.getCode(vaultAddress);
    if (code === '0x') {
      result.errors.push('Address is not a contract');
      return result;
    }

    const contract = new Contract(vaultAddress, VALIDATION_ABI, provider);

    // Check ERC165 support first
    try {
      const supportsERC165 = await contract.supportsInterface(INTERFACE_IDS.ERC165);
      result.checks.supportsERC165 = supportsERC165;

      if (!supportsERC165) {
        result.errors.push('Contract does not support ERC165');
        return result;
      }
    } catch (error: any) {
      result.errors.push('Failed to check ERC165 support: ' + error.message);
      return result;
    }

    // Check all required interface IDs
    const interfaceChecks = [
      { id: INTERFACE_IDS.LSP9Vault, key: 'supportsLSP9' as const },
      { id: INTERFACE_IDS.ERC725X, key: 'supportsERC725X' as const },
      { id: INTERFACE_IDS.ERC725Y, key: 'supportsERC725Y' as const },
      { id: INTERFACE_IDS.LSP1UniversalReceiver, key: 'supportsLSP1' as const },
      { id: INTERFACE_IDS.LSP14Ownable2Step, key: 'supportsLSP14' as const },
      { id: INTERFACE_IDS.LSP17Extendable, key: 'supportsLSP17' as const },
    ];

    for (const { id, key } of interfaceChecks) {
      try {
        const supported = await contract.supportsInterface(id);
        result.checks[key] = supported;

        if (!supported) {
          result.errors.push(`Missing interface: ${getInterfaceName(id)} (${id})`);
        }
      } catch (error: any) {
        result.errors.push(`Failed to check ${getInterfaceName(id)}: ${error.message}`);
      }
    }

    // Check owner function
    try {
      const ownerAddress = await contract.owner();
      result.checks.hasOwner = true;
      result.owner = ownerAddress;

      // Check if initialized (owner != zero address)
      if (ownerAddress === ZeroAddress) {
        result.errors.push('Vault not initialized (owner is zero address)');
        result.checks.isInitialized = false;
      } else {
        result.checks.isInitialized = true;
      }
    } catch (error: any) {
      result.errors.push('Failed to get owner: ' + error.message);
      result.checks.hasOwner = false;
    }

    // Vault is valid if all checks pass
    result.isValid =
      result.checks.supportsERC165 &&
      result.checks.supportsLSP9 &&
      result.checks.supportsERC725X &&
      result.checks.supportsERC725Y &&
      result.checks.supportsLSP1 &&
      result.checks.supportsLSP14 &&
      result.checks.supportsLSP17 &&
      result.checks.hasOwner &&
      result.checks.isInitialized;

    return result;
  } catch (error: any) {
    result.errors.push('Validation failed: ' + error.message);
    return result;
  }
}

/**
 * Validate multiple vaults in parallel
 *
 * @param provider Browser provider
 * @param vaultAddresses Array of vault addresses to validate
 * @returns Map of vault address to validation result
 */
export async function validateMultipleVaults(
  provider: BrowserProvider,
  vaultAddresses: string[]
): Promise<Map<string, ValidationResult>> {
  const results = new Map<string, ValidationResult>();

  // Validate all vaults in parallel
  const validationPromises = vaultAddresses.map(async (address) => {
    const result = await validateLSP9Vault(provider, address);
    return { address, result };
  });

  const allResults = await Promise.all(validationPromises);

  // Build map
  for (const { address, result } of allResults) {
    results.set(address, result);
  }

  return results;
}

/**
 * Get a summary message for validation result
 *
 * @param validation Validation result
 * @returns Summary string
 */
export function getValidationSummary(validation: ValidationResult): string {
  if (validation.isValid) {
    return '✅ Valid LSP9 Vault';
  }

  if (validation.errors.length > 0) {
    return '❌ Invalid - ' + validation.errors[0];
  }

  return '⚠️ Validation incomplete';
}
