interface NetworkInfo {
  name: string;
  chainId: number;
  rpcUrl: string;
  ipfsGateway: string;
  explorer: string;
  token: string;
}

export const NETWORKS: { [key: number]: NetworkInfo } = {
  42: {
    name: 'LUKSO Mainnet',
    chainId: 42,
    rpcUrl: 'https://42.rpc.thirdweb.com',
    ipfsGateway: 'https://api.universalprofile.cloud/ipfs',
    explorer: 'https://explorer.execution.mainnet.lukso.network',
    token: 'LYX',
  },
  4201: {
    name: 'LUKSO Testnet',
    chainId: 4201,
    rpcUrl: 'https://4201.rpc.thirdweb.com',
    ipfsGateway: 'https://api.universalprofile.cloud/ipfs',
    explorer: 'https://explorer.execution.testnet.lukso.network',
    token: 'LYXt',
  },
};
