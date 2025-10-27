'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { BrowserProvider, verifyMessage } from 'ethers';
import { SiweMessage } from 'siwe';
import { NETWORKS } from '@/constants/networks';

interface WalletContextType {
  upAddress: string | null;
  controllerAddress: string | null;
  chainId: number | null;
  isConnected: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchNetwork: (targetChainId: number) => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [upAddress, setUpAddress] = useState<string | null>(null);
  const [controllerAddress, setControllerAddress] = useState<string | null>(
    null
  );
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const connect = async () => {
    if (!window.lukso) {
      throw new Error(
        'UP Browser Extension not found. Please install it from https://chromewebstore.google.com/detail/universal-profiles/abpickdkkbnbcoepogfhkhennhfhehfn'
      );
    }

    const provider = new BrowserProvider(window.lukso);
    const accounts = await provider.send('eth_requestAccounts', []);
    const up = accounts[0];
    const currentChainId = Number(await provider.send('eth_chainId', []));

    // Sign message to get controller address
    const siweMessage = new SiweMessage({
      domain: window.location.host,
      uri: window.location.origin,
      address: up,
      statement: 'Sign in to deploy LUKSO vaults',
      version: '1',
      chainId: currentChainId,
    }).prepareMessage();

    const signature = await provider.send('personal_sign', [siweMessage, up]);
    const controller = verifyMessage(siweMessage, signature);

    setUpAddress(up);
    setControllerAddress(controller);
    setChainId(currentChainId);
    setIsConnected(true);

    // Store in localStorage
    localStorage.setItem(
      'walletData',
      JSON.stringify({ upAddress: up, controllerAddress: controller })
    );
  };

  const disconnect = () => {
    setUpAddress(null);
    setControllerAddress(null);
    setChainId(null);
    setIsConnected(false);
    localStorage.removeItem('walletData');
  };

  const switchNetwork = async (targetChainId: number) => {
    if (!window.lukso) {
      throw new Error('UP Browser Extension not found');
    }

    const network = NETWORKS[targetChainId];
    if (!network) {
      throw new Error(`Network with chain ID ${targetChainId} not supported`);
    }

    try {
      const provider = new BrowserProvider(window.lukso);

      // Try to switch to the network
      await provider.send('wallet_switchEthereumChain', [
        { chainId: `0x${targetChainId.toString(16)}` },
      ]);

      setChainId(targetChainId);
    } catch (error: any) {
      // If network doesn't exist in wallet, add it
      if (error.code === 4902) {
        try {
          const provider = new BrowserProvider(window.lukso);
          await provider.send('wallet_addEthereumChain', [
            {
              chainId: `0x${targetChainId.toString(16)}`,
              chainName: network.name,
              rpcUrls: [network.rpcUrl],
              nativeCurrency: {
                name: network.token,
                symbol: network.token,
                decimals: 18,
              },
              blockExplorerUrls: [network.explorer],
            },
          ]);
          setChainId(targetChainId);
        } catch (addError) {
          console.error('Error adding network:', addError);
          throw addError;
        }
      } else {
        throw error;
      }
    }
  };

  // Restore session on mount
  useEffect(() => {
    const restoreSession = async () => {
      const stored = localStorage.getItem('walletData');
      if (!stored || !window.lukso) return;

      try {
        const { upAddress: storedUp, controllerAddress: storedController } =
          JSON.parse(stored);
        const provider = new BrowserProvider(window.lukso);
        const accounts = await provider.send('eth_accounts', []);

        if (accounts.includes(storedUp)) {
          setUpAddress(storedUp);
          setControllerAddress(storedController);
          const currentChainId = Number(await provider.send('eth_chainId', []));
          setChainId(currentChainId);
          setIsConnected(true);
        } else {
          localStorage.removeItem('walletData');
        }
      } catch (error) {
        console.error('Error restoring session:', error);
        localStorage.removeItem('walletData');
      }
    };

    restoreSession();
  }, []);

  // Listen to account and network changes
  useEffect(() => {
    if (!window.lukso) return;

    const handleAccountsChanged = async (accounts: string[]) => {
      console.log('Accounts changed:', accounts);
      if (accounts.length === 0) {
        // No accounts connected, disconnect
        disconnect();
      } else if (isConnected && accounts[0] !== upAddress) {
        // Account switched to a different one, reconnect
        console.log('Account changed, reconnecting...');
        try {
          // Clear old data first
          disconnect();
          // Reconnect with new account
          await connect();
        } catch (error) {
          console.error('Error reconnecting after account change:', error);
        }
      }
    };

    const handleChainChanged = (chainIdHex: string) => {
      const newChainId = Number(chainIdHex);
      console.log('Chain changed:', newChainId);
      setChainId(newChainId);

      // Reload the page on network change to ensure fresh state
      // This is the recommended approach for network changes
      window.location.reload();
    };

    window.lukso.on('accountsChanged', handleAccountsChanged);
    window.lukso.on('chainChanged', handleChainChanged);

    return () => {
      window.lukso.removeListener('accountsChanged', handleAccountsChanged);
      window.lukso.removeListener('chainChanged', handleChainChanged);
    };
  }, [upAddress, isConnected]);

  return (
    <WalletContext.Provider
      value={{
        upAddress,
        controllerAddress,
        chainId,
        isConnected,
        connect,
        disconnect,
        switchNetwork,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};
