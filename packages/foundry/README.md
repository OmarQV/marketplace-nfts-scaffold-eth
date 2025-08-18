# 🎨 NFT Marketplace - Smart Contracts

Un marketplace completo de NFTs construido con Solidity y Foundry, que permite crear, vender, subastar y hacer ofertas en tokens no fungibles.

## 📋 Tabla de Contenidos

- [Características](#características)
- [Arquitectura](#arquitectura)
- [Contratos](#contratos)
- [Casos de Uso](#casos-de-uso)
- [Instalación](#instalación)
- [Deploy](#deploy)
- [Testing](#testing)
- [Ejemplos de Uso](#ejemplos-de-uso)
- [Seguridad](#seguridad)
- [Gas Optimization](#gas-optimization)

## ✨ Características

### 🎯 Funcionalidades Principales
- **✅ Minteo de NFTs** - Crear nuevos tokens con metadata
- **💰 Ventas de Precio Fijo** - Listar NFTs a precio establecido
- **🔨 Sistema de Subastas** - Subastas con duración configurable
- **💡 Sistema de Ofertas** - Hacer ofertas en cualquier NFT
- **🔐 Retiros Seguros** - Sistema pull-based para evitar reentrancy
- **⚡ Gas Optimizado** - Estructuras de datos eficientes
- **🛡️ Controles de Acceso** - Protecciones contra exploits

### 💎 Características Avanzadas
- **📊 Comisiones Configurables** - Hasta 10% máximo
- **🔄 Gestión de Estado** - Tracking de listings/subastas activas
- **💸 Reembolsos Automáticos** - Devolución de ofertas superadas
- **⏰ Ofertas con Expiración** - Control temporal de ofertas
- **🎭 Multi-NFT Support** - Compatible con cualquier ERC721

## 🏗️ Arquitectura

```
┌─────────────────┐    ┌──────────────────────┐
│   MyToken.sol   │    │  NFTMarketplace.sol  │
│   (ERC721)      │◄───┤  (Marketplace)       │
└─────────────────┘    └──────────────────────┘
         │                        │
         │                        │
         ▼                        ▼
┌─────────────────┐    ┌──────────────────────┐
│  Token Storage  │    │  Market Storage      │
│  - tokenURI     │    │  - listings          │
│  - ownership    │    │  - auctions          │
│  - metadata     │    │  - offers            │
└─────────────────┘    └──────────────────────┘
```

## 📜 Contratos

### 1. MyToken.sol
**Contrato ERC721 para NFTs**

```solidity
// Funciones principales
function safeMint(address to, string memory uri) public onlyOwner returns (uint256)
function mintToSelf(string memory uri) public returns (uint256)
function totalSupply() public view returns (uint256)
```

**Características:**
- Hereda de OpenZeppelin ERC721URIStorage
- Permite minteo por owner y auto-minteo
- Tracking automático de supply total
- Metadata on-chain via tokenURI

### 2. NFTMarketplace.sol
**Marketplace completo con múltiples funcionalidades**

```solidity
// Estructuras de datos
struct Listing {
    uint256 tokenId;
    address nftContract;
    address seller;
    uint256 price;
    bool active;
}

struct Auction {
    uint256 tokenId;
    address nftContract;
    address seller;
    uint256 startingPrice;
    uint256 highestBid;
    address highestBidder;
    uint256 endTime;
    bool active;
    bool ended;
}

struct Offer {
    address buyer;
    uint256 amount;
    uint256 expiration;
    bool active;
}
```

## 🎮 Casos de Uso

### Caso 1: Artista Digital
**Escenario:** Un artista quiere vender su arte digital

```solidity
// 1. Crear NFT
uint256 tokenId = myToken.mintToSelf("ipfs://QmArtwork123");

// 2. Aprobar marketplace
myToken.setApprovalForAll(marketplaceAddress, true);

// 3. Listar para venta
bytes32 listingId = marketplace.listItem(tokenAddress, tokenId, 1 ether);
```

**Flujo completo:**
1. Artista crea NFT con metadata IPFS
2. Aprueba el marketplace para transferir
3. Lista el NFT a precio fijo
4. Comprador paga y recibe el NFT
5. Artista recibe pago menos comisión

### Caso 2: Coleccionista - Subasta
**Escenario:** Un coleccionista quiere subastar una pieza rara

```solidity
// 1. Crear subasta por 7 días
bytes32 auctionId = marketplace.createAuction(
    tokenAddress,
    tokenId,
    0.5 ether,  // precio inicial
    7 days      // duración
);

// 2. Los usuarios hacen ofertas
marketplace.placeBid{value: 1 ether}(auctionId);
marketplace.placeBid{value: 1.5 ether}(auctionId);

// 3. Finalizar subasta
marketplace.endAuction(auctionId);
```

**Beneficios:**
- Precio determinado por mercado
- Múltiples participantes compiten
- Reembolso automático a perdedores
- Transferencia automática al ganador

### Caso 3: Comprador Estratégico
**Escenario:** Un comprador quiere hacer oferta privada

```solidity
// 1. Hacer oferta con expiración
marketplace.makeOffer{value: 0.8 ether}(
    tokenAddress,
    tokenId,
    block.timestamp + 3 days
);

// 2. El propietario puede aceptar
marketplace.acceptOffer(tokenAddress, tokenId, offerIndex);

// 3. O el comprador puede retirar si no se acepta
marketplace.withdrawOffer(tokenAddress, tokenId, offerIndex);
```

**Ventajas:**
- Negociación privada
- Ofertas con tiempo límite
- Múltiples ofertas por NFT
- Control total del comprador

### Caso 4: Marketplace Curator
**Escenario:** Administrador del marketplace gestiona comisiones

```solidity
// Ajustar comisión del marketplace (solo owner)
marketplace.setMarketFee(300); // 3%

// Retirar comisiones acumuladas
marketplace.withdraw();

// En emergencias
marketplace.emergencyWithdraw();
```

## 🚀 Instalación

### Prerrequisitos
```bash
# Instalar Foundry
curl -L https://foundry.paradigm.xyz | bash
foundryup

# Clonar proyecto
git clone <tu-repo>
cd nft-marketplace
```

### Setup del Proyecto
```bash
# Instalar dependencias
forge install

# Compilar contratos
forge build

# Ejecutar tests
forge test
```

### Variables de Entorno
```bash
# .env
PRIVATE_KEY=your_private_key_here
ETHERSCAN_API_KEY=your_etherscan_api_key
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/your_key
MAINNET_RPC_URL=https://mainnet.infura.io/v3/your_key
```

## 📦 Deploy

### Deploy Local (Anvil)
```bash
# Terminal 1: Iniciar red local
anvil

# Terminal 2: Deploy
forge script script/Deploy.s.sol --fork-url http://localhost:8545 --broadcast

# Setup inicial (opcional)
forge script script/Setup.s.sol --fork-url http://localhost:8545 --broadcast
```

### Deploy Testnet (Sepolia)
```bash
forge script script/Deploy.s.sol \
  --rpc-url $SEPOLIA_RPC_URL \
  --broadcast \
  --verify \
  --etherscan-api-key $ETHERSCAN_API_KEY
```

### Deploy Mainnet
```bash
forge script script/Deploy.s.sol \
  --rpc-url $MAINNET_RPC_URL \
  --broadcast \
  --verify \
  --etherscan-api-key $ETHERSCAN_API_KEY \
  --gas-price 20000000000  # 20 gwei
```

## 🧪 Testing

### Ejecutar Tests
```bash
# Todos los tests
forge test

# Tests específicos
forge test --match-test testBuyItem
forge test --match-contract NFTMarketplaceTest

# Con verbosidad detallada
forge test -vvv

# Tests de fuzzing
forge test --fuzz-runs 1000

# Cobertura de código
forge coverage
```

### Tipos de Tests Incluidos
- ✅ **Unit Tests** - Cada función individualmente
- ✅ **Integration Tests** - Flujos completos
- ✅ **Security Tests** - Ataques de reentrancy
- ✅ **Edge Cases** - Casos límite y errores
- ✅ **Fuzzing Tests** - Datos aleatorios
- ✅ **Gas Tests** - Optimización de costos

## 💻 Ejemplos de Uso

### Frontend Integration (JavaScript)

```javascript
// Conectar a contratos
const tokenContract = new ethers.Contract(tokenAddress, tokenABI, signer);
const marketContract = new ethers.Contract(marketAddress, marketABI, signer);

// Crear y listar NFT
async function createAndListNFT(uri, price) {
  // 1. Mintear NFT
  const tx1 = await tokenContract.mintToSelf(uri);
  const receipt1 = await tx1.wait();
  const tokenId = receipt1.events[0].args.tokenId;
  
  // 2. Aprobar marketplace
  const tx2 = await tokenContract.setApprovalForAll(marketAddress, true);
  await tx2.wait();
  
  // 3. Listar NFT
  const tx3 = await marketContract.listItem(tokenAddress, tokenId, price);
  const receipt3 = await tx3.wait();
  
  return receipt3.events[0].args.listingId;
}

// Comprar NFT
async function buyNFT(listingId, price) {
  const tx = await marketContract.buyItem(listingId, { value: price });
  return await tx.wait();
}

// Crear subasta
async function createAuction(tokenId, startPrice, duration) {
  const tx = await marketContract.createAuction(
    tokenAddress,
    tokenId,
    startPrice,
    duration
  );
  return await tx.wait();
}
```

### Escuchar Eventos

```javascript
// Escuchar nuevos listings
marketContract.on("ItemListed", (listingId, seller, nftContract, tokenId, price) => {
  console.log(`Nuevo NFT listado: ${tokenId} por ${ethers.utils.formatEther(price)} ETH`);
});

// Escuchar ventas
marketContract.on("ItemSold", (listingId, buyer, seller, price) => {
  console.log(`NFT vendido por ${ethers.utils.formatEther(price)} ETH`);
});

// Escuchar ofertas en subastas
marketContract.on("BidPlaced", (auctionId, bidder, amount) => {
  console.log(`Nueva oferta: ${ethers.utils.formatEther(amount)} ETH`);
});
```

## 🔒 Seguridad

### Protecciones Implementadas

#### 1. Reentrancy Guard
```solidity
// Todas las funciones críticas usan nonReentrant
function buyItem(bytes32 listingId) external payable nonReentrant {
    // Lógica protegida
}
```

#### 2. Pull Payment Pattern
```solidity
// Los fondos se almacenan para retiro posterior
mapping(address => uint256) public pendingWithdrawals;

function withdraw() external nonReentrant {
    uint256 amount = pendingWithdrawals[msg.sender];
    require(amount > 0, "No funds to withdraw");
    
    pendingWithdrawals[msg.sender] = 0;
    (bool success, ) = payable(msg.sender).call{value: amount}("");
    require(success, "Withdrawal failed");
}
```

#### 3. Access Control
```solidity
// Solo el owner puede cambiar comisiones
function setMarketFee(uint256 _fee) external onlyOwner {
    require(_fee <= MAX_FEE, "Fee too high");
    marketFee = _fee;
}
```

#### 4. Input Validation
```solidity
function listItem(address nftContract, uint256 tokenId, uint256 price) external {
    require(price > 0, "Price must be greater than zero");
    require(IERC721(nftContract).ownerOf(tokenId) == msg.sender, "Not the owner");
    // ...
}
```

### Auditoría de Seguridad

| Aspecto | Estado | Descripción |
|---------|--------|-------------|
| Reentrancy | ✅ | ReentrancyGuard en todas las funciones críticas |
| Integer Overflow | ✅ | Solidity 0.8+ built-in protection |
| Access Control | ✅ | OpenZeppelin Ownable |
| Input Validation | ✅ | Validaciones en todas las entradas |
| Pull Payments | ✅ | Patrón de retiro seguro |
| Gas Limits | ✅ | Loops limitados, estructuras eficientes |

## ⚡ Gas Optimization

### Estrategias Implementadas

#### 1. Packed Structs
```solidity
struct Listing {
    uint256 tokenId;      // 32 bytes
    address nftContract;  // 20 bytes
    address seller;       // 20 bytes  
    uint256 price;        // 32 bytes
    bool active;          // 1 byte
}
// Total optimizado para slots de storage
```

#### 2. Batch Operations
```solidity
// Múltiples retiros en una transacción
function batchWithdraw(address[] calldata users) external onlyOwner {
    for (uint256 i = 0; i < users.length; i++) {
        // Procesar retiros
    }
}
```

#### 3. Event Indexing
```solidity
event ItemListed(
    bytes32 indexed listingId,    // Búsqueda eficiente
    address indexed seller,       // Filtro por vendedor
    address indexed nftContract,  // Filtro por colección
    uint256 tokenId,
    uint256 price
);
```

### Costos de Gas Estimados

| Operación | Gas Estimado | USD (50 gwei) |
|-----------|--------------|---------------|
| Mint NFT | ~120,000 | $3.00 |
| List Item | ~300,000 | $7.50 |
| Buy Item | ~320,000 | $8.00 |
| Create Auction | ~325,000 | $8.12 |
| Place Bid | ~375,000 | $9.37 |
| Make Offer | ~250,000 | $6.25 |
| Withdraw | ~50,000 | $1.25 |

## 📈 Roadmap

### Fase 1 - Completada ✅
- [x] Contratos básicos
- [x] Sistema de listings
- [x] Sistema de subastas
- [x] Sistema de ofertas
- [x] Tests completos

### Fase 2 - En Desarrollo 🚧
- [ ] Frontend React/Next.js
- [ ] Integración IPFS
- [ ] Metadata standards
- [ ] Mobile responsive

### Fase 3 - Planeado 📋
- [ ] Lazy minting
- [ ] Royalties EIP-2981
- [ ] Batch operations
- [ ] Layer 2 support

### Fase 4 - Futuro 🔮
- [ ] DAO governance
- [ ] Staking rewards
- [ ] Cross-chain bridge
- [ ] AI-powered recommendations

## 🤝 Contribuir

### Cómo Contribuir
1. Fork el repositorio
2. Crea una rama feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit tus cambios (`git commit -am 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Crea un Pull Request

### Lineamientos
- Agregar tests para nuevas funcionalidades
- Mantener cobertura de tests > 90%
- Seguir convenciones de nomenclatura
- Documentar funciones públicas
- Optimizar para gas cuando sea posible

## 📄 Licencia

MIT License - ver [LICENSE.md](LICENSE.md) para detalles.

## 📞 Soporte

- **Issues**: [GitHub Issues](https://github.com/tu-usuario/nft-marketplace/issues)
- **Discussions**: [GitHub Discussions](https://github.com/tu-usuario/nft-marketplace/discussions)
- **Email**: contact@tu-marketplace.com
- **Discord**: [Únete a nuestro servidor](https://discord.gg/tu-server)

---

**⚠️ Disclaimer**: Este código es para propósitos educativos. Realizar auditoría de seguridad antes de usar en producción con fondos reales.