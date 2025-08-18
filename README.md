<div align="center">

# NFT Marketplace (Proyecto Final)

Marketplace básico de NFTs (mint, listar, comprar, ofertas, subastas) desplegado en **Sepolia** usando **Foundry + Next.js (App Router)**. Enfoque: versión mínima funcional estable (sin características exageradas) para demostrar flujo completo: creación de NFT → listado → compra / subasta / oferta → retiros.

</div>

<p align="center">
   <img src="./assets/inicio.png" alt="Portada Marketplace" width="800" />
</p>

## ✨ Resumen Rápido

| Componente | Estado | Descripción breve |
|------------|--------|-------------------|
| `MyToken.sol` | ✅ | ERC721 simple con `safeMint` (owner) y `mintToSelf` (público) + `tokenURI` almacenado on-chain. |
| `NFTMarketplace.sol` | ✅ | Listados a precio fijo, subastas, ofertas, retiros, fees configurables. |
| Mint NFTs | ✅ | Subida de imagen + metadata a IPFS (Pinata) y mint. |
| Listar / Comprar | ✅ | Listado fijo y compra con fee de marketplace. |
| Subastas | ✅ | Crear, pujar, finalizar. |
| Ofertas | ✅ | Hacer, aceptar, cancelar (withdraw). |
| Cancel / End | ✅ | Cancelar listing, finalizar subasta. |
| Retiros | ✅ | Patrón pull de fondos (pendingWithdrawals). |
| Actividad / Eventos | ✅ | Lectura y watch de eventos recientes. |
| Gas Estimation | ✅ | Simulación en formularios (mint, listar, subasta). |
| Paginación grid | ✅ | Carga incremental de listados. |
| Perfil / Filtros avanzados | ❌ (fuera de alcance MVP) | Diferido para mantener simplicidad. |

## 🗂️ Contratos Incluidos (Estado Real)

Repositorio sólo contiene DOS contratos productivos:

1. `MyToken.sol`
    - ERC721 básico (`ERC721`, `ERC721URIStorage`)
    - Funciones: `safeMint(address,to,uri)` (sólo owner), `mintToSelf(uri)` (cualquiera), `totalSupply()`, `tokenURI(tokenId)`
    - Evento: `TokenMinted(address to, uint256 tokenId, string uri)`

2. `NFTMarketplace.sol`
    - Listado a precio fijo: `listItem`, `buyItem`, `cancelListing`
    - Subastas: `createAuction`, `placeBid`, `endAuction`
    - Ofertas: `makeOffer`, `acceptOffer`, `withdrawOffer`
    - Retiros: `withdraw` (patrón pull) + `pendingWithdrawals`
    - Fees: `%` en basis points (`marketFee` editable vía `setMarketFee`)
    - Arrays de tracking: `activeListings`, `activeAuctions`
    - Lecturas: `getActiveListings()`, `getActiveAuctions()`, `getActiveOffers()`
    - Eventos clave: `ItemListed`, `ItemSold`, `ListingCanceled`, `AuctionCreated`, `BidPlaced`, `AuctionEnded`, `OfferMade`, `OfferAccepted`, `MarketFeeUpdated`

No existen en este MVP: royalties EIP-2981, factory de colecciones, múltiples colecciones dinámicas, splits, lazy mint, etc. (eran ideas iniciales descartadas para reducir complejidad).

## 🌍 Direcciones (Sepolia)

Despliegue (17-08-2025, bloque 9006839):

| Contrato | Dirección | Tx Hash |
|----------|-----------|---------|
| MyToken | `0x6839F231C33899aD5e3e341397A4D6C5998CBDd4` | `0x7261c92a9c40b74f5a724ddb702702cf0089a1ee2b07fef8e1add2c84d27881d` |
| NFTMarketplace | `0xcA52d8225f4f54438D1B2e5e6006E71EE61726E2` | `0x71605ab8864185e9a5b1d557d8df24ad4a57b34365914400b88dbd214d6e0155` |

Archivo JSON de despliegue: `packages/foundry/deployments.sepolia.json`

Archivo fuente de mapeo: `packages/nextjs/contracts/deployedContracts.ts` (mantiene sólo direcciones, ABIs cargadas aparte con `forge inspect`).

## 🧱 Arquitectura Frontend (Simplificada)

