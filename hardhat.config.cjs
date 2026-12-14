require('dotenv').config()
require('@nomicfoundation/hardhat-ethers')
require('@nomicfoundation/hardhat-verify')

const { PRIVATE_KEY, POLYGON_RPC_URL, AMOY_RPC_URL, POLYGONSCAN_API_KEY } = process.env

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: '0.8.26',
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
  networks: {
    hardhat: {},
    // Testnet de Polygon (pruebas gratis con POL de faucet)
    amoy: {
      url: AMOY_RPC_URL || 'https://polygon-amoy-bor-rpc.publicnode.com',
      chainId: 80002,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
    },
    // Polygon mainnet (red de producción)
    polygon: {
      url: POLYGON_RPC_URL || 'https://polygon.drpc.org',
      chainId: 137,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
    },
  },
  etherscan: {
    apiKey: {
      polygon: POLYGONSCAN_API_KEY || '',
      polygonAmoy: POLYGONSCAN_API_KEY || '',
    },
  },
}
