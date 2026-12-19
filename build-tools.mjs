import {build} from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import {cpSync} from 'node:fs'
await build({configFile:false,root:'modules',base:'./',plugins:[react(),tailwind()],build:{outDir:'../mobile/www/tools',emptyOutDir:true}})
cpSync('mobile/www','mobile/android/app/src/main/assets/public',{recursive:true})