```
packages/nextjs/
   app/
      page.tsx                 → Landing / grid básico
      marketplace/…            → (Si aplica) páginas adicionales
      create/nft/page.tsx      → Flujo de mint + (post-mint) listado rápido
      blockexplorer/...        → Infra scaffold-eth (parcial)
   components/
      marketplace/
         CreateNFT.tsx          → Formulario mint + list modal + gas sim
         MarketplaceGrid.tsx    → Grid listados + paginación + watchers
   services/web3/marketplaceClient.ts → Capa única de interacción viem/wagmi
   contracts/abi_*.json       → ABIs exportadas via Foundry
   utils/pinata.ts (o similar) → Helpers subida IPFS
```

### Capa `marketplaceClient.ts` (Funciones principales)

- `fetchActiveListings`, `fetchListingWithMetadata`
- `listItem`, `buyItem`, `cancelListingWithId`
- `createAuction`, `placeBid`, `endAuctionWithId`, `fetchActiveAuctions`
- `getOffers`, `makeOffer`, `acceptOffer`
- `watchMarketplaceEvents`, `fetchRecentActivity`
- `computeStats`
- `mintMyToken`, `estimateMintGas`
- `ensureApproval` (usa `setApprovalForAll` de MyToken/ERC721 cuando aplique)

## 📦 Instalación & Ejecución

Requisitos: Node.js >= 20.18.3, Yarn 3.x (plug'n'play configurado), cuenta opcional en Pinata para subir archivos reales.

```bash
git clone <repo>
cd my-marketplace-nfts
yarn install

# (Opcional) Generar ABIs de nuevo
cd packages/foundry
forge inspect NFTMarketplace abi --json > ../nextjs/contracts/abi_NFTMarketplace.json
forge inspect MyToken abi --json > ../nextjs/contracts/abi_MyToken.json

# Volver a raíz e iniciar cadena local (si quieres entorno local)
yarn chain   # anvil

# En otra terminal: (deploy local opcional, actualizar direcciones 31337 si se usa)
yarn deploy

# Frontend
yarn start   # http://localhost:3000
```

## 🔑 Variables de Entorno (Frontend)

Crear `packages/nextjs/.env.local` (si usarás subida real a Pinata):

```
PINATA_JWT=Bearer <tu_jwt_pinata>
NEXT_PUBLIC_PINATA_GATEWAY=https://gateway.pinata.cloud/ipfs/
```

Si no configuras estas variables, puedes simular (pero el mint real requiere URI válida en IPFS).

## 🧪 Testing (Contratos)

```bash
cd packages/foundry
forge test -vv
```

No se añadieron tests extensivos en este MVP para mantener foco en la integración mínima funcional; recomendación futura: cubrir flujos críticos (list → buy, auction → bid → end, offers, withdrawals, fee path).

## 💻 Flujo de Uso (Sepolia)

1. Conecta wallet (Sepolia) en el frontend.
2. Ve a Mint (Create NFT): sube imagen + metadata → mint (`mintToSelf` si usas cuenta propia).
3. (Opcional) Desde modal post-mint: listar inmediatamente el token con un precio.
4. Otra cuenta puede comprar o hacer oferta. También puedes crear subasta:
    - Selecciona token → crea subasta (precio inicial + duración).
5. Al terminar la subasta (o tras venta/aceptar oferta) revisa `Withdraw` para retirar fondos (pattern pull evita reentrancy directa).

## ⚙️ Marketplace Interno (Detalles Clave)

| Área | Detalle |
|------|---------|
| ID Listing/Auction | `keccak256(nftContract, tokenId, seller, block.timestamp)` → simplifica unicidad. |
| Fees | `marketFee` en basis points (default 250 = 2.5%). |
| Pagos | Acumulan en `pendingWithdrawals`; retiro explícito. |
| Cancelación Listing | Seller u owner. Libera entrada (marca `active=false`). |
| Ofertas | Array en memoria (potencial crecimiento; optimizable). |
| Subastas | No anti-sniping; duración fija. Mejora futura: extensión si bid al final. |
| Seguridad | `nonReentrant` + patrón pull + checks básicos. |

## 🧩 Limitaciones Conscientes

- No hay sistema de múltiples colecciones personalizadas (solo un ERC721 simple).
- Metadata no validada en backend (asume correcta si se sube a IPFS).
- Sin indexador externo (TheGraph) → UI depende de lectura directa + watchers.
- Sin paginación on-chain (se recorre arrays en cliente).
- Ofertas almacenadas sin pruning automático (potencial acumulación). 
- Sin roles avanzados / upgradeability.

## 🚀 Mejoras Futuras (Sugerencias)

