#!/usr/bin/env node
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

/*
 * Verifica contratos listados en deployments JSON usando forge verify-contract.
 * Requiere ETHERSCAN_API_KEY y INITIAL_OWNER.
 * Uso: node scripts/verifyContracts.mjs packages/foundry/deployments.sepolia.json
 */

const [,, deploymentsFile] = process.argv;
if(!deploymentsFile) { console.error('Falta deployments file'); process.exit(1); }
const root = process.cwd();
const jsonPath = path.resolve(root, deploymentsFile);
if(!fs.existsSync(jsonPath)) { console.error('No existe', jsonPath); process.exit(1); }
const { contracts, chainId } = JSON.parse(fs.readFileSync(jsonPath,'utf8'));
if(chainId !== 11155111) { console.error('Solo implementado para Sepolia (11155111)'); process.exit(1); }

const etherscanKey = process.env.ETHERSCAN_API_KEY;
if(!etherscanKey) { console.error('Falta ETHERSCAN_API_KEY'); process.exit(1); }

const initialOwner = process.env.INITIAL_OWNER;
if(!initialOwner) { console.error('Falta INITIAL_OWNER para constructor marketplace'); process.exit(1); }

const argsEncoded = execSync(`cast abi-encode "constructor(address)" ${initialOwner}`, { cwd: path.resolve(root,'packages/foundry')}).toString().trim();

const compilerVersion = 'v0.8.30';

const foundryDir = path.resolve(root,'packages/foundry');
const order = ['MyToken','NFTMarketplace'];

for(const name of order){
  const info = contracts[name];
  if(!info){ console.warn('No info para', name); continue; }
  let extra = '';
  if(name === 'NFTMarketplace') extra = ` --constructor-args ${argsEncoded}`;
  const fq = name === 'MyToken' ? 'contracts/MyToken.sol:MyToken' : 'contracts/NFTMarketplace.sol:NFTMarketplace';
  const cmd = `forge verify-contract --chain sepolia --compiler-version ${compilerVersion} --etherscan-api-key ${etherscanKey}${extra} ${info.address} ${fq} --watch`;
  console.log('Verificando', name, info.address);
  try {
    execSync(cmd, { stdio: 'inherit', cwd: foundryDir });
  } catch(e){
    console.error('Error verificando', name, e?.message);
  }
}
