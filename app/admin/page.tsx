'use client';

import { useState } from 'react';
import { BrowserProvider } from 'ethers';
import { useWallet } from '@/contexts/WalletProvider';
import {
  deployImplementationOnly,
  setImplementationAddress,
  getImplementationAddress,
  clearImplementation,
} from '@/utils/proxyDeployment';
import { NETWORKS } from '@/constants/networks';
import Link from 'next/link';

export default function AdminPage() {
  const { isConnected, upAddress, chainId } = useWallet();
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentStatus, setDeploymentStatus] = useState('');
  const [manualAddress, setManualAddress] = useState('');
  const [error, setError] = useState('');

  const network = chainId ? NETWORKS[chainId] : null;
  const currentImplementation = chainId
    ? getImplementationAddress(chainId)
    : null;

  const handleDeployImplementation = async () => {
    if (!chainId || !window.lukso) return;

    setIsDeploying(true);
    setDeploymentStatus('Deploying implementation contract...');
    setError('');

    try {
      const provider = new BrowserProvider(window.lukso);
      const implementationAddress = await deployImplementationOnly(
        provider,
        chainId
      );

      setDeploymentStatus(
        `✅ Implementation deployed successfully!\n\nAddress: ${implementationAddress}\n\nUsers can now deploy vaults for only ~45k gas!`
      );
    } catch (err: any) {
      console.error('Error deploying implementation:', err);
      setDeploymentStatus('');
      setError(err.message);
    } finally {
      setIsDeploying(false);
    }
  };

  const handleSetManualAddress = () => {
    if (!chainId) return;

    try {
      setImplementationAddress(chainId, manualAddress);
      setDeploymentStatus(
        `✅ Implementation address set successfully!\n\nAddress: ${manualAddress}\n\nUsers can now deploy vaults using this implementation.`
      );
      setError('');
      setManualAddress('');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleClearImplementation = () => {
    if (!chainId) return;

    if (
      confirm(
        'Are you sure you want to clear the implementation? This will force a new deployment on the next vault creation.'
      )
    ) {
      clearImplementation(chainId);
      setDeploymentStatus('');
      setError('');
      alert('Implementation cleared. A new one will be deployed on next vault creation.');
    }
  };

  if (!isConnected) {
    return (
      <main style={styles.main}>
        <header style={styles.header}>
          <h1 style={styles.title}>🔧 Admin Panel</h1>
          <p style={styles.subtitle}>
            Please connect your UP Browser Extension to continue
          </p>
          <Link href="/" style={styles.backLink}>
            ← Back to Home
          </Link>
        </header>
      </main>
    );
  }

  return (
    <main style={styles.main}>
      <header style={styles.header}>
        <h1 style={styles.title}>🔧 Admin Panel</h1>
        <p style={styles.subtitle}>Deploy and manage vault implementations</p>
        <Link href="/" style={styles.backLink}>
          ← Back to Home
        </Link>
      </header>

      <div style={styles.container}>
        {/* Network Info */}
        <div style={styles.infoBox}>
          <h3 style={styles.infoTitle}>Current Network</h3>
          <p>
            <strong>Network:</strong> {network?.name}
          </p>
          <p>
            <strong>Chain ID:</strong> {chainId}
          </p>
          <p>
            <strong>Your UP:</strong>{' '}
            {upAddress?.slice(0, 10)}...{upAddress?.slice(-8)}
          </p>
        </div>

        {/* Implementation Status */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Implementation Status</h2>

          {currentImplementation ? (
            <div style={styles.statusGood}>
              <span style={styles.statusIcon}>✅</span>
              <div>
                <p>
                  <strong>Implementation deployed</strong>
                </p>
                <p style={styles.addressText}>
                  Address: <code style={styles.code}>{currentImplementation}</code>
                </p>
                {network && (
                  <a
                    href={`${network.explorer}/address/${currentImplementation}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={styles.explorerLink}
                  >
                    View on Explorer →
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div style={styles.statusBad}>
              <span style={styles.statusIcon}>❌</span>
              <div>
                <p>
                  <strong>No implementation deployed</strong>
                </p>
                <p>First user to deploy a vault will deploy the implementation</p>
              </div>
            </div>
          )}
        </div>

        {/* Deploy Implementation */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Deploy Implementation</h2>

          <div style={styles.infoBox}>
            <p style={styles.infoText}>
              <strong>💡 Why deploy as admin?</strong>
            </p>
            <p style={styles.infoText}>
              By deploying the implementation yourself, all users will only pay ~45k gas
              for vault deployments instead of ~845k for the first user.
            </p>
            <p style={styles.infoText}>
              <strong>Cost:</strong> ~800k gas (~$2-10 depending on gas prices)
            </p>
          </div>

          <button
            onClick={handleDeployImplementation}
            disabled={isDeploying || !!currentImplementation}
            style={{
              ...styles.button,
              ...styles.deployButton,
              ...(isDeploying || currentImplementation
                ? styles.buttonDisabled
                : {}),
            }}
          >
            {isDeploying
              ? 'Deploying...'
              : currentImplementation
              ? 'Implementation Already Deployed'
              : 'Deploy Implementation'}
          </button>

          {currentImplementation && (
            <button
              onClick={handleClearImplementation}
              style={{ ...styles.button, ...styles.dangerButton }}
            >
              Clear Implementation
            </button>
          )}
        </div>

        {/* Manual Address Entry */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Set Implementation Manually</h2>

          <div style={styles.infoBox}>
            <p style={styles.infoText}>
              If you deployed the implementation outside this app, you can set its
              address here.
            </p>
          </div>

          <input
            type="text"
            value={manualAddress}
            onChange={(e) => setManualAddress(e.target.value)}
            placeholder="0x..."
            style={styles.input}
            disabled={isDeploying}
          />

          <button
            onClick={handleSetManualAddress}
            disabled={!manualAddress || isDeploying}
            style={{
              ...styles.button,
              ...(!manualAddress || isDeploying ? styles.buttonDisabled : {}),
            }}
          >
            Set Implementation Address
          </button>
        </div>

        {/* Status Messages */}
        {deploymentStatus && (
          <div style={styles.statusMessage}>
            <p style={{ whiteSpace: 'pre-line' }}>{deploymentStatus}</p>
          </div>
        )}

        {error && (
          <div style={styles.errorMessage}>
            <p>
              <strong>Error:</strong> {error}
            </p>
          </div>
        )}

        {/* Info Section */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>How It Works</h2>

          <div style={styles.infoList}>
            <div style={styles.infoListItem}>
              <span style={styles.stepNumber}>1</span>
              <div>
                <strong>Deploy Implementation</strong>
                <p style={styles.stepText}>
                  Deploy the LSP9Vault implementation contract (~800k gas)
                </p>
              </div>
            </div>

            <div style={styles.infoListItem}>
              <span style={styles.stepNumber}>2</span>
              <div>
                <strong>Users Deploy Proxies</strong>
                <p style={styles.stepText}>
                  All users now deploy minimal proxies (~45k gas each)
                </p>
              </div>
            </div>

            <div style={styles.infoListItem}>
              <span style={styles.stepNumber}>3</span>
              <div>
                <strong>94% Gas Savings</strong>
                <p style={styles.stepText}>
                  Every user saves ~755k gas on vault deployment!
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  main: {
    minHeight: '100vh',
    padding: '20px',
    backgroundColor: '#f9fafb',
  },
  header: {
    textAlign: 'center' as const,
    maxWidth: '800px',
    margin: '0 auto 40px',
    paddingTop: '20px',
  },
  title: {
    fontSize: '36px',
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: '8px',
  },
  subtitle: {
    fontSize: '18px',
    color: '#666',
    marginBottom: '16px',
  },
  backLink: {
    display: 'inline-block',
    color: '#007bff',
    textDecoration: 'none',
    fontSize: '16px',
    fontWeight: '500',
    marginTop: '16px',
  },
  container: {
    maxWidth: '800px',
    margin: '0 auto',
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
  infoBox: {
    backgroundColor: '#f8f9fa',
    border: '1px solid #dee2e6',
    borderRadius: '8px',
    padding: '16px',
    marginBottom: '20px',
  },
  infoTitle: {
    fontSize: '16px',
    fontWeight: 'bold',
    marginTop: 0,
    marginBottom: '12px',
    color: '#495057',
  },
  infoText: {
    fontSize: '14px',
    lineHeight: '1.6',
    color: '#495057',
    marginBottom: '8px',
  },
  statusGood: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    padding: '16px',
    backgroundColor: '#d4edda',
    borderRadius: '8px',
    color: '#155724',
  },
  statusBad: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    padding: '16px',
    backgroundColor: '#f8d7da',
    borderRadius: '8px',
    color: '#721c24',
  },
  statusIcon: {
    fontSize: '24px',
  },
  addressText: {
    fontSize: '14px',
    marginTop: '8px',
    wordBreak: 'break-all' as const,
  },
  code: {
    fontFamily: 'monospace',
    fontSize: '12px',
    backgroundColor: '#e9ecef',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  explorerLink: {
    display: 'inline-block',
    marginTop: '12px',
    color: '#007bff',
    textDecoration: 'none',
    fontSize: '14px',
    fontWeight: '500',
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
    marginBottom: '10px',
  },
  deployButton: {
    backgroundColor: '#28a745',
  },
  dangerButton: {
    backgroundColor: '#dc3545',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
    cursor: 'not-allowed',
  },
  input: {
    width: '100%',
    padding: '12px',
    fontSize: '14px',
    border: '1px solid #dee2e6',
    borderRadius: '6px',
    marginBottom: '12px',
    fontFamily: 'monospace',
    boxSizing: 'border-box' as const,
  },
  statusMessage: {
    padding: '16px',
    backgroundColor: '#d1ecf1',
    borderRadius: '8px',
    color: '#0c5460',
    marginBottom: '24px',
  },
  errorMessage: {
    padding: '16px',
    backgroundColor: '#f8d7da',
    borderRadius: '8px',
    color: '#721c24',
    marginBottom: '24px',
  },
  infoList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '16px',
  },
  infoListItem: {
    display: 'flex',
    gap: '16px',
    alignItems: 'flex-start',
  },
  stepNumber: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: '#007bff',
    color: '#fff',
    fontWeight: 'bold',
    fontSize: '16px',
    flexShrink: 0,
  },
  stepText: {
    fontSize: '14px',
    color: '#666',
    margin: '4px 0 0 0',
  },
};
