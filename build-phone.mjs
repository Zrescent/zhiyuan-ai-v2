import {build} from 'vite'
import react from '@vitejs/plugin-react'
import {cpSync} from 'node:fs'
await build({configFile:false,root:'src/phone',plugins:[react()],base:'./',build:{outDir:'../../mobile/www/zy',emptyOutDir:false}})
cpSync('mobile/www','mobile/android/app/src/main/assets/public',{recursive:true})
