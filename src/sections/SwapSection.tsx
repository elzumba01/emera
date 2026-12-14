import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDownUp,
  CheckCircle2,
  ExternalLink,
  Gem,
  Info,
  Loader2,
  Wallet,
} from 'lucide-react'
import { useAccount, useConnect, useReadContract, useSwitchChain, useWriteContract } from 'wagmi'
import { waitForTransactionReceipt } from 'wagmi/actions'
import { polygon } from 'wagmi/chains'
import { formatUnits, parseUnits } from 'viem'
import Reveal from '../components/Reveal'
import Particles from '../components/Particles'
import { erc20Abi, emraSaleAbi } from '../lib/abi'
import {
  EMRA_ADDRESS,
  SALE_ADDRESS,
  SWAP_LIVE,
  USDT_ADDRESS,
  wagmiConfig,
} from '../lib/web3'

type Direction = 'buy' | 'sell'

function TokenPill({ symbol, label }: { symbol: 'USDT' | 'EMRA'; label: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-full border border-emerald-400/25 bg-[#062017] px-4 py-2">
      {symbol === 'USDT' ? (
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#26a17b] text-xs font-black text-white">
          ₮
        </span>
      ) : (
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-700">
          <Gem className="h-4 w-4 text-emerald-950" />
        </span>
      )}
      <div className="leading-tight">
        <p className="text-sm font-bold text-emerald-50">{symbol}</p>
        <p className="text-[10px] text-emerald-200/50">{label}</p>
      </div>
    </div>
  )
}

function AmountField({
  label,
  right,
  value,
  onChange,
  token,
  tokenLabel,
}: {
  label: string
  right: string
  value: string
  onChange?: (v: string) => void
  token: 'USDT' | 'EMRA'
  tokenLabel: string
}) {
  return (
    <div className="rounded-2xl border border-emerald-500/15 bg-[#04150e]/80 p-4">
      <div className="mb-2 flex items-center justify-between text-xs text-emerald-200/50">
        <span>{label}</span>
        <span>{right}</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        {onChange ? (
          <input
            type="text"
            inputMode="decimal"
            value={value}
            onChange={(e) => {
              const v = e.target.value
              if (/^\d*([.,]\d*)?$/.test(v)) onChange(v)
            }}
            placeholder="0.0"
            className="w-full bg-transparent text-3xl font-bold text-emerald-50 outline-none placeholder:text-emerald-100/20"
          />
        ) : (
          <AnimatePresence mode="wait">
            <motion.span
              key={value + token}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className={`w-full truncate text-3xl font-bold ${
                value ? 'text-emerald-50' : 'text-emerald-100/20'
              }`}
            >
              {value || '0.0'}
            </motion.span>
          </AnimatePresence>
        )}
        <TokenPill symbol={token} label={tokenLabel} />
      </div>
    </div>
  )
}

function RateDetails({ live }: { live: boolean }) {
  return (
    <div className="mt-5 space-y-2 rounded-xl bg-emerald-500/5 p-4 text-xs">
      <div className="flex justify-between text-emerald-100/60">
        <span>Tasa de cambio</span>
        <span className="font-semibold text-emerald-300">1 EMRA = 1 USDT</span>
      </div>
      <div className="flex justify-between text-emerald-100/60">
        <span>Red</span>
        <span className="font-semibold text-emerald-300">
          {live ? 'Polygon' : 'Polygon (ERC-20)'}
        </span>
      </div>
      <div className="flex justify-between text-emerald-100/60">
        <span>Respaldo</span>
        <span className="font-semibold text-gold-gradient">100% esmeraldas reales</span>
      </div>
    </div>
  )
}

/* ════════════════════ MODO EN VIVO (contrato desplegado) ════════════════════ */

function LiveSwap() {
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState<'approve' | 'buy' | null>(null)
  const [txHash, setTxHash] = useState<`0x${string}` | null>(null)
  const [error, setError] = useState<string | null>(null)

  const { address, isConnected, chainId } = useAccount()
  const { connect, connectors, isPending: connecting } = useConnect()
  const { switchChain, isPending: switching } = useSwitchChain()
  const { writeContractAsync } = useWriteContract()

  const wrongChain = isConnected && chainId !== polygon.id

  const usdtUnits = useMemo(() => {
    try {
      const v = amount.replace(',', '.')
      if (!v || parseFloat(v) <= 0) return 0n
      return parseUnits(v, 6)
    } catch {
      return 0n
    }
  }, [amount])

  const { data: rate } = useReadContract({
    address: SALE_ADDRESS,
    abi: emraSaleAbi,
    functionName: 'rate',
  })
  const { data: stock, refetch: refetchStock } = useReadContract({
    address: SALE_ADDRESS,
    abi: emraSaleAbi,
    functionName: 'emraAvailable',
  })
  const { data: isPaused } = useReadContract({
    address: SALE_ADDRESS,
    abi: emraSaleAbi,
    functionName: 'paused',
  })
  const { data: usdtBalance, refetch: refetchBalance } = useReadContract({
    address: USDT_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: { enabled: isConnected },
  })
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: USDT_ADDRESS,
    abi: erc20Abi,
    functionName: 'allowance',
    args: address ? [address, SALE_ADDRESS!] : undefined,
    query: { enabled: isConnected },
  })

  const emraOut = useMemo(() => {
    if (usdtUnits === 0n) return ''
    const r = (rate as bigint | undefined) ?? 1000000000000n
    return parseFloat(formatUnits(usdtUnits * r, 18)).toLocaleString('en-US', {
      maximumFractionDigits: 4,
    })
  }, [usdtUnits, rate])

  const needsApproval =
    allowance !== undefined && usdtUnits > 0n && (allowance as bigint) < usdtUnits

  const insufficientBalance =
    usdtBalance !== undefined && usdtUnits > 0n && (usdtBalance as bigint) < usdtUnits

  const outOfStock =
    stock !== undefined &&
    usdtUnits > 0n &&
    (stock as bigint) < usdtUnits * ((rate as bigint | undefined) ?? 1000000000000n)

  const shortError = (e: unknown) => {
    const anyErr = e as { shortMessage?: string; message?: string }
    const msg = anyErr?.shortMessage || anyErr?.message || 'Error en la transacción'
    if (/user rejected|denied/i.test(msg)) return 'Transacción cancelada en la billetera.'
    return msg.slice(0, 140)
  }

  const handleApprove = async () => {
    setError(null)
    setBusy('approve')
    try {
      const hash = await writeContractAsync({
        address: USDT_ADDRESS,
        abi: erc20Abi,
        functionName: 'approve',
        args: [SALE_ADDRESS!, usdtUnits],
      })
      await waitForTransactionReceipt(wagmiConfig, { hash })
      await refetchAllowance()
    } catch (e) {
      setError(shortError(e))
    } finally {
      setBusy(null)
    }
  }

  const handleBuy = async () => {
    setError(null)
    setBusy('buy')
    try {
      const hash = await writeContractAsync({
        address: SALE_ADDRESS!,
        abi: emraSaleAbi,
        functionName: 'buy',
        args: [usdtUnits],
      })
      setTxHash(hash)
      await waitForTransactionReceipt(wagmiConfig, { hash })
      await Promise.all([refetchBalance(), refetchAllowance(), refetchStock()])
      setAmount('')
    } catch (e) {
      setTxHash(null)
      setError(shortError(e))
    } finally {
      setBusy(null)
    }
  }

  const button = () => {
    if (!isConnected)
      return {
        label: connecting ? 'Conectando…' : 'Conectar billetera',
        action: () => connect({ connector: connectors[0] }),
        disabled: connecting,
      }
    if (wrongChain)
      return {
        label: switching ? 'Cambiando de red…' : 'Cambiar a red Polygon',
        action: () => switchChain({ chainId: polygon.id }),
        disabled: switching,
      }
    if (needsApproval)
      return {
        label: busy === 'approve' ? 'Aprobando USDT…' : 'Aprobar USDT',
        action: handleApprove,
        disabled: busy !== null,
      }
    return {
      label: busy === 'buy' ? 'Comprando EMRA…' : 'Comprar EMRA',
      action: handleBuy,
      disabled:
        busy !== null ||
        usdtUnits === 0n ||
        insufficientBalance ||
        outOfStock ||
        Boolean(isPaused),
    }
  }

  const b = button()

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      className="glass-panel gold-border relative mx-auto mt-12 max-w-md rounded-3xl p-6 glow-emerald sm:p-8"
    >
      <div className="mb-6 flex items-center justify-between">
        <h3 className="font-display text-lg font-bold tracking-widest text-emerald-50">
          SWAP EMRA
        </h3>
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          En vivo · Polygon
        </span>
      </div>

      {isConnected && address && (
        <div className="mb-4 flex items-center justify-between rounded-xl bg-emerald-500/5 px-4 py-2.5 text-xs text-emerald-100/60">
          <span>
            Billetera:{' '}
            <span className="font-mono font-semibold text-emerald-300">
              {address.slice(0, 6)}…{address.slice(-4)}
            </span>
          </span>
          <span>
            {usdtBalance !== undefined
              ? `${parseFloat(formatUnits(usdtBalance as bigint, 6)).toLocaleString('en-US', { maximumFractionDigits: 2 })} USDT`
              : '…'}
          </span>
        </div>
      )}

      <AmountField
        label="Pagas"
        right={
          usdtBalance !== undefined
            ? `Saldo: ${parseFloat(formatUnits(usdtBalance as bigint, 6)).toLocaleString('en-US', { maximumFractionDigits: 2 })} USDT`
            : 'Saldo: —'
        }
        value={amount}
        onChange={setAmount}
        token="USDT"
        tokenLabel="Tether USD"
      />

      <div className="relative my-3 flex justify-center">
        <div className="z-10 flex h-11 w-11 items-center justify-center rounded-full border border-emerald-400/30 bg-[#0a2a1e] text-emerald-300 shadow-lg">
          <ArrowDownUp className="h-5 w-5" />
        </div>
      </div>

      <AmountField
        label="Recibes"
        right={
          stock !== undefined
            ? `Disponible: ${parseFloat(formatUnits(stock as bigint, 18)).toLocaleString('en-US', { maximumFractionDigits: 0 })} EMRA`
            : 'Tasa 1:1'
        }
        value={emraOut}
        token="EMRA"
        tokenLabel="EMERA Token"
      />

      <RateDetails live />

      {isPaused && (
        <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
          La venta está pausada temporalmente por el equipo.
        </p>
      )}
      {insufficientBalance && (
        <p className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-xs text-red-200">
          Saldo de USDT insuficiente en tu billetera.
        </p>
      )}
      {outOfStock && (
        <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
          No hay suficiente EMRA disponible en este momento.
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-xs text-red-200">
          {error}
        </p>
      )}
      {txHash && !error && (
        <motion.a
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          href={`https://polygonscan.com/tx/${txHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-400/20"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          ¡Compra enviada! Ver transacción en Polygonscan
          <ExternalLink className="ml-auto h-3.5 w-3.5" />
        </motion.a>
      )}

      <button
        onClick={b.action}
        disabled={b.disabled}
        className={`mt-6 flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-bold transition-all duration-300 ${
          b.disabled
            ? 'cursor-not-allowed bg-emerald-500/20 text-emerald-100/40'
            : 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-emerald-950 hover:scale-[1.02] hover:from-emerald-400 hover:to-emerald-500 glow-emerald'
        }`}
      >
        {busy || connecting || switching ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <Wallet className="h-5 w-5" />
        )}
        {b.label}
      </button>

      <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-emerald-100/45">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400/60" />
        Necesitas USDT en la red Polygon y un poco de POL para el gas. La compra se ejecuta
        on-chain y recibes EMRA al instante en tu billetera.
      </p>

      {EMRA_ADDRESS && (
        <div className="mt-4 flex justify-center gap-4 text-[10px] uppercase tracking-widest text-emerald-200/40">
          <a
            href={`https://polygonscan.com/token/${EMRA_ADDRESS}`}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-emerald-300"
          >
            Contrato EMRA ↗
          </a>
          <a
            href={`https://polygonscan.com/address/${SALE_ADDRESS}`}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-emerald-300"
          >
            Contrato de venta ↗
          </a>
        </div>
      )}
    </motion.div>
  )
}

