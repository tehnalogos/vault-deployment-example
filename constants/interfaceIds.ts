/**
 * ERC165 Interface IDs for LUKSO LSP Standards
 * Used to validate LSP9 Vaults and other LSP contracts
 */

// Core interface IDs for LSP9 Vault validation
export const INTERFACE_IDS = {
  // ERC165 - Standard Interface Detection
  ERC165: '0x01ffc9a7',

  // Core ERC725 Standards
  ERC725X: '0x7545acac',
  ERC725Y: '0x629aa694',

  // LSP Standards required for LSP9 Vault
  LSP1UniversalReceiver: '0x6bb56a14',
  LSP9Vault: '0x28af17e6',
  LSP14Ownable2Step: '0x94be5999',
  LSP17Extendable: '0xa918fa6b',
} as const;

/**
 * Get all interface IDs that a valid LSP9 Vault must support
 * According to LSP9 specification, a vault MUST implement:
 * - ERC165 (for interface detection)
 * - ERC725X (execute)
 * - ERC725Y (data storage)
 * - LSP1 (universal receiver)
 * - LSP9 (vault standard)
 * - LSP14 (2-step ownership)
 * - LSP17 (extendable)
 */
export function getRequiredLSP9InterfaceIds(): string[] {
  return [
    INTERFACE_IDS.ERC165,
    INTERFACE_IDS.ERC725X,
    INTERFACE_IDS.ERC725Y,
    INTERFACE_IDS.LSP1UniversalReceiver,
    INTERFACE_IDS.LSP9Vault,
    INTERFACE_IDS.LSP14Ownable2Step,
    INTERFACE_IDS.LSP17Extendable,
  ];
}

/**
 * Get human-readable names for interface IDs
 */
export function getInterfaceName(interfaceId: string): string {
  const names: Record<string, string> = {
    [INTERFACE_IDS.ERC165]: 'ERC165',
    [INTERFACE_IDS.ERC725X]: 'ERC725X',
    [INTERFACE_IDS.ERC725Y]: 'ERC725Y',
    [INTERFACE_IDS.LSP1UniversalReceiver]: 'LSP1 Universal Receiver',
    [INTERFACE_IDS.LSP9Vault]: 'LSP9 Vault',
    [INTERFACE_IDS.LSP14Ownable2Step]: 'LSP14 Ownable2Step',
    [INTERFACE_IDS.LSP17Extendable]: 'LSP17 Extendable',
  };

  return names[interfaceId] || interfaceId;
}
