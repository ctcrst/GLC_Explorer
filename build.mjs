import {build} from 'esbuild';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {media} from './src/learning.mjs';
import {makeChassis} from './src/model.mjs';
import {posterLocations} from './src/framing.mjs';
import {coachShade} from './bake.mjs';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const text=name=>readFile(name,'utf8');
const webps=(await readdir('media')).filter(n=>n.endsWith('.webp')).sort();
const posters=['chassis','structure','coach'];
const images={};
// Build the reverse links from the same metadata used for ray picking, without creating WebGL at startup.
const locations=posterLocations(makeChassis());
for(const file of webps){
  const key=file.slice(0,-5);
  if(!media[key] && !posters.includes(key))throw new Error(`Missing media credit: ${file}`);
  images[key]='data:image/webp;base64,'+(await readFile('media/'+file)).toString('base64');
}
for(const key of [...Object.keys(media),...posters])if(!images[key])throw new Error(`Missing image: ${key}`);
const result=await build({entryPoints:['src/main.mjs'],bundle:true,platform:'browser',target:'es2021',format:'iife',minify:true,charset:'utf8',legalComments:'none',write:false});
const css=(await Promise.all(['style','study','links','showroom','recall'].map(n=>text('src/'+n+'.css')))).join('\n');
const html=`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f5f7f7"><meta name="referrer" content="no-referrer">
<meta name="description" content="北京奔驰 2018 款 GLC 300 4MATIC 标准轴距版，X253。三维整车、分步拆装、机械运转、交互剖面与零件索引。">
<title>GLC 300 · 机械图鉴</title><link rel="icon" href="data:,">
<style>${css}</style></head><body>
<a class="skip" href="#content">跳到正文</a>
<header id="mast"></header><main id="content" tabindex="-1"></main>
<footer id="foot"></footer><dialog id="modal"></dialog>
<div id="toast" role="status" aria-live="polite"></div>
<noscript>请使用支持 JavaScript 的浏览器打开本文件。不需要联网或安装插件。</noscript>
<!-- GLC_Explorer · https://github.com/ctcrst/GLC_Explorer
${await text('LICENSE')}
${await text('THIRD_PARTY_NOTICES.md')}
-->
<script>const atlasLocations=${JSON.stringify(locations)},atlasModelParts=new Set(Object.keys(atlasLocations)),atlasImages=${JSON.stringify(images)},atlasShade=${JSON.stringify(await coachShade())};</script>
<script>${result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')}</script>
</body></html>\n`;
await writeFile('index.html',html);
console.log(`index.html: ${Buffer.byteLength(html).toLocaleString('en-US')} bytes · ${webps.length} embedded images · ${Object.keys(locations).length} selectable 3D entries`);