/* ════════════════════ MODO VISTA PREVIA (sin contrato) ════════════════════ */

function PreviewSwap() {
  const [amount, setAmount] = useState('')
  const [direction, setDirection] = useState<Direction>('buy')
  const [flipKey, setFlipKey] = useState(0)

  const parsed = parseFloat(amount.replace(',', '.'))
  const converted = useMemo(() => {
    if (!Number.isFinite(parsed) || parsed <= 0) return ''
    return parsed.toLocaleString('en-US', { maximumFractionDigits: 6 })
  }, [parsed])

  const from = direction === 'buy' ? 'USDT' : 'EMRA'
  const to = direction === 'buy' ? 'EMRA' : 'USDT'

  const flip = () => {
    setDirection((d) => (d === 'buy' ? 'sell' : 'buy'))
    setFlipKey((k) => k + 1)
  }

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      className="glass-panel gold-border relative mx-auto mt-12 max-w-md rounded-3xl p-6 glow-emerald sm:p-8"
    >
      <div className="mb-6 flex items-center justify-between">
        <h3 className="font-display text-lg font-bold tracking-widest text-emerald-50">
          SWAP EMRA
        </h3>
        <span className="rounded-full bg-amber-400/15 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-300">
          Vista previa
        </span>
      </div>

      <AmountField
        label="Pagas"
        right="Saldo: —"
        value={amount}
        onChange={setAmount}
        token={from}
        tokenLabel={from === 'USDT' ? 'Tether USD' : 'EMERA Token'}
      />

      <div className="relative my-3 flex justify-center">
        <motion.button
          key={flipKey}
          onClick={flip}
          initial={{ rotate: 0 }}
          animate={{ rotate: 180 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          className="z-10 flex h-11 w-11 items-center justify-center rounded-full border border-emerald-400/30 bg-[#0a2a1e] text-emerald-300 shadow-lg transition-colors hover:bg-emerald-500/20"
          aria-label="Invertir dirección"
        >
          <ArrowDownUp className="h-5 w-5" />
        </motion.button>
      </div>

      <AmountField
        label="Recibes"
        right="Tasa 1:1"
        value={converted}
        token={to}
        tokenLabel={to === 'USDT' ? 'Tether USD' : 'EMERA Token'}
      />

      <RateDetails live={false} />

      <button
        disabled
        className="mt-6 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500/40 to-emerald-600/40 py-4 text-base font-bold text-emerald-100/60"
      >
        <Wallet className="h-5 w-5" />
        Conectar billetera
      </button>

      <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-emerald-100/45">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400/60" />
        El contrato ERC-20 de EMRA está listo para desplegarse en Polygon. En cuanto se
        configuren las direcciones, este swap quedará 100% funcional.
      </p>
    </motion.div>
  )
}

/* ════════════════════ Sección ════════════════════ */

export default function SwapSection() {
  return (
    <section id="swap" className="relative overflow-hidden py-20 md:py-32">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#062017]/50 to-transparent" />
      <Particles density={40} />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.4em] text-emerald-400">
            Swap
          </p>
          <h2 className="font-display mt-4 text-3xl font-bold text-emerald-50 sm:text-4xl md:text-5xl">
            Intercambia <span className="text-emerald-gradient">USDT</span> por{' '}
            <span className="text-gold-gradient">EMRA</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-emerald-100/60 sm:text-base">
            Tasa fija y transparente:{' '}
            <strong className="text-emerald-300">1 EMRA = 1 USDT</strong>. Sin sorpresas, sin
            deslizamiento de precio.
          </p>
        </Reveal>

        <Reveal delay={0.15}>{SWAP_LIVE ? <LiveSwap /> : <PreviewSwap />}</Reveal>
      </div>
    </section>
  )
}
