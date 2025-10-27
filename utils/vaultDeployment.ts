import { BrowserProvider } from 'ethers';
import { luksoTypechain } from '@lukso/lsp-utils';

/**
 * Deploy a new LSP9 Vault owned by the Universal Profile
 * @param provider - Browser provider with signer
 * @param upAddress - Universal Profile address (will be vault owner)
 * @returns Deployed vault address
 */
export async function deployVault(
  provider: BrowserProvider,
  upAddress: string
): Promise<string> {
  const signer = await provider.getSigner();

  console.log('Deploying LSP9 Vault for UP:', upAddress);

  // Deploy LSP9Vault with UP as owner
  const vaultFactory = new luksoTypechain.LSP9Vault__factory(signer);
  const vaultContract = await vaultFactory.deploy(upAddress);

  // Wait for deployment
  await vaultContract.waitForDeployment();
  const vaultAddress = await vaultContract.getAddress();

  console.log('Vault deployed at:', vaultAddress);

  return vaultAddress;
}
