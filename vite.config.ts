import {defineConfig} from 'vite'
import {stripTypeScriptTypes} from 'node:module'
export default defineConfig({base:'./',resolve:{preserveSymlinks:true},publicDir:false,server:{host:'127.0.0.1',port:Number(process.env.PORT || 8000)},
esbuild:false,optimizeDeps:{noDiscovery:true,include:[]},build:{minify:false,cssMinify:false},
plugins:[{name:'native-ts',enforce:'pre',transform(code,id){if(id.endsWith('.ts'))return stripTypeScriptTypes(code)}}]})

