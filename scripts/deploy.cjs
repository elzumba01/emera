/**
 * Despliega EmeraToken (EMRA) + EmraSale (swap USDT -> EMRA).
 *
 * Uso:
 *   npm run deploy:amoy      -> testnet de Polygon (Amoy)
 *   npm run deploy:polygon   -> Polygon mainnet
 *
 * Variables en .env:
 *   PRIVATE_KEY       clave privada de la wallet deployer
 *   USDT_ADDRESS      USDT de la red (default: USDT oficial de Polygon mainnet)
 *   INITIAL_SUPPLY    EMRA a emitir en el despliegue (tokens enteros)
 *   FUND_SALE         "true" para transferir FUND_AMOUNT EMRA al contrato de venta
 *   FUND_AMOUNT       cantidad de EMRA (enteros) a depositar en la venta
 */
const fs = require('fs')
const path = require('path')
const { ethers, network, run } = require('hardhat')

// USDT oficial en Polygon mainnet (6 decimales)
const USDT_POLYGON = '0xc2132D05D31c914a87C6611C10748AEb04B58e8F'

async function main() {
  const [deployer] = await ethers.getSigners()
  const usdtAddress = ethers.getAddress(
    (process.env.USDT_ADDRESS || USDT_POLYGON).toLowerCase()
  )
  const initialSupply = BigInt(process.env.INITIAL_SUPPLY || '1000000')

  console.log('Red:            ', network.name)
  console.log('Deployer:       ', deployer.address)
  console.log('USDT:           ', usdtAddress)

  // 1. Token EMRA (o reutilizar uno ya desplegado con EXISTING_EMRA)
  let emraAddress
  let emra
  if (process.env.EXISTING_EMRA) {
    emraAddress = ethers.getAddress(process.env.EXISTING_EMRA.toLowerCase())
    emra = await ethers.getContractAt('EmeraToken', emraAddress)
    console.log('\n♻️  Reutilizando EmeraToken:', emraAddress)
  } else {
    console.log('Supply inicial: ', initialSupply.toString(), 'EMRA')
    const EmeraToken = await ethers.getContractFactory('EmeraToken')
    emra = await EmeraToken.deploy(initialSupply)
    await emra.waitForDeployment()
    emraAddress = await emra.getAddress()
    console.log('\n✅ EmeraToken (EMRA):', emraAddress)
  }

  // 2. Contrato de venta (swap)
  const EmraSale = await ethers.getContractFactory('EmraSale')
  const sale = await EmraSale.deploy(emraAddress, usdtAddress)
  await sale.waitForDeployment()
  const saleAddress = await sale.getAddress()
  console.log('✅ EmraSale (swap):  ', saleAddress)

  // 3. Fondear la venta con EMRA (opcional)
  if ((process.env.FUND_SALE || '').toLowerCase() === 'true') {
    const fundAmount = BigInt(process.env.FUND_AMOUNT || '100000')
    const tx = await emra.transfer(saleAddress, ethers.parseUnits(fundAmount.toString(), 18))
    await tx.wait()
    console.log(`✅ Venta fondeada con ${fundAmount.toString()} EMRA`)
  }

  // 4. Guardar resultado
  const dir = path.join(__dirname, '..', 'deployments')
  fs.mkdirSync(dir, { recursive: true })
  const data = {
    network: network.name,
    deployer: deployer.address,
    emra: emraAddress,
    sale: saleAddress,
    usdt: usdtAddress,
    initialSupply: initialSupply.toString(),
    deployedAt: new Date().toISOString(),
  }
  const file = path.join(dir, `${network.name}.json`)
  fs.writeFileSync(file, JSON.stringify(data, null, 2))
  console.log('\n📄 Guardado en', file)

  // 5. Escribir las direcciones en la web (activa el swap automáticamente)
  if (network.name === 'polygon' || network.name === 'amoy') {
    const deployedTs = `/**
 * Direcciones de los contratos desplegados.
 * Este archivo lo sobrescribe automáticamente \`scripts/deploy.cjs\`
 * tras cada despliegue. No es secreto: son direcciones públicas.
 */
export const DEPLOYED = {
  emra: '${emraAddress}',
  sale: '${saleAddress}',
  usdt: '${usdtAddress}',
  network: '${network.name}',
} as const
`
    fs.writeFileSync(path.join(__dirname, '..', 'src', 'lib', 'deployed.ts'), deployedTs)
    console.log('🌐 Web actualizada: src/lib/deployed.ts (swap activado)')
  }

  console.log('\n👉 Completa en tu .env para activar el swap en la web:')
  console.log(`   VITE_EMRA_ADDRESS=${emraAddress}`)
  console.log(`   VITE_SALE_ADDRESS=${saleAddress}`)
  console.log(`   VITE_USDT_ADDRESS=${usdtAddress}`)

  // 5. Verificación en explorer (si hay API key)
  if (process.env.POLYGONSCAN_API_KEY && network.name !== 'hardhat') {
    console.log('\n🔍 Verificando contratos en el explorer...')
    try {
      await run('verify:verify', { address: emraAddress, constructorArguments: [initialSupply] })
      await run('verify:verify', { address: saleAddress, constructorArguments: [emraAddress, usdtAddress] })
      console.log('✅ Contratos verificados')
    } catch (e) {
      console.log('⚠️  Verificación pendiente:', e.message)
    }
  }
}

main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
