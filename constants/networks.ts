interface NetworkInfo {
  name: string;
  chainId: number;
  rpcUrl: string;
  ipfsGateway: string;
  explorer: string;
  token: string;
  vaultImplementation?: string; // Pre-deployed LSP9Vault implementation for proxy pattern
}

export const NETWORKS: { [key: number]: NetworkInfo } = {
  42: {
    name: 'LUKSO Mainnet',
    chainId: 42,
    rpcUrl: 'https://42.rpc.thirdweb.com',
    ipfsGateway: 'https://api.universalprofile.cloud/ipfs',
    explorer: 'https://explorer.execution.mainnet.lukso.network',
    token: 'LYX',
    // Implementation will be deployed on first vault creation if not set
    vaultImplementation: "0x137f75c7e05aecf4cbbae0141cf624edbbe6c54c",
  },
  4201: {
    name: 'LUKSO Testnet',
    chainId: 4201,
    rpcUrl: 'https://4201.rpc.thirdweb.com',
    ipfsGateway: 'https://api.universalprofile.cloud/ipfs',
    explorer: 'https://explorer.execution.testnet.lukso.network',
    token: 'LYXt',
    // Implementation will be deployed on first vault creation if not set
    vaultImplementation: "0x392e18585b89bd795204c634cce5878f1cf40a58",
  },
};
