'use client';

import { useState, useEffect } from 'react';
import { BrowserProvider } from 'ethers';
import { useWallet } from '@/contexts/WalletProvider';
import { checkMissingPermissions, grantPermissions } from '@/utils/permissions';
import { deployVault } from '@/utils/vaultDeployment';
import { registerVault, getRegisteredVaults, isVaultRegistered } from '@/utils/vaultRegistry';
import { NETWORKS } from '@/constants/networks';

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
    } catch (error: any) {
      console.error('Error loading vaults:', error);
    } finally {
      setVaultsLoading(false);
    }
  };

  const handleDeployVault = async () => {
    if (!upAddress || !window.lukso) return;

    // Check permissions first
    if (missingPermissions.length > 0) {
      alert('Please grant the required permissions first');
      return;
    }

    setIsDeploying(true);
    setDeploymentStatus('Deploying vault...');

    try {
      const provider = new BrowserProvider(window.lukso);

      // Deploy vault
      setDeploymentStatus('Deploying LSP9 Vault...');
      const vaultAddress = await deployVault(provider, upAddress);

      // Check if already registered
      setDeploymentStatus('Checking vault registration...');
      const alreadyRegistered = await isVaultRegistered(provider, upAddress, vaultAddress);

      if (!alreadyRegistered) {
        // Register vault
        setDeploymentStatus('Registering vault with UP...');
        await registerVault(provider, upAddress, vaultAddress);
      }

      setDeploymentStatus(`Vault deployed successfully! Address: ${vaultAddress}`);

      // Refresh vaults list
      await loadVaults();

      // Clear status after 5 seconds
      setTimeout(() => setDeploymentStatus(''), 5000);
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
        <div style={{ ...styles.infoRow, marginBottom: 0 }}>
          <span style={styles.infoLabel}>Controller:</span>
          <code style={styles.infoValue}>{controllerAddress?.slice(0, 10)}...{controllerAddress?.slice(-8)}</code>
        </div>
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
            <p>{deploymentStatus}</p>
          </div>
        )}
      </div>

      {/* Section 3: Deployed Vaults */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>3. Your Deployed Vaults</h2>

        <button
          onClick={loadVaults}
          disabled={vaultsLoading}
          style={styles.button}
        >
          {vaultsLoading ? 'Loading...' : 'Refresh Vaults'}
        </button>

        {vaultsLoading ? (
          <p>Loading vaults...</p>
        ) : vaults.length === 0 ? (
          <p style={styles.noVaults}>No vaults deployed yet</p>
        ) : (
          <div style={styles.vaultsList}>
            {vaults.map((vault, index) => (
              <div key={vault} style={styles.vaultItem}>
                <div>
                  <strong>Vault {index + 1}:</strong>{' '}
                  <code style={styles.code}>{vault}</code>
                </div>
                {network && (
                  <a
                    href={`${network.explorer}/address/${vault}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={styles.link}
                  >
                    View on Explorer →
                  </a>
                )}
              </div>
            ))}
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
  noVaults: {
    color: '#666',
    fontStyle: 'italic',
    marginTop: '16px',
  },
  vaultsList: {
    marginTop: '20px',
  },
  vaultItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    marginBottom: '12px',
    border: '1px solid #dee2e6',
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
