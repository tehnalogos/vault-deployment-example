import { BrowserProvider } from 'ethers';
import {
  getOrDeployImplementation,
  deployMinimalProxy,
  hasImplementation,
} from './proxyDeployment';
import { NETWORKS } from '@/constants/networks';

/**
 * Deploy a new LSP9 Vault using the proxy pattern for gas savings
 * This deploys a minimal proxy (EIP-1167) that delegates to a shared implementation
 *
 * Implementation is shared across ALL users on the network:
 * - First user: Deploys implementation (~800k gas) + proxy (~45k gas)
 * - All other users: Only deploy proxy (~45k gas) = 94% savings!
 *
 * @param provider - Browser provider with signer
 * @param upAddress - Universal Profile address (will be vault owner)
 * @param chainId - Network chain ID
 * @returns Object with vault address and deployment info
 */
export async function deployVault(
  provider: BrowserProvider,
  upAddress: string,
  chainId: number
): Promise<{
  vaultAddress: string;
  implementationDeployed: boolean;
  implementationAddress: string;
  isSharedImplementation: boolean;
}> {
  console.log('Deploying LSP9 Vault using proxy pattern for UP:', upAddress);

  // Get network config (may include pre-deployed shared implementation)
  const networkConfig = NETWORKS[chainId];

  // Step 1: Get or deploy the implementation contract
  // This checks for shared implementation first, then deploys if needed
  const { address: implementationAddress, wasDeployed: implementationDeployed } =
    await getOrDeployImplementation(provider, chainId, networkConfig);

  const isSharedImplementation = !!networkConfig?.vaultImplementation;

  // Step 2: Deploy a minimal proxy pointing to the implementation
  const vaultAddress = await deployMinimalProxy(
    provider,
    implementationAddress,
    upAddress
  );

  console.log('Vault proxy deployed at:', vaultAddress);
  console.log('Using implementation:', implementationAddress);
  if (isSharedImplementation) {
    console.log('✅ Using shared implementation (all users benefit!)');
  }

  return {
    vaultAddress,
    implementationDeployed,
    implementationAddress,
    isSharedImplementation,
  };
}

/**
 * Check if an implementation is already deployed for this network
 * Checks both shared (network config) and localStorage
 */
export function hasVaultImplementation(chainId: number): boolean {
  const networkConfig = NETWORKS[chainId];
  return hasImplementation(chainId, networkConfig);
}
