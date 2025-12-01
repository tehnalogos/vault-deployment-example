'use client';

import { useState, useEffect } from 'react';
import { BrowserProvider } from 'ethers';
import { useWallet } from '@/contexts/WalletProvider';
import { checkMissingPermissions, grantPermissions } from '@/utils/permissions';
import { deployVault, hasVaultImplementation } from '@/utils/vaultDeployment';
import { registerVault, getRegisteredVaults, isVaultRegistered } from '@/utils/vaultRegistry';
import { NETWORKS } from '@/constants/networks';
import { getProxySavings, getImplementationAddress } from '@/utils/proxyDeployment';
import { validateMultipleVaults, getValidationSummary, validateLSP9Vault, type ValidationResult } from '@/utils/vaultValidation';
import { diagnoseProxy } from '@/utils/proxyDiagnostics';

export default function VaultDeployer() {
  const { upAddress, controllerAddress, chainId, isConnected } = useWallet();

  // Section 1: Permissions
  const [missingPermissions, setMissingPermissions] = useState<string[]>([]);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [permissionsChecked, setPermissionsChecked] = useState(false);

  // Section 2: Deployment
  const [deploymentStatus, setDeploymentStatus] = useState<string>('');
  const [isDeploying, setIsDeploying] = useState(false);

  // Section 3: Vaults List
  const [vaults, setVaults] = useState<string[]>([]);
  const [vaultsLoading, setVaultsLoading] = useState(false);

  // Vault Validation
  const [vaultValidations, setVaultValidations] = useState<Map<string, ValidationResult>>(new Map());
  const [isValidating, setIsValidating] = useState(false);
  const [expandedVaults, setExpandedVaults] = useState<Set<string>>(new Set());
  const [diagnosticResults, setDiagnosticResults] = useState<Map<string, any>>(new Map());
  const [diagnosingVault, setDiagnosingVault] = useState<string | null>(null);

  const network = chainId ? NETWORKS[chainId] : null;

  // Auto-check permissions and load vaults when wallet connects or network changes
  useEffect(() => {
    if (isConnected && upAddress && controllerAddress) {
      checkPermissions();
      loadVaults();
    } else {
      setMissingPermissions([]);
      setPermissionsChecked(false);
      setVaults([]);
    }
  }, [isConnected, upAddress, controllerAddress, chainId]);

  const checkPermissions = async () => {
    if (!upAddress || !controllerAddress) return;

    setPermissionsLoading(true);
    try {
      const missing = await checkMissingPermissions(controllerAddress, upAddress);
      setMissingPermissions(missing);
      setPermissionsChecked(true);
    } catch (error: any) {
      console.error('Error checking permissions:', error);
      alert('Error checking permissions: ' + error.message);
    } finally {
      setPermissionsLoading(false);
    }
  };

  const handleGrantPermissions = async () => {
    if (!upAddress || !controllerAddress || !window.lukso) return;

    setPermissionsLoading(true);
    try {
      const provider = new BrowserProvider(window.lukso);
      await grantPermissions(provider, controllerAddress, upAddress);
      alert('Permissions granted successfully!');

      // Re-check permissions
      await checkPermissions();
    } catch (error: any) {
      console.error('Error granting permissions:', error);
      if (!error.message?.includes('user rejected')) {
        alert('Error granting permissions: ' + error.message);
      }
    } finally {
      setPermissionsLoading(false);
    }
  };

  const loadVaults = async () => {
    if (!upAddress || !window.lukso) return;

    setVaultsLoading(true);
    try {
      const provider = new BrowserProvider(window.lukso);
      const vaultsList = await getRegisteredVaults(provider, upAddress);
      setVaults(vaultsList);

      // Auto-validate all vaults
      if (vaultsList.length > 0) {
        validateAllVaults(vaultsList);
      }
    } catch (error: any) {
      console.error('Error loading vaults:', error);
    } finally {
      setVaultsLoading(false);
    }
  };

  const validateAllVaults = async (vaultAddresses?: string[]) => {
    const addressesToValidate = vaultAddresses || vaults;
    if (!window.lukso || addressesToValidate.length === 0) return;

    setIsValidating(true);
    try {
      const provider = new BrowserProvider(window.lukso);
      const results = await validateMultipleVaults(provider, addressesToValidate);
      setVaultValidations(results);
    } catch (error: any) {
      console.error('Error validating vaults:', error);
    } finally {
      setIsValidating(false);
    }
  };

  const toggleVaultExpanded = (vaultAddress: string) => {
    setExpandedVaults((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(vaultAddress)) {
        newSet.delete(vaultAddress);
      } else {
        newSet.add(vaultAddress);
      }
      return newSet;
    });
  };

  const diagnoseVaultProxy = async (vaultAddress: string) => {
    if (!window.lukso || !chainId) return;

    setDiagnosingVault(vaultAddress);

    try {
      const provider = new BrowserProvider(window.lukso);
      const implementationAddress = getImplementationAddress(chainId);

      const diagnostics = await diagnoseProxy(provider, vaultAddress, implementationAddress || undefined);

      let implValidation: ValidationResult | null = null;
      if (diagnostics.extractedImplementation) {
        implValidation = await validateLSP9Vault(provider, diagnostics.extractedImplementation);
      }

      // Store results
      const result = {
        vaultAddress,
        expectedImplementation: implementationAddress,
        ...diagnostics,
        implementationValidation: implValidation,
        timestamp: new Date().toISOString(),
      };

      setDiagnosticResults((prev) => {
        const newMap = new Map(prev);
        newMap.set(vaultAddress, result);
        return newMap;
      });

      // Auto-expand the vault to show diagnostics
      setExpandedVaults((prev) => {
        const newSet = new Set(prev);
        newSet.add(vaultAddress);
        return newSet;
      });
    } catch (error: any) {
      console.error('Diagnostic error:', error);
      setDiagnosticResults((prev) => {
        const newMap = new Map(prev);
        newMap.set(vaultAddress, {
          error: error.message,
          timestamp: new Date().toISOString(),
        });
        return newMap;
      });
    } finally {
      setDiagnosingVault(null);
    }
  };

  const handleDeployVault = async () => {
    if (!upAddress || !window.lukso || !chainId) return;

    // Check permissions first
    if (missingPermissions.length > 0) {
      alert('Please grant the required permissions first');
      return;
    }

    setIsDeploying(true);
    const hasImpl = hasVaultImplementation(chainId);

    if (!hasImpl) {
      setDeploymentStatus('First vault deployment - deploying implementation contract...');
    } else {
      setDeploymentStatus('Deploying vault using proxy pattern (94% gas savings!)...');
    }

    try {
      const provider = new BrowserProvider(window.lukso);

      // Deploy vault using proxy pattern
      if (!hasImpl) {
        setDeploymentStatus('Deploying implementation contract (~800k gas)...');
      }

      const { vaultAddress, implementationDeployed, implementationAddress, isSharedImplementation } =
        await deployVault(provider, upAddress, chainId);

      if (implementationDeployed) {
        setDeploymentStatus(
          `Implementation deployed at ${implementationAddress.slice(0, 10)}...${implementationAddress.slice(-8)}\n\n⚠️ Consider sharing this address in network config!`
        );
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }

      setDeploymentStatus('Deploying vault proxy (~45k gas)...');

      // Check if already registered
      setDeploymentStatus('Checking vault registration...');
      const alreadyRegistered = await isVaultRegistered(provider, upAddress, vaultAddress);

      if (!alreadyRegistered) {
        // Register vault
        setDeploymentStatus('Registering vault with UP...');
        await registerVault(provider, upAddress, vaultAddress);
      }

      const savings = getProxySavings();
      let gasSavedMessage = '';

      if (implementationDeployed) {
        gasSavedMessage = 'First deployment - Implementation deployed for this network';
      } else if (isSharedImplementation) {
        gasSavedMessage = `✅ Using SHARED implementation - Saved ~${savings.savingsPerVault.toLocaleString()} gas (${savings.savingsPercent}%)!`;
      } else {
        gasSavedMessage = `Saved ~${savings.savingsPerVault.toLocaleString()} gas (${savings.savingsPercent}%)!`;
      }

      setDeploymentStatus(
        `Vault deployed successfully! ${gasSavedMessage}\n\nVault: ${vaultAddress}`
      );

      // Refresh vaults list
      await loadVaults();

      // Clear status after 8 seconds
      setTimeout(() => setDeploymentStatus(''), 8000);
    } catch (error: any) {
      console.error('Error deploying vault:', error);
      setDeploymentStatus('');
      if (!error.message?.includes('user rejected')) {
        alert('Error deploying vault: ' + error.message);
      }
    } finally {
      setIsDeploying(false);
    }
  };

  if (!isConnected) {
    return (
      <div style={styles.container}>
        <p style={styles.text}>Please connect your UP Browser Extension to continue</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Network Info */}
      <div style={styles.networkInfo}>
        <div style={styles.infoRow}>
          <span style={styles.infoLabel}>Network:</span>
          <span style={styles.infoValue}>{network?.name || `Chain ID ${chainId}`}</span>
        </div>
        <div style={styles.infoRow}>
          <span style={styles.infoLabel}>UP Address:</span>
          <code style={styles.infoValue}>{upAddress?.slice(0, 10)}...{upAddress?.slice(-8)}</code>
        </div>
        <div style={styles.infoRow}>
          <span style={styles.infoLabel}>Controller:</span>
          <code style={styles.infoValue}>{controllerAddress?.slice(0, 10)}...{controllerAddress?.slice(-8)}</code>
        </div>
        {chainId && getImplementationAddress(chainId) && (
          <div style={{ ...styles.infoRow, marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e9ecef', marginBottom: 0 }}>
            <span style={styles.infoLabel}>Implementation:</span>
            <code style={{ ...styles.infoValue, color: '#28a745' }}>
              {getImplementationAddress(chainId)?.slice(0, 10)}...{getImplementationAddress(chainId)?.slice(-8)}
              {' ✅'}
            </code>
          </div>
        )}
      </div>

      {/* Section 1: Permissions */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>1. Controller Permissions</h2>
        {permissionsLoading ? (
          <p>Checking permissions...</p>
        ) : permissionsChecked ? (
          <div>
            {missingPermissions.length === 0 ? (
              <div style={styles.statusGood}>
                <span style={styles.statusIcon}>✅</span>
                <span>All required permissions granted</span>
              </div>
            ) : (
              <div style={styles.statusBad}>
                <span style={styles.statusIcon}>❌</span>
                <div>
                  <p><strong>Missing permissions:</strong></p>
                  <ul>
                    {missingPermissions.map(perm => (
                      <li key={perm}>{perm}</li>
                    ))}
                  </ul>
                  <button
                    onClick={handleGrantPermissions}
                    disabled={permissionsLoading}
                    style={styles.button}
                  >
                    {permissionsLoading ? 'Granting...' : 'Grant Permissions'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button onClick={checkPermissions} style={styles.button}>
            Check Permissions
          </button>
        )}
      </div>

      {/* Section 2: Deploy Vault */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>2. Deploy Vault</h2>

        {/* Proxy Pattern Info */}
        {chainId && (
          <div style={styles.proxyInfo}>
            <div style={styles.proxyInfoHeader}>
              <span style={styles.proxyInfoIcon}>⚡</span>
              <span style={styles.proxyInfoTitle}>Gas-Optimized Deployment</span>
            </div>
            <p style={styles.proxyInfoText}>
              {network?.vaultImplementation ? (
                <>
                  Using <strong>SHARED implementation</strong> for all users on {network.name}!
                  <br />
                  Saves <strong style={{ color: '#28a745' }}>~755k gas (94%)</strong> per vault.
                </>
              ) : hasVaultImplementation(chainId) ? (
                <>
                  Uses <strong>proxy pattern</strong> (EIP-1167) - Saves{' '}
                  <strong style={{ color: '#28a745' }}>~755k gas (94%)</strong> per vault!
                  <br />
                  <small style={{ color: '#666' }}>
                    Note: Implementation is cached in your browser. Other users will deploy their own.
                  </small>
                </>
              ) : (
                <>
                  First deployment will create the <strong>implementation contract</strong>.
                  <br />
                  Future deployments will use <strong>proxies</strong> and save{' '}
                  <strong style={{ color: '#28a745' }}>94% gas</strong>!
                </>
              )}
            </p>
          </div>
        )}

        <button
          onClick={handleDeployVault}
          disabled={isDeploying || missingPermissions.length > 0}
          style={{
            ...styles.button,
            ...styles.deployButton,
            ...(isDeploying || missingPermissions.length > 0 ? styles.buttonDisabled : {})
          }}
        >
          {isDeploying ? 'Deploying...' : 'Deploy New Vault'}
        </button>

        {deploymentStatus && (
          <div style={styles.statusMessage}>
            <p style={{ whiteSpace: 'pre-line' }}>{deploymentStatus}</p>
          </div>
        )}
      </div>

      {/* Section 3: Deployed Vaults */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>3. Your Deployed Vaults</h2>

        <div style={{ marginBottom: '16px' }}>
          <button
            onClick={loadVaults}
            disabled={vaultsLoading}
            style={styles.button}
          >
            {vaultsLoading ? 'Loading...' : 'Refresh Vaults'}
          </button>

          {vaults.length > 0 && (
            <button
              onClick={() => validateAllVaults()}
              disabled={isValidating || vaultsLoading}
              style={{
                ...styles.button,
                ...(isValidating || vaultsLoading ? styles.buttonDisabled : {}),
              }}
            >
              {isValidating ? 'Validating...' : 'Validate All Vaults'}
            </button>
          )}
        </div>

        {vaultsLoading ? (
          <p>Loading vaults...</p>
        ) : vaults.length === 0 ? (
          <p style={styles.noVaults}>No vaults deployed yet</p>
        ) : (
          <div style={styles.vaultsList}>
            {vaults.map((vault, index) => {
              const validation = vaultValidations.get(vault);
              const isExpanded = expandedVaults.has(vault);

              return (
                <div key={vault} style={styles.vaultItem}>
                  <div style={styles.vaultHeader}>
                    <div style={{ flex: 1 }}>
                      <div style={{ marginBottom: '4px' }}>
                        <strong>Vault {index + 1}:</strong>{' '}
                        <code style={styles.code}>{vault}</code>
                      </div>
                      <div style={styles.validationBadge}>
                        {!validation && isValidating ? (
                          <span style={{ ...styles.badge, ...styles.badgeValidating }}>⏳ Validating...</span>
                        ) : validation ? (
                          validation.isValid ? (
                            <span style={{ ...styles.badge, ...styles.badgeValid }}>✅ Valid LSP9 Vault</span>
                          ) : (
                            <span style={{ ...styles.badge, ...styles.badgeInvalid }}>
                              ❌ {getValidationSummary(validation).replace('❌ ', '')}
                            </span>
                          )
                        ) : null}
                      </div>
                    </div>
                    <div style={styles.vaultActions}>
                      {network && (
                        <a
                          href={`${network.explorer}/address/${vault}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={styles.link}
                        >
                          Explorer →
                        </a>
                      )}
                      <button
                        onClick={() => diagnoseVaultProxy(vault)}
                        disabled={diagnosingVault === vault}
                        style={{
                          ...styles.diagnoseButton,
                          ...(diagnosingVault === vault ? styles.buttonDisabled : {}),
                        }}
                      >
                        {diagnosingVault === vault ? '🔍 Diagnosing...' : '🔍 Diagnose'}
                      </button>
                      {validation && (
                        <button
                          onClick={() => toggleVaultExpanded(vault)}
                          style={styles.expandButton}
                        >
                          {isExpanded ? '▲ Hide Details' : '▼ Show Details'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expanded Validation Details */}
                  {isExpanded && validation && (
                    <div style={styles.validationDetails}>
                      <h4 style={styles.detailsTitle}>Validation Results</h4>
                      <div style={styles.checksList}>
                        <div style={styles.checkItem}>
                          {validation.checks.supportsERC165 ? '✅' : '❌'} ERC165 Support
                        </div>
                        <div style={styles.checkItem}>
                          {validation.checks.supportsLSP9 ? '✅' : '❌'} LSP9 Vault Interface (0x28af17e6)
                        </div>
                        <div style={styles.checkItem}>
                          {validation.checks.supportsERC725X ? '✅' : '❌'} ERC725X Interface (0x7545acac)
                        </div>
                        <div style={styles.checkItem}>
                          {validation.checks.supportsERC725Y ? '✅' : '❌'} ERC725Y Interface (0x629aa694)
                        </div>
                        <div style={styles.checkItem}>
                          {validation.checks.supportsLSP1 ? '✅' : '❌'} LSP1 Universal Receiver (0x6bb56a14)
                        </div>
                        <div style={styles.checkItem}>
                          {validation.checks.supportsLSP14 ? '✅' : '❌'} LSP14 Ownable2Step (0x94be5999)
                        </div>
                        <div style={styles.checkItem}>
                          {validation.checks.supportsLSP17 ? '✅' : '❌'} LSP17 Extendable (0xa918fa6b)
                        </div>
                        <div style={styles.checkItem}>
                          {validation.checks.hasOwner ? '✅' : '❌'} Has owner() function
                        </div>
                        <div style={styles.checkItem}>
                          {validation.checks.isInitialized ? '✅' : '❌'} Initialized
                          {validation.owner && ` (Owner: ${validation.owner.slice(0, 10)}...${validation.owner.slice(-8)})`}
                        </div>
                      </div>

                      {validation.errors.length > 0 && (
                        <div style={styles.errorsList}>
                          <h5 style={styles.errorsTitle}>Issues Found:</h5>
                          {validation.errors.map((error, idx) => (
                            <div key={idx} style={styles.errorItem}>• {error}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Diagnostic Results */}
                  {isExpanded && diagnosticResults.has(vault) && (() => {
                    const diagnostic = diagnosticResults.get(vault);
                    if (diagnostic?.error) {
                      return (
                        <div style={styles.diagnosticSection}>
                          <h4 style={styles.detailsTitle}>🔍 Diagnostic Error</h4>
                          <div style={styles.errorsList}>
                            <div style={styles.errorItem}>{diagnostic.error}</div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div style={styles.diagnosticSection}>
                        <h4 style={styles.detailsTitle}>🔍 Proxy Diagnostics</h4>

                        {/* Proxy Info */}
                        <div style={styles.diagnosticGroup}>
                          <h5 style={styles.diagnosticGroupTitle}>Proxy Contract</h5>
                          <div style={styles.diagnosticItem}>
                            <span style={styles.diagnosticLabel}>Has Code:</span>
                            <span style={diagnostic.proxyHasCode ? styles.diagnosticSuccess : styles.diagnosticError}>
                              {diagnostic.proxyHasCode ? '✅ Yes' : '❌ No'}
                            </span>
                          </div>
                          <div style={styles.diagnosticItem}>
                            <span style={styles.diagnosticLabel}>Bytecode Length:</span>
                            <span>{diagnostic.proxyBytecodeLength} chars</span>
                          </div>
                          <div style={styles.diagnosticItem}>
                            <span style={styles.diagnosticLabel}>Is EIP-1167 Proxy:</span>
                            <span style={diagnostic.isMinimalProxy ? styles.diagnosticSuccess : styles.diagnosticError}>
                              {diagnostic.isMinimalProxy ? '✅ Yes' : '❌ No'}
                            </span>
                          </div>
                          {diagnostic.proxyBytecode && (
                            <div style={styles.diagnosticItem}>
                              <span style={styles.diagnosticLabel}>Bytecode:</span>
                              <code style={styles.diagnosticCode}>{diagnostic.proxyBytecode.slice(0, 100)}...</code>
                            </div>
                          )}
                        </div>

                        {/* Implementation Info */}
                        <div style={styles.diagnosticGroup}>
                          <h5 style={styles.diagnosticGroupTitle}>Implementation Contract</h5>
                          <div style={styles.diagnosticItem}>
                            <span style={styles.diagnosticLabel}>Expected:</span>
                            <code style={styles.diagnosticCode}>{diagnostic.expectedImplementation || 'Not set'}</code>
                          </div>
                          <div style={styles.diagnosticItem}>
                            <span style={styles.diagnosticLabel}>Extracted from Proxy:</span>
                            <code style={styles.diagnosticCode}>{diagnostic.extractedImplementation || 'None'}</code>
                          </div>
                          <div style={styles.diagnosticItem}>
                            <span style={styles.diagnosticLabel}>Addresses Match:</span>
                            <span style={diagnostic.implementationMatches ? styles.diagnosticSuccess : styles.diagnosticError}>
                              {diagnostic.implementationMatches === null ? '⚠️ N/A' : diagnostic.implementationMatches ? '✅ Yes' : '❌ No'}
                            </span>
                          </div>
                          <div style={styles.diagnosticItem}>
                            <span style={styles.diagnosticLabel}>Implementation Has Code:</span>
                            <span style={diagnostic.implementationHasCode ? styles.diagnosticSuccess : styles.diagnosticError}>
                              {diagnostic.implementationHasCode === null ? '⚠️ N/A' : diagnostic.implementationHasCode ? '✅ Yes' : '❌ No'}
                            </span>
                          </div>
                        </div>

                        {/* Implementation Validation */}
                        {diagnostic.implementationValidation && (
                          <div style={styles.diagnosticGroup}>
                            <h5 style={styles.diagnosticGroupTitle}>Implementation LSP9 Validation</h5>
                            <div style={styles.diagnosticItem}>
                              <span style={styles.diagnosticLabel}>Is Valid LSP9:</span>
                              <span style={diagnostic.implementationValidation.isValid ? styles.diagnosticSuccess : styles.diagnosticError}>
                                {diagnostic.implementationValidation.isValid ? '✅ Yes' : '❌ No'}
                              </span>
                            </div>
                            <div style={styles.diagnosticItem}>
                              <span style={styles.diagnosticLabel}>Owner:</span>
                              <code style={styles.diagnosticCode}>{diagnostic.implementationValidation.owner || 'None'}</code>
                            </div>

                            <div style={{ marginTop: '8px' }}>
                              <strong style={{ fontSize: '13px' }}>Interface Checks:</strong>
                              <div style={{ marginTop: '4px', paddingLeft: '12px' }}>
                                {Object.entries(diagnostic.implementationValidation.checks).map(([key, value]) => (
                                  <div key={key} style={{ fontSize: '12px', marginBottom: '2px' }}>
                                    {value ? '✅' : '❌'} {key}
                                  </div>
                                ))}
                              </div>
                            </div>

                            {diagnostic.implementationValidation.errors.length > 0 && (
                              <div style={{ marginTop: '8px' }}>
                                <strong style={{ fontSize: '13px', color: '#856404' }}>Implementation Errors:</strong>
                                {diagnostic.implementationValidation.errors.map((error: string, idx: number) => (
                                  <div key={idx} style={{ fontSize: '12px', color: '#856404', marginTop: '4px' }}>
                                    • {error}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// Inline styles for simplicity
const styles: { [key: string]: React.CSSProperties } = {
  container: {
    maxWidth: '800px',
    margin: '0 auto',
    padding: '20px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  networkInfo: {
    backgroundColor: '#f8f9fa',
    padding: '16px 20px',
    borderRadius: '8px',
    marginBottom: '30px',
    fontSize: '14px',
    border: '1px solid #e9ecef',
  },
  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
  },
  infoLabel: {
    fontWeight: '600',
    color: '#495057',
    minWidth: '120px',
  },
  infoValue: {
    color: '#212529',
    fontFamily: 'monospace',
    fontSize: '13px',
  },
  section: {
    border: '2px solid #e0e0e0',
    borderRadius: '12px',
    padding: '24px',
    marginBottom: '24px',
    backgroundColor: '#fff',
  },
  sectionTitle: {
    fontSize: '20px',
    fontWeight: 'bold',
    marginTop: 0,
    marginBottom: '16px',
    color: '#333',
  },
  button: {
    backgroundColor: '#007bff',
    color: '#fff',
    padding: '12px 24px',
    border: 'none',
    borderRadius: '6px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    marginRight: '10px',
  },
  deployButton: {
    backgroundColor: '#28a745',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
    cursor: 'not-allowed',
  },
  statusGood: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px',
    backgroundColor: '#d4edda',
    borderRadius: '6px',
    color: '#155724',
  },
  statusBad: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '12px',
    backgroundColor: '#f8d7da',
    borderRadius: '6px',
    color: '#721c24',
  },
  statusIcon: {
    fontSize: '24px',
  },
  statusMessage: {
    marginTop: '16px',
    padding: '12px',
    backgroundColor: '#e7f3ff',
    borderRadius: '6px',
    color: '#004085',
  },
  proxyInfo: {
    backgroundColor: '#f0f8ff',
    border: '2px solid #b3d9ff',
    borderRadius: '8px',
    padding: '14px 16px',
    marginBottom: '20px',
  },
  proxyInfoHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '8px',
  },
  proxyInfoIcon: {
    fontSize: '20px',
  },
  proxyInfoTitle: {
    fontWeight: '700',
    fontSize: '15px',
    color: '#0056b3',
  },
  proxyInfoText: {
    fontSize: '14px',
    lineHeight: '1.5',
    color: '#004085',
    margin: '0',
  },
  noVaults: {
    color: '#666',
    fontStyle: 'italic',
    marginTop: '16px',
  },
  vaultsList: {
    marginTop: '20px',
  },
  vaultItem: {
    padding: '14px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    marginBottom: '12px',
    border: '1px solid #dee2e6',
  },
  vaultHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '16px',
  },
  vaultActions: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
    alignItems: 'flex-end',
  },
  validationBadge: {
    marginTop: '8px',
  },
  badge: {
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: '12px',
    fontSize: '13px',
    fontWeight: '600',
  },
  badgeValid: {
    backgroundColor: '#d4edda',
    color: '#155724',
  },
  badgeInvalid: {
    backgroundColor: '#f8d7da',
    color: '#721c24',
  },
  badgeValidating: {
    backgroundColor: '#fff3cd',
    color: '#856404',
  },
  expandButton: {
    backgroundColor: 'transparent',
    color: '#007bff',
    padding: '4px 8px',
    border: '1px solid #007bff',
    borderRadius: '4px',
    fontSize: '13px',
    fontWeight: '500',
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
  },
  diagnoseButton: {
    backgroundColor: 'transparent',
    color: '#6c757d',
    padding: '4px 8px',
    border: '1px solid #6c757d',
    borderRadius: '4px',
    fontSize: '13px',
    fontWeight: '500',
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
  },
  validationDetails: {
    marginTop: '16px',
    paddingTop: '16px',
    borderTop: '1px solid #dee2e6',
  },
  detailsTitle: {
    fontSize: '15px',
    fontWeight: '600',
    marginTop: 0,
    marginBottom: '12px',
    color: '#333',
  },
  checksList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '6px',
  },
  checkItem: {
    fontSize: '14px',
    fontFamily: 'monospace',
    padding: '4px 8px',
    backgroundColor: '#fff',
    borderRadius: '4px',
    border: '1px solid #e9ecef',
  },
  errorsList: {
    marginTop: '16px',
    padding: '12px',
    backgroundColor: '#fff3cd',
    borderRadius: '6px',
    border: '1px solid #ffc107',
  },
  errorsTitle: {
    fontSize: '14px',
    fontWeight: '600',
    marginTop: 0,
    marginBottom: '8px',
    color: '#856404',
  },
  errorItem: {
    fontSize: '13px',
    color: '#856404',
    marginBottom: '4px',
  },
  code: {
    fontFamily: 'monospace',
    fontSize: '13px',
    backgroundColor: '#e9ecef',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  link: {
    color: '#007bff',
    textDecoration: 'none',
    fontSize: '14px',
    fontWeight: '500',
  },
  text: {
    fontSize: '16px',
    color: '#666',
  },
};
