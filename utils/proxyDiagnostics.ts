import { BrowserProvider } from 'ethers';

/**
 * Diagnostic utilities to debug proxy deployment issues
 */

/**
 * Check if an address has contract code
 */
export async function hasCode(provider: BrowserProvider, address: string): Promise<boolean> {
  const code = await provider.getCode(address);
  return code !== '0x';
}

/**
 * Get the bytecode at an address
 */
export async function getBytecode(provider: BrowserProvider, address: string): Promise<string> {
  return await provider.getCode(address);
}

/**
 * Analyze a minimal proxy to extract the implementation address
 * EIP-1167 format: 0x363d3d373d3d3d363d73 + implementation (20 bytes) + 5af43d82803e903d91602b57fd5bf3
 */
export function extractImplementationFromProxy(bytecode: string): string | null {
  // Remove 0x prefix
  const code = bytecode.startsWith('0x') ? bytecode.slice(2) : bytecode;

  // Check if it matches EIP-1167 pattern
  // The implementation address is at bytes 10-30 (20 bytes)
  if (code.length < 90) {
    return null; // Too short to be a valid proxy
  }

  // Extract implementation address (20 bytes = 40 hex chars, starting at position 20)
  const implAddress = '0x' + code.slice(20, 60);

  return implAddress;
}

/**
 * Comprehensive proxy diagnostics
 */
export async function diagnoseProxy(
  provider: BrowserProvider,
  proxyAddress: string,
  expectedImplementation?: string
): Promise<{
  proxyHasCode: boolean;
  proxyBytecode: string;
  proxyBytecodeLength: number;
  isMinimalProxy: boolean;
  extractedImplementation: string | null;
  implementationMatches: boolean | null;
  implementationHasCode: boolean | null;
  implementationBytecode?: string;
}> {
  // Check proxy
  const proxyBytecode = await getBytecode(provider, proxyAddress);
  const proxyHasCode = proxyBytecode !== '0x';

  const extractedImplementation = proxyHasCode
    ? extractImplementationFromProxy(proxyBytecode)
    : null;

  const isMinimalProxy = proxyBytecode.includes('363d3d373d3d3d363d73');

  // Check if extracted implementation matches expected
  const implementationMatches = expectedImplementation && extractedImplementation
    ? extractedImplementation.toLowerCase() === expectedImplementation.toLowerCase()
    : null;

  // Check implementation
  let implementationHasCode: boolean | null = null;
  let implementationBytecode: string | undefined;

  if (extractedImplementation) {
    implementationHasCode = await hasCode(provider, extractedImplementation);
    if (implementationHasCode) {
      implementationBytecode = await getBytecode(provider, extractedImplementation);
    }
  }

  return {
    proxyHasCode,
    proxyBytecode,
    proxyBytecodeLength: proxyBytecode.length,
    isMinimalProxy,
    extractedImplementation,
    implementationMatches,
    implementationHasCode,
    implementationBytecode,
  };
}
