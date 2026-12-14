/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_EMRA_ADDRESS?: string
  readonly VITE_SALE_ADDRESS?: string
  readonly VITE_USDT_ADDRESS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
