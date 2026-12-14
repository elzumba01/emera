// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title EmeraToken ($EMRA)
 * @notice Token ERC-20 de EMERA by Frakxel.
 *         Respaldado 100% por esmeraldas físicas custodiadas en la bóveda
 *         de Stalburo (Paraguay). Precio de referencia: 1 EMRA = 1 USDT.
 * @dev 18 decimales (estándar). El supply inicial se emite al deployer y
 *      el owner puede emitir más (mint) a medida que ingresen nuevas
 *      esmeraldas certificadas al respaldo.
 */
contract EmeraToken is ERC20, Ownable {
    constructor(uint256 initialSupply) ERC20("EMERA", "EMRA") Ownable(msg.sender) {
        require(initialSupply > 0, "initialSupply = 0");
        _mint(msg.sender, initialSupply * 10 ** decimals());
    }

    /// @notice Emite nuevos tokens (solo owner). Usar para fondear el contrato de venta.
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}
