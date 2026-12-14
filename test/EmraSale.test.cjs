const assert = require('assert')
const { ethers } = require('hardhat')

describe('EMERA — Token + Venta (swap USDT)', function () {
  let owner, buyer, emra, usdt, sale

  beforeEach(async function () {
    ;[owner, buyer] = await ethers.getSigners()

    const EmeraToken = await ethers.getContractFactory('EmeraToken')
    emra = await EmeraToken.deploy(1_000_000)

    const MockUSDT = await ethers.getContractFactory('MockUSDT')
    usdt = await MockUSDT.deploy()

    const EmraSale = await ethers.getContractFactory('EmraSale')
    sale = await EmraSale.deploy(await emra.getAddress(), await usdt.getAddress())

    // Fondear la venta con 100,000 EMRA y dar 1,000 USDT al comprador
    await emra.transfer(await sale.getAddress(), ethers.parseUnits('100000', 18))
    await usdt.mint(buyer.address, ethers.parseUnits('1000', 6))
  })

  it('despliega con nombre, símbolo y supply correctos', async function () {
    assert.equal(await emra.name(), 'EMERA')
    assert.equal(await emra.symbol(), 'EMRA')
    assert.equal(await emra.totalSupply(), ethers.parseUnits('1000000', 18))
  })

  it('compra 1:1 — 100 USDT entregan 100 EMRA', async function () {
    const saleAddress = await sale.getAddress()
    await usdt.connect(buyer).approve(saleAddress, ethers.parseUnits('100', 6))
    await sale.connect(buyer).buy(ethers.parseUnits('100', 6))

    assert.equal(await emra.balanceOf(buyer.address), ethers.parseUnits('100', 18))
    assert.equal(await usdt.balanceOf(saleAddress), ethers.parseUnits('100', 6))
    assert.equal(await sale.emraAvailable(), ethers.parseUnits('99900', 18))
  })

  it('rechaza la compra si no hay stock de EMRA suficiente', async function () {
    const saleAddress = await sale.getAddress()
    await usdt.mint(buyer.address, ethers.parseUnits('200000', 6))
    await usdt.connect(buyer).approve(saleAddress, ethers.parseUnits('200000', 6))
    await assert.rejects(sale.connect(buyer).buy(ethers.parseUnits('200000', 6)))
  })

  it('solo el owner puede retirar el USDT recaudado', async function () {
    const saleAddress = await sale.getAddress()
    await usdt.connect(buyer).approve(saleAddress, ethers.parseUnits('50', 6))
    await sale.connect(buyer).buy(ethers.parseUnits('50', 6))

    await assert.rejects(sale.connect(buyer).withdrawUsdt(buyer.address))

    await sale.withdrawUsdt(owner.address)
    assert.equal(await usdt.balanceOf(owner.address), ethers.parseUnits('50', 6))
  })

  it('no permite comprar cuando está pausado', async function () {
    const saleAddress = await sale.getAddress()
    await usdt.connect(buyer).approve(saleAddress, ethers.parseUnits('10', 6))
    await sale.pause()
    await assert.rejects(sale.connect(buyer).buy(ethers.parseUnits('10', 6)))
    await sale.unpause()
    await sale.connect(buyer).buy(ethers.parseUnits('10', 6))
    assert.equal(await emra.balanceOf(buyer.address), ethers.parseUnits('10', 18))
  })
})
