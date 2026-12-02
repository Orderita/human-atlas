import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/postcss';
const path=(relative:string)=>fileURLToPath(new URL(relative,import.meta.url));
export default defineConfig({root:path('./web'),publicDir:path('./public'),plugins:[react()],resolve:{alias:{'@':path('./')}},css:{postcss:{plugins:[tailwindcss()]}},server:{host:'127.0.0.1',watch:{usePolling:true},fs:{strict:true,deny:['.env','.env.*','**/.git/**','**/*.pem']}},preview:{host:'127.0.0.1'},build:{outDir:path('./dist'),emptyOutDir:true}});
