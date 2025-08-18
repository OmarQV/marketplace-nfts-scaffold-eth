#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

/*
 * Lee un JSON de despliegue (deployments.sepolia.json) y actualiza
 * packages/nextjs/contracts/deployedContracts.ts con las direcciones.
 * Uso: node scripts/updateDeployedContracts.mjs packages/foundry/deployments.sepolia.json
 */

const [,, deploymentsFile] = process.argv;
if(!deploymentsFile) {
  console.error('Falta path de deployments JSON');
  process.exit(1);
}

const root = process.cwd();
const jsonPath = path.resolve(root, deploymentsFile);
if(!fs.existsSync(jsonPath)) {
  console.error('No existe archivo', jsonPath);
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(jsonPath,'utf8'));
const { chainId, contracts } = data;
if(!chainId || !contracts) {
  console.error('JSON inválido: falta chainId o contracts');
  process.exit(1);
}

const nextContractsPath = path.resolve(root,'packages/nextjs/contracts/deployedContracts.ts');
if(!fs.existsSync(nextContractsPath)) {
  console.error('No existe deployedContracts.ts');
  process.exit(1);
}

const fileSrc = fs.readFileSync(nextContractsPath,'utf8').split('\n');
// Buscamos líneas con address: "0x..." dentro del bloque del chainId destino
const updated = fileSrc.map(line => {
  if(line.includes(`${chainId}: {`)) {
    return line; // inicio del bloque
  }
  // Reemplazos simples por nombre de contrato
  for (const [name, info] of Object.entries(contracts)) {
    if(line.match(new RegExp(`${name}:[\n\r\s]*{`))) return line; // estructura
    if(line.includes(`${name}: {`)) return line; // guard
    if(line.includes(` ${name}`)) return line; // evitar falsos
    if(line.includes(`address:`) && line.includes(name)) return line; // improbable
  }
  return line;
});

// Generamos bloque completo para chainId
const blockRegex = new RegExp(`(${chainId}: {)([\s\S]*?)}[,]?`);
const contractLines = Object.entries(contracts).map(([name, info]) => {
  return `    ${name}: {\n      address: \"${info.address}\", // auto-updated ${new Date().toISOString()}\n      abi: [] as any[],\n    },`;
}).join('\n');

const newContent = fileSrc.join('\n').replace(blockRegex, `$1\n${contractLines}\n  },`);
fs.writeFileSync(nextContractsPath,newContent,'utf8');
console.log('Actualizado deployedContracts.ts para chain', chainId);
