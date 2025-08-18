#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const target = path.join(__dirname,'..','packages','nextjs','app','(marketplace)','create');
try {
  if(fs.existsSync(target)){
    fs.rmSync(target,{recursive:true,force:true});
    console.log('Eliminado:', target);
  } else {
    console.log('No existe carpeta a eliminar');
  }
  process.exit(0);
} catch(e){
  console.error('Fallo eliminando carpeta duplicada:', e);
  process.exit(1);
}
