'use client';

import { useWallet } from '@/contexts/WalletProvider';
import VaultDeployer from '@/components/VaultDeployer';
import { NETWORKS } from '@/constants/networks';

export default function Home() {
  const { isConnected, connect, disconnect, upAddress, chainId, switchNetwork } = useWallet();

  const handleNetworkSwitch = async (targetChainId: number) => {
    if (!isConnected) {
      alert('Please connect your wallet first');
      return;
    }
    try {
      await switchNetwork(targetChainId);
    } catch (error: any) {
      console.error('Error switching network:', error);
      if (!error.message?.includes('user rejected')) {
        alert('Error switching network: ' + error.message);
      }
    }
  };

  return (
    <main style={styles.main}>
      <header style={styles.header}>
        <h1 style={styles.title}>LUKSO Vault Deployer</h1>
        <p style={styles.subtitle}>
          Deploy and manage LSP9 Vaults for your Universal Profile
        </p>

        <div style={styles.walletButtonContainer}>
          {!isConnected ? (
            <button onClick={connect} style={styles.connectButton}>
              Connect UP Browser Extension
            </button>
          ) : (
            <>
              <button onClick={disconnect} style={styles.disconnectButton}>
                Disconnect ({upAddress?.slice(0, 6)}...{upAddress?.slice(-4)})
              </button>
              {chainId && (
                <div style={styles.networkBadge}>
                  {NETWORKS[chainId]?.name || `Chain ${chainId}`}
                </div>
              )}
            </>
          )}
        </div>
      </header>

      <VaultDeployer />

      <footer style={styles.footer}>
        <div style={styles.footerContent}>
          <div style={styles.networkSelector}>
            <span style={styles.networkLabel}>Network:</span>
            <button
              onClick={() => handleNetworkSwitch(4201)}
              disabled={!isConnected || chainId === 4201}
              style={{
                ...styles.networkButton,
                ...(chainId === 4201 ? styles.networkButtonActive : {}),
                ...(!isConnected ? styles.networkButtonDisabled : {}),
              }}
            >
              {chainId === 4201 && '● '}Testnet
            </button>
            <button
              onClick={() => handleNetworkSwitch(42)}
              disabled={!isConnected || chainId === 42}
              style={{
                ...styles.networkButton,
                ...(chainId === 42 ? styles.networkButtonActive : {}),
                ...(!isConnected ? styles.networkButtonDisabled : {}),
              }}
            >
              {chainId === 42 && '● '}Mainnet
            </button>
          </div>

          <p style={styles.footerLinks}>
            <a href="/admin" style={{ ...styles.link, marginRight: '16px' }}>
              🔧 Admin Panel
            </a>
            {' | '}
            Built with{' '}
            <a
              href="https://docs.lukso.tech/"
              target="_blank"
              rel="noopener noreferrer"
              style={styles.link}
            >
              LUKSO
            </a>
            {' | '}
            Requires{' '}
            <a
              href="https://chromewebstore.google.com/detail/universal-profiles/abpickdkkbnbcoepogfhkhennhfhehfn"
              target="_blank"
              rel="noopener noreferrer"
              style={styles.link}
            >
              UP Browser Extension
            </a>
          </p>
        </div>
      </footer>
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
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  subtitle: {
    fontSize: '18px',
    color: '#666',
    marginBottom: '24px',
  },
  walletButtonContainer: {
    marginTop: '24px',
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: '12px',
  },
  networkBadge: {
    backgroundColor: '#e7f3ff',
    color: '#004085',
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: '600',
    border: '1px solid #b8daff',
  },
  connectButton: {
    backgroundColor: '#007bff',
    color: '#fff',
    padding: '14px 28px',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(0, 123, 255, 0.3)',
    transition: 'all 0.2s',
  },
  disconnectButton: {
    backgroundColor: '#6c757d',
    color: '#fff',
    padding: '14px 28px',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  footer: {
    textAlign: 'center' as const,
    marginTop: '60px',
    padding: '20px',
    color: '#666',
    fontSize: '14px',
    borderTop: '1px solid #e0e0e0',
  },
  footerContent: {
    maxWidth: '800px',
    margin: '0 auto',
  },
  footerLinks: {
    marginTop: '16px',
    marginBottom: '0',
  },
  networkSelector: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    marginBottom: '12px',
  },
  networkLabel: {
    fontWeight: '600',
    color: '#333',
  },
  networkButton: {
    backgroundColor: '#f8f9fa',
    color: '#495057',
    padding: '8px 16px',
    border: '1px solid #dee2e6',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  networkButtonActive: {
    backgroundColor: '#007bff',
    color: '#fff',
    borderColor: '#007bff',
    fontWeight: '600',
  },
  networkButtonDisabled: {
    backgroundColor: '#e9ecef',
    color: '#adb5bd',
    cursor: 'not-allowed',
  },
  link: {
    color: '#007bff',
    textDecoration: 'none',
    fontWeight: '500',
  },
};
