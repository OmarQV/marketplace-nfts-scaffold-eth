Esta carpeta '(marketplace)' solo debería contener grupos de rutas. El subdirectorio create/nft causa conflicto.
Elimínalo manualmente si sigue apareciendo en el build:
  rm -rf packages/nextjs/app/(marketplace)/create
Luego corre:
  yarn next:check-types
  yarn start
