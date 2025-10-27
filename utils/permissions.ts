import { BrowserProvider, Contract } from 'ethers';
import { universalProfileAbi } from '@lukso/lsp-smart-contracts/abi';
import { ERC725, ERC725JSONSchema } from '@erc725/erc725.js';
import LSP6Schema from '@erc725/erc725.js/schemas/LSP6KeyManager.json';
import {
  DEFAULT_UP_CONTROLLER_PERMISSIONS,
  VAULT_CONTROLLER_PERMISSIONS,
} from '@/constants/permissions';

/**
 * Get permissions for a controller on a Universal Profile
 */
export async function getControllerPermissions(
  controllerAddress: string,
  upAddress: string
): Promise<{ [key: string]: boolean }> {
  if (!window.lukso) {
    throw new Error('UP Browser Extension not found');
  }

  const erc725 = new ERC725(
    LSP6Schema as ERC725JSONSchema[],
    upAddress,
    window.lukso
  );

  const permissionsData = await erc725.getData({
    keyName: 'AddressPermissions:Permissions:<address>',
    dynamicKeyParts: controllerAddress,
  });

  if (!permissionsData.value) {
    return {};
  }

  return erc725.decodePermissions(permissionsData.value as `0x${string}`);
}

/**
 * Check if controller has missing permissions needed for vault deployment
 */
export async function checkMissingPermissions(
  controllerAddress: string,
  upAddress: string
): Promise<string[]> {
  const currentPermissions = await getControllerPermissions(
    controllerAddress,
    upAddress
  );

  const requiredPermissions = {
    ...DEFAULT_UP_CONTROLLER_PERMISSIONS,
    ...VAULT_CONTROLLER_PERMISSIONS,
  };

  const missing: string[] = [];
  for (const [permission, required] of Object.entries(requiredPermissions)) {
    if (required && !currentPermissions[permission]) {
      missing.push(permission);
    }
  }

  return missing;
}

/**
 * Grant necessary permissions to controller for vault deployment
 */
export async function grantPermissions(
  provider: BrowserProvider,
  controllerAddress: string,
  upAddress: string
): Promise<void> {
  const signer = await provider.getSigner();
  const upContract = new Contract(upAddress, universalProfileAbi, signer);

  const erc725 = new ERC725(
    LSP6Schema as ERC725JSONSchema[],
    upAddress,
    window.lukso
  );

  const newPermissions = erc725.encodePermissions({
    ...DEFAULT_UP_CONTROLLER_PERMISSIONS,
    ...VAULT_CONTROLLER_PERMISSIONS,
  });

  const permissionsData = erc725.encodeData([
    {
      keyName: 'AddressPermissions:Permissions:<address>',
      dynamicKeyParts: controllerAddress,
      value: newPermissions,
    },
  ]);

  const tx = await (upContract as any).setDataBatch(
    permissionsData.keys,
    permissionsData.values
  );
  await tx.wait();
}
