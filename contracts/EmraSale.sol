// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title EmraSale
 * @notice Contrato de venta directa (swap) de EMRA contra USDT en Polygon.
 *         Tasa por defecto: 1 EMRA = 1 USDT.
 *
 * @dev USDT en Polygon tiene 6 decimales; EMRA tiene 18.
 *      `rate` = wei de EMRA entregados por cada unidad mínima de USDT.
 *      Tasa 1:1  =>  1e6 unidades USDT * 1e12 = 1e18 wei EMRA  =>  rate = 1e12.
 *
 *      Flujo:
 *      1. El owner fondea este contrato transfiriendo EMRA (mint + transfer).
 *      2. El comprador hace `approve` de USDT a este contrato.
 *      3. El comprador llama `buy(usdtAmount)` y recibe EMRA al instante.
 *      4. El owner retira el USDT recaudado con `withdrawUsdt`.
 */
contract EmraSale is Ownable, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    IERC20 public immutable emra;
    IERC20 public immutable usdt;

    /// @notice Wei de EMRA por unidad mínima de USDT (1e12 = 1 EMRA por 1 USDT).
    uint256 public rate = 1e12;

    event TokensPurchased(address indexed buyer, uint256 usdtAmount, uint256 emraAmount);
    event RateUpdated(uint256 oldRate, uint256 newRate);

    constructor(address emra_, address usdt_) Ownable(msg.sender) {
        require(emra_ != address(0) && usdt_ != address(0), "zero address");
        emra = IERC20(emra_);
        usdt = IERC20(usdt_);
    }

    /// @notice Compra EMRA pagando con USDT. Requiere approve previo.
    /// @param usdtAmount Monto de USDT en unidades mínimas (6 decimales).
    function buy(uint256 usdtAmount) external nonReentrant whenNotPaused {
        require(usdtAmount > 0, "amount = 0");
        uint256 emraAmount = usdtAmount * rate;
        require(emra.balanceOf(address(this)) >= emraAmount, "stock EMRA insuficiente");

        usdt.safeTransferFrom(msg.sender, address(this), usdtAmount);
        emra.safeTransfer(msg.sender, emraAmount);

        emit TokensPurchased(msg.sender, usdtAmount, emraAmount);
    }

    /// @notice EMRA disponible para la venta en este contrato.
    function emraAvailable() external view returns (uint256) {
        return emra.balanceOf(address(this));
    }

    /// @notice Actualiza la tasa (solo owner). 1e12 = 1 EMRA por 1 USDT.
    function setRate(uint256 newRate) external onlyOwner {
        require(newRate > 0, "rate = 0");
        emit RateUpdated(rate, newRate);
        rate = newRate;
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    /// @notice Retira todo el USDT recaudado (solo owner).
    function withdrawUsdt(address to) external onlyOwner {
        require(to != address(0), "zero address");
        uint256 bal = usdt.balanceOf(address(this));
        require(bal > 0, "sin USDT");
        usdt.safeTransfer(to, bal);
    }

    /// @notice Retira EMRA no vendido (solo owner).
    function withdrawEmra(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "zero address");
        emra.safeTransfer(to, amount);
    }
}
