import { http, createConfig } from 'wagmi'
import { polygon } from 'wagmi/chains'
import { injected } from 'wagmi/connectors'
import { QueryClient } from '@tanstack/react-query'
import { DEPLOYED } from './deployed'

/** Configuración wagmi — red Polygon, billeteras inyectadas (MetaMask, etc.) */
export const wagmiConfig = createConfig({
  chains: [polygon],
  connectors: [injected({ shimDisconnect: true })],
  transports: {
    [polygon.id]: http(
      import.meta.env.VITE_POLYGON_RPC_URL || 'https://polygon.drpc.org'
    ),
  },
})

export const queryClient = new QueryClient()

// USDT oficial en Polygon mainnet (6 decimales)
export const USDT_ADDRESS = (import.meta.env.VITE_USDT_ADDRESS ||
  DEPLOYED.usdt ||
  '0xc2132D05D31c914a87C6611C10748AEb04B58e8F') as `0x${string}`

export const EMRA_ADDRESS = (import.meta.env.VITE_EMRA_ADDRESS || DEPLOYED.emra) as
  | `0x${string}`
  | undefined
export const SALE_ADDRESS = (import.meta.env.VITE_SALE_ADDRESS || DEPLOYED.sale) as
  | `0x${string}`
  | undefined

/** El swap está en modo real solo cuando las direcciones están configuradas */
export const SWAP_LIVE = Boolean(SALE_ADDRESS && EMRA_ADDRESS)