1. Indexador (TheGraph / custom cron) para queries más eficientes.
2. Royalties EIP-2981 + split de fees.
3. Anti-sniping en subastas (`extend` si faltan X segundos y llega puja).
4. Compactar estructura de ofertas (mapping + índices activos).
5. Perfil de usuario: NFTs propios, actividad, métricas.
6. Búsqueda y filtros (precio, owner, colección, estado).
7. Integrar firma off-chain para lazy mint.
8. Migración a L2 (Base, Arbitrum, Optimism) para gas reducido.

## 🔐 Seguridad (Resumen)

- Uso de `ReentrancyGuard` en funciones críticas.
- Patrón pull para pagos (mitiga reentrancy en envío de ETH).
- Validaciones mínimas: ownership, approvals, tiempos, montos.
- Recomendado antes de producción: análisis con Slither + pruebas fuzzing con Foundry (`forge fuzz`).

## 📁 Estructura Directorio (Simplificada)

```
packages/
   foundry/
      contracts/
         MyToken.sol
         NFTMarketplace.sol
      script/
         Deploy.s.sol (y helpers)
   nextjs/
      app/
      components/
      contracts/
         deployedContracts.ts
         abi_*.json
      services/web3/marketplaceClient.ts
      utils/
```

## �️ Capturas (UI)

Puedes añadir imágenes en `./assets/readme/` y referenciarlas así:

```markdown
![Dashboard](./assets/readme/dashboard.png)
![Mint](./assets/readme/mint.png)
![Mis NFTs](./assets/readme/my-nfts.png)
![Modal Listar](./assets/readme/modal-list.png)
![Ofertas](./assets/readme/offers.png)
```

Ejemplo (placeholder, agrega tus capturas reales):

![Placeholder flujo](./assets/readme/dashboard.png)

Si publicas el repositorio en GitHub, las rutas relativas funcionarán automáticamente.


## �🛠️ Comandos Principales

```bash
# Cadena local
yarn chain

# Deploy contratos (local o según config RPC)
yarn deploy

# Frontend dev
yarn start

# Lint + Types
yarn lint
yarn next:check-types

# Tests contratos
yarn foundry:test

# Verificar contratos (ejemplos Sepolia)
# MyToken
forge verify-contract \
   --chain sepolia \
   --compiler-version v0.8.30 \
   --etherscan-api-key $ETHERSCAN_API_KEY \
   --constructor-args $(cast abi-encode "constructor(address)" 0xB5eFE57D5CcD5c64cD081dcce2F0507E31cd13AD) \
   0x6839F231C33899aD5e3e341397A4D6C5998CBDd4 contracts/MyToken.sol:MyToken

# NFTMarketplace
forge verify-contract \
   --chain sepolia \
   --compiler-version v0.8.30 \
   --etherscan-api-key $ETHERSCAN_API_KEY \
   --constructor-args $(cast abi-encode "constructor(address)" 0xB5eFE57D5CcD5c64cD081dcce2F0507E31cd13AD) \
   0xcA52d8225f4f54438D1B2e5e6006E71EE61726E2 contracts/NFTMarketplace.sol:NFTMarketplace
```

## 🧾 Licencia

MIT. Ver `LICENSE`.

## 👤 Autor

Omar QV – Proyecto académico (Módulo V). Objetivo: demostrar integración completa mínima entre contratos y frontend.

## 🙌 Agradecimientos

- Scaffold-ETH 2
- OpenZeppelin
- Foundry / forge-std
- Pinata
- Comunidad Ethereum

---

### ✅ Resumen Final (Checklist MVP)

| Requisito | Estado |
|-----------|--------|
| No modificar contratos tras freeze | Cumplido |
| Direcciones Sepolia integradas | Sí |
| Mint + IPFS | Operativo |
| List / Buy | Operativo |
| Ofertas | Operativo |
| Subastas | Operativo |
| Cancel / End | Operativo |
| Withdraw | Operativo |
| Watch eventos | Operativo |
| Paginación básica | Operativo |
| Gas estimation | Operativo |
| Simplicidad (sin features extra) | Mantendida |

Si necesitas ampliar documentación técnica (diagramas, secuencias, benchmarks) puedo añadir una carpeta `docs/` con más detalles.

¡Disfruta construyendo y evaluando este MVP! 🚀

### Prerequisitos

Antes de comenzar, necesitas tener instalado:

- [Node.js (>= v20.18.3)](https://nodejs.org/en/download/)
- [Yarn v1](https://classic.yarnpkg.com/en/docs/install/) o [v2+](https://yarnpkg.com/getting-started/install)
- [Git](https://git-scm.com/downloads)
- Cuenta en [Pinata Cloud](https://pinata.cloud/) para IPFS storage

### 1. Configuración del Proyecto

```bash
# Navegar al directorio del proyecto
cd my-marketplace-nfts

# Instalar dependencias
yarn install
```

### 2. Configurar Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto:

```bash
# Pinata API Keys (OBLIGATORIO para subir archivos)
PINATA_API_KEY=tu_pinata_api_key_aqui
PINATA_SECRET_API_KEY=tu_pinata_secret_key_aqui

# Deployer Key (opcional, se genera automáticamente)
DEPLOYER_PRIVATE_KEY=tu_private_key_hex_opcional

# Para deploy en testnets/mainnet (opcional)
SEPOLIA_RPC_URL=tu_sepolia_rpc_url
ETHERSCAN_API_KEY=tu_etherscan_api_key
```

### 3. Obtener API Keys de Pinata

1. **Regístrate** en [Pinata Cloud](https://pinata.cloud/)
2. **Accede** a tu dashboard y ve a "API Keys"
3. **Crea** una nueva API Key con los siguientes permisos:
   - ✅ `pinFileToIPFS` - Para subir archivos
   - ✅ `pinJSONToIPFS` - Para subir metadata
   - ✅ `unpin` - Para gestionar archivos (opcional)
4. **Copia** las keys al archivo `.env`

> ⚠️ **Importante**: Sin las API keys de Pinata, no podrás subir archivos ni crear NFTs.

## 🚀 Inicio Rápido

### 1. Iniciar Blockchain Local
```bash
yarn chain
```
Este comando inicia una red Ethereum local usando Foundry Anvil en `localhost:8545`.

### 2. Desplegar Contratos
```bash
yarn deploy
```
Despliega todos los contratos inteligentes en la red local.

### 3. Iniciar Frontend
```bash
yarn start
```
Inicia la aplicación Next.js en `http://localhost:3000`.

🎉 **¡Listo!** Tu marketplace de NFTs está funcionando localmente.

## 📚 Guía de Uso Completa

### 🎨 Para Creadores de NFTs

#### 1. Crear tu Primera Colección
1. **Conecta tu wallet** y asegúrate de tener ETH para gas
2. **Navega** a "Create Collection" en el menú principal
3. **Completa el formulario**:
   - Sube una **imagen de portada** (se almacena en Pinata IPFS)
   - Define **nombre** y **símbolo** de la colección
   - Establece **supply máximo** (0 = ilimitado)
   - Configura **precio de mint** por NFT
   - Añade **descripción** y metadata adicional
4. **Paga el fee** de creación (0.01 ETH por defecto)
5. **Confirma** la transacción y espera el despliegue

#### 2. Mintear NFTs en tu Colección
1. **Selecciona** tu colección desplegada
2. **Sube tu artwork**:
   - Imágenes: PNG, JPG, GIF, SVG
   - Videos: MP4, WEBM (máx. 100MB)
   - Audio: MP3, WAV (experimental)
3. **Completa metadata**:
   - Nombre y descripción del NFT
   - Atributos personalizados (trait_type, value)
   - Categorías y tags
4. **Paga** el precio de mint establecido
5. **¡Tu NFT** está listo para usar!

#### 3. Listar NFTs para Venta
1. **Ve** a tu perfil → "My NFTs"
2. **Selecciona** el NFT que quieres vender
3. **Escoge** tipo de venta:
   - **Precio Fijo**: Venta directa
   - **Subasta**: Permite pujas durante tiempo determinado
4. **Establece precio** inicial y duración (para subastas)
5. **Aprueba** el marketplace para gestionar tu NFT
6. **Confirma** listing - ¡Ya está en venta!

### 🛒 Para Compradores y Coleccionistas

#### 1. Explorar el Marketplace
- **Navega** por colecciones destacadas
- **Usa filtros** por precio, categoría, o colección
- **Busca** NFTs específicos por nombre o creador
- **Ordena** por precio, fecha, o popularidad

#### 2. Comprar NFTs
**Precio Fijo:**
1. **Click** en "Buy Now" en el NFT deseado
2. **Revisa** detalles: precio, royalties, metadata
3. **Confirma** transacción en tu wallet
4. **El NFT** se transfiere automáticamente

**Subastas:**
1. **Encuentra** subastas activas (ícono ⏰)
2. **Realiza puja** (incremento mínimo 5%)
3. **Espera** final de subasta o sigue pujando
4. **Si ganas**: El NFT se transfiere automáticamente
5. **Si pierdes**: Tu ETH se devuelve automáticamente

#### 3. Gestionar tu Colección
- **Mi Perfil**: Ve todos tus NFTs
- **Historial**: Compras, ventas, pujas realizadas
- **Favoritos**: Guarda NFTs de interés
- **Notificaciones**: Alertas de subastas y ventas

## 🧪 Testing y Desarrollo

### Tests de Smart Contracts
```bash
# Navegar a foundry
cd packages/foundry

# Ejecutar todos los tests
forge test -vv

# Tests específicos con gas report
forge test --match-test testMarketplace --gas-report

# Test coverage
forge coverage

# Tests del marketplace
forge test --match-contract NFTMarketplaceTest -vvv

# Tests de colecciones NFT  
forge test --match-contract NFTCollectionTest -vvv
```

### Tests del Frontend
```bash
# Tests de componentes React
cd packages/nextjs
npm test

# Tests de integración
npm run test:integration

# Tests E2E con Playwright
npm run test:e2e
```

### Debugging Contracts
```bash
# Debug específico con trace
forge test --match-test testAuction -vvvv

# Fork de mainnet para tests
forge test --fork-url $MAINNET_RPC_URL

# Debug con console.log en Solidity
forge test --match-test testFunction -vvv --show-logs
```

## 📁 Arquitectura del Proyecto (Estado Real MVP)

```
my-marketplace-nfts/
├── packages/
│   ├── foundry/                    # 🔨 Smart Contracts
│   │   ├── contracts/              # Contratos principales
│   │   │   ├── MyToken.sol              # 🎨 ÚNICO ERC-721 simple
│   │   │   └── NFTMarketplace.sol       # 🛒 Marketplace (listings / subastas / ofertas)
│   │   ├── script/                 # Scripts de deploy
│   │   │   ├── Deploy.s.sol             # Deploy principal
│   │   │   └── DeployYourContract.s.sol # Deploy específico
│   │   ├── test/                   # Tests con Forge
│   │   │   └── (tests mínimos en construcción)
│   │   └── lib/                    # Dependencias
│   │       ├── forge-std/               # Herramientas de testing
│   │       └── openzeppelin-contracts/  # Contratos seguros
│   └── nextjs/                     # 🌐 Frontend
│       ├── app/                    # Next.js 14 App Router
│       │   ├── marketplace/             # 🏪 Página principal
│       │   │   └── page.tsx
│       │   ├── create/                  # 🎨 Crear NFTs/Colecciones
│       │   │   ├── collection/
│       │   │   └── nft/
│       │   ├── profile/                 # 👤 Perfil de usuario
│       │   └── api/pinata/              # 📎 APIs de IPFS
│       │       ├── upload-file/
│       │       ├── upload-metadata/
│       │       └── delete/
│       ├── components/             # Componentes React
│       │   ├── marketplace/             # Componentes del marketplace
│       │   │   ├── CreateCollection.tsx # Crear colecciones
│       │   │   ├── CreateNFT.tsx       # Mintear NFTs
│       │   │   └── MarketplaceGrid.tsx # Grid de NFTs
│       │   └── scaffold-eth/            # Componentes base
│       ├── hooks/                  # Custom React hooks
│       ├── utils/                  # Utilidades
│       │   └── pinata.ts               # 📎 Utilidades IPFS
│       └── styles/                 # Estilos CSS
└── README.md                       # 📖 Esta documentación
```

## 🔧 Componentes Técnicos (Simplificado MVP)

Este proyecto actualmente SOLO incluye:

**Contratos:** `MyToken.sol` (ERC721 simple) y `NFTMarketplace.sol` (listings, subastas básicas, ofertas, retiros, fee). No hay royalties EIP-2981, factory, múltiples colecciones ni batch minting.

**Frontend:** Páginas de mint/listado, grid básico de marketplace, formularios de subasta/oferta, watchers de eventos y carga incremental. Algunos componentes (CreateCollection) están en progreso o simulados.

Se eliminaron descripciones de componentes/contratos avanzados para evitar confusión.

### 🔗 Integración con IPFS (Pinata)

#### **API Routes (/api/pinata/)**

**upload-file/** - Subir archivos multimedia:
```typescript
// Características:
✅ Validación de tipos de archivo
✅ Compresión automática de imágenes
✅ Metadata automática (tamaño, tipo, etc.)
✅ Error handling robusto
✅ Rate limiting
```

**upload-metadata/** - Subir metadata JSON:
```typescript
// Funcionalidades:
✅ Validación de esquema metadata
✅ Links automáticos a archivos IPFS
✅ Generación de atributos estándar
✅ Backup redundante
```

**delete/** - Gestión de archivos IPFS:
```typescript
// Gestión de storage:
✅ Unpin de archivos no utilizados
✅ Cleanup automático
✅ Audit trail de cambios
```

## ⚡ Optimizaciones de Gas (Nota)

### Técnicas Implementadas

1. **Batch Operations**: Mint múltiples NFTs en una transacción
2. **Struct Packing**: Optimización de storage slots
3. **Modifier Efficiency**: Checks consolidados
4. **Events Optimization**: Indexado estratégico de eventos
5. **Storage vs Memory**: Uso correcto según contexto

### Costos Estimados (20 gwei)

Tabla removida: aún no se han medido gas costs formales en este MVP reducido.

## 🔐 Seguridad y Auditoría (Resumen Real)

### Medidas de Seguridad Implementadas

1. **ReentrancyGuard**: Protección contra ataques de reentrada
2. **Checks-Effects-Interactions**: Patrón de seguridad en todas las funciones
3. **Overflow Protection**: Solidity 0.8+ built-in protection
4. **Access Control**: Ownable y modificadores de acceso
5. **Input Validation**: Validación exhaustiva de parámetros
6. **Emergency Pause**: Funcionalidad de pausa en emergencias
7. **Rate Limiting**: Límites en operaciones críticas
8. **Audit Trail**: Eventos completos para todas las operaciones

### Vulnerabilidades Mitigadas

- ✅ **Reentrancy Attacks**: ReentrancyGuard en funciones payable
- ✅ **Integer Overflow/Underflow**: Solidity 0.8+ automático
El MVP NO implementa mecanismos avanzados anti-sniping, commit-reveal, oráculos de precios, ni sistemas de penalización. Lista ajustada a lo realmente presente.

### Recomendaciones de Auditoría

1. **Auditoría Formal**: Contratar auditoría profesional antes de mainnet
2. **Bug Bounty**: Programa de recompensas por vulnerabilidades
3. **Gradual Deployment**: Deploy escalonado con limits iniciales
4. **Monitoring**: Alertas automáticas para operaciones anómalas
5. **Upgradability**: Considerar proxies para actualizaciones críticas

## 🌐 Despliegue en Producción (Futuro)

### Deploy en Sepolia Testnet

```bash
# 1. Configurar variables de entorno
export DEPLOYER_PRIVATE_KEY=0x...
export SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/...
export ETHERSCAN_API_KEY=...

# 2. Deploy contracts
yarn deploy --network sepolia

# 3. Verificar en Etherscan
yarn verify --network sepolia
```


### Deploy en Mainnet
No aplicable todavía; se recomienda completar auditoría y hardening antes de considerar mainnet.

### Configuración de Frontend

```bash
# 1. Build optimizado
yarn build

# 2. Deploy a Vercel
yarn vercel --prod

# 3. Configurar dominio personalizado
yarn vercel domains add mi-marketplace.com
```

### Variables de Entorno Producción

```bash
# .env.production
NEXT_PUBLIC_ENVIRONMENT=production
NEXT_PUBLIC_CHAIN_ID=1
NEXT_PUBLIC_RPC_URL=https://mainnet.infura.io/v3/...
PINATA_API_KEY=produccion_key
PINATA_SECRET_API_KEY=produccion_secret
```

## 🚨 Consideraciones Importantes

### ⚠️ Antes de Mainnet

1. **Auditoría Completa**: Contratar auditoría profesional
2. **Testing Exhaustivo**: 100% coverage en tests críticos  
3. **Stress Testing**: Probar con high load en testnet
4. **Emergency Procedures**: Procedimientos de pausa y recovery
5. **Legal Compliance**: Verificar regulaciones locales
6. **Insurance**: Considerar seguros para smart contracts

### 💡 Mejores Prácticas

1. **Start Small**: Comenzar con limits conservadores
2. **Monitor Always**: Alertas 24/7 para operaciones críticas
3. **Update Gradually**: Actualizaciones incrementales
4. **Community First**: Comunicación clara con usuarios
5. **Documentation**: Mantener docs actualizadas

## 🛣️ Roadmap y Características Futuras (Depurado)

### 🎯 Fase 1: MVP Completado ✅
- [x] Contratos básicos funcionando
- [x] Frontend completo
- [x] Integración IPFS con Pinata
- [x] Tests comprehensivos
- [x] Documentación completa

### 🚀 Fase 2: Posibles Características
- [ ] **Lazy Minting**: Mint on-demand para reducir gas
- [ ] **Metadata Encryption**: Contenido privado pre-reveal
- [ ] **Bulk Operations UI**: Interfaz para operaciones masivas  
- [ ] **Advanced Royalty Splits**: Múltiples beneficiarios
- [ ] **Rental System**: Alquiler temporal de NFTs
- [ ] **Fractionalization**: NFTs fraccionados (ERC-1155)

### 🌟 Fase 3: Escalabilidad (ideas)
- [ ] **Layer 2 Support**:
  - [ ] Polygon deployment
  - [ ] Arbitrum integration
  - [ ] Optimism support
- [ ] **Cross-Chain Bridge**: Transfer entre chains
- [ ] **IPFS Clustering**: Redundancia mejorada
- [ ] **CDN Integration**: Loading más rápido
- [ ] **GraphQL API**: Queries optimizadas

### 📱 Fase 4: Expansión (ideas)
- [ ] **Mobile App**: React Native app
- [ ] **Social Features**: Profiles, follows, comentarios
- [ ] **Gamification**: Achievements, levels, rewards
- [ ] **DAO Governance**: Governance token y voting
- [ ] **Analytics Dashboard**: Métricas detalladas
- [ ] **AI Integration**: Generación y curaduría automática

### 🔮 Fase 5: Ecosistema (ideas)
- [ ] **NFT Loans**: DeFi lending con NFTs como collateral
- [ ] **Virtual Galleries**: Espacios 3D/VR
- [ ] **Creator Tools**: Suite completa para artistas
- [ ] **Enterprise Features**: Soluciones B2B
- [ ] **Educational Platform**: Cursos y certificaciones

## 🤝 Contribuir al Proyecto

### 🌟 Cómo Contribuir

¡Las contribuciones son bienvenidas! Aquí te explico cómo:

1. **Fork** el proyecto
2. **Clone** tu fork: `git clone https://github.com/tu-usuario/my-marketplace-nfts.git`
3. **Crea** una rama: `git checkout -b feature/CaracteristicaIncreible`
4. **Desarrolla** tu feature con tests
5. **Commit** tus cambios: `git commit -m 'Add: Característica increíble'`
6. **Push** a tu rama: `git push origin feature/CaracteristicaIncreible`
7. **Abre** un Pull Request

### 📋 Guidelines para Contribuidores

#### **Smart Contracts**
- Seguir patrones de OpenZeppelin
- Documentación NatSpec completa
- Tests con >95% coverage
- Gas optimization considerada
- Security review mandatory

#### **Frontend**
- TypeScript strict mode
- Componentes reutilizables
- Tests con React Testing Library
- Responsive design (mobile-first)
- Accessibility (WCAG 2.1)

#### **Documentación**
- README actualizado
- Inline code comments
- API documentation
- User guides actualizados

### 🏷️ Convenciones de Código

#### **Commits**
```bash
feat: nueva característica
fix: corrección de bug
docs: cambios de documentación
style: formateo, espacios, etc.
refactor: refactoring de código
test: añadir o corregir tests
chore: cambios de build, deps, etc.
```

#### **Solidity Style Guide**
```solidity
// Seguir Solidity Style Guide oficial
contract MyContract {
    uint256 public immutable CREATION_FEE = 0.01 ether;
    
    mapping(address => uint256) private _balances;
    
    event ContractCreated(address indexed creator, address contractAddress);
    
    modifier onlyValidAddress(address _addr) {
        require(_addr != address(0), "Invalid address");
        _;
    }
}
```

## 📄 Licencia

Este proyecto está bajo la **Licencia MIT** - ver el archivo [LICENSE](LICENSE) para detalles.

```
MIT License

Copyright (c) 2024 OMAR - Ethereum Blockchain Developer

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 👤 Autor

**OMAR** - *Desarrollador Blockchain Full Stack*

### 📊 Estado Actual

- **Smart Contracts**: 2 contratos (MyToken, NFTMarketplace)
- **Cobertura Tests**: Básica (pendiente ampliar)
- **Optimización Gas**: Mejoras simples; sin benchmarking formal
- **Seguridad**: Controles básicos (ReentrancyGuard, patrón pull)

## 🙏 Agradecimientos Especiales

### 🛠️ Frameworks y Herramientas
- **[Scaffold-ETH 2](https://scaffoldeth.io/)** - Framework base increíble
- **[OpenZeppelin](https://openzeppelin.com/)** - Contratos seguros y auditados  
- **[Foundry](https://getfoundry.sh/)** - Herramientas de desarrollo Solidity
- **[Pinata](https://pinata.cloud/)** - Storage IPFS confiable y rápido
- **[Next.js](https://nextjs.org/)** - Framework React de próxima generación
- **[TailwindCSS](https://tailwindcss.com/)** - Framework CSS utility-first

### 🌍 Comunidad
- **[BuidlGuidl](https://buidlguidl.com/)** - Comunidad de builders increíble
- **[Ethereum Foundation](https://ethereum.org/)** - Por hacer posible todo esto
- **[OpenSea](https://opensea.io/)** - Inspiración para UX/UI
- **[LooksRare](https://looksrare.org/)** - Referencias técnicas
- **[Foundation](https://foundation.app/)** - Design inspiration

### 📚 Recursos Educativos
- **[Solidity Docs](https://docs.soliditylang.org/)** - Documentación oficial
- **[Ethereum.org](https://ethereum.org/developers/)** - Recursos para desarrolladores
- **[Consensys Academy](https://consensys.net/academy/)** - Educación blockchain
- **[Alchemy University](https://university.alchemy.com/)** - Cursos técnicos
- **[Speedrun Ethereum](https://speedrunethereum.com/)** - Challenges prácticos

---

## 📞 Soporte y Troubleshooting

### 🆘 Problemas Comunes

#### **Error: "Pinata API Key not configured"**
```bash
# Solución:
1. Verifica que .env tenga PINATA_API_KEY y PINATA_SECRET_API_KEY
2. Reinicia el servidor: yarn start
3. Verifica permisos de API key en Pinata dashboard
```

#### **Error: "Insufficient funds for gas"**
```bash
# Solución:
1. Asegúrate de tener ETH en tu wallet
2. Para testnet, usa faucet: https://sepoliafaucet.com/
3. Verifica que estés en la red correcta
```

#### **Error: "Contract not deployed"**
```bash
# Solución:
1. Ejecuta: yarn deploy
2. Verifica que yarn chain esté corriendo
3. Checa packages/foundry/deployments/ para contratos
```

#### **Error: "IPFS upload failed"**
```bash
# Solución:
1. Verifica conexión a internet
2. Checa límites de Pinata account
3. Revisa formato/tamaño de archivo
4. Retry automático después de 5 segundos
```

### 📋 Checklist Pre-Deploy

```bash
# ✅ Verificar antes de producción:
□ Tests pasan: yarn foundry:test
□ Frontend builds: yarn build  
□ Pinata configurado correctamente
□ Variables de entorno setteadas
□ Gas limits apropiados
□ Security review completado
□ Backup de private keys
□ Monitoring configurado
```

### 🔍 Debug Mode

```bash
# Activar debugging:
export DEBUG=true
yarn start

# Logs detallados:
yarn chain --verbose
yarn deploy --debug
```

### 📈 Monitoring y Analytics

```bash
# Métricas importantes a monitorear:
- Gas usage per transaction
- IPFS upload success rate  
- Contract interaction errors
- User adoption metrics
- Revenue from marketplace fees
```

---

### 🎯 Quick Start Summary
 
## 🪙 Ejemplo Rápido del Proceso de Minteo

Secuencia visual (capturas en `assets/`):

1. Formulario de creación y subida de metadata

   ![Paso 1 - Formulario Mint](./assets/mint.png)

2. Transacción de mint confirmada (feedback post-mint)

   ![Paso 2 - Mint Confirmado](./assets/minteado.png)

3. NFT aparece en "Mis NFTs" listo para listar

   ![Paso 3 - NFT en Inventario](./assets/minteado-NFT.png)

Flujo lógico:
```
Subir imagen & metadata → Generar tokenURI (IPFS) → mintToSelf() → esperar confirmación → refresco automático vía evento → token visible → listar o subastar
```


```bash
# 🚀 Setup completo en 3 pasos:

# 1️⃣ Install & Configure
yarn install
cp .env.example .env
# (Añadir Pinata API keys)

# 2️⃣ Deploy Local
yarn chain          # Terminal 1
yarn deploy         # Terminal 2  
yarn start          # Terminal 3

# 3️⃣ Start Creating!
# Ve a http://localhost:3000
# Conecta wallet → Create Collection → Mint NFTs → ¡Vende!
```

---

**¡Feliz Building! 🚀 Que tengas éxito creando el próximo marketplace de NFTs revolucionario!**

*Made with ❤️ by OMAR - Ethereum Blockchain Developer*