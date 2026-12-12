import {defineConfig} from 'vite'
// Inline the compiled application so the exported file can run offline over file://.
export default defineConfig({build:{assetsInlineLimit:1e8,modulePreload:false},plugins:[{
 name:'portable-page',apply:'build',enforce:'post',
 generateBundle(_,bundle){
 const html=bundle['index.html'];if(!html)throw Error('Missing page')
 for(const [key,obj] of Object.entries(bundle)){
 if(obj.type==='chunk'&&obj.isEntry){
 const tag=html.source.match(/<script[^>]+src="[^"]+"[^>]*><\/script>/)?.[0];if(!tag)throw Error('Missing entry')
 html.source=html.source.replace(tag,()=>'<script type="module">'+obj.code.replace(/<\/script/gi,'<\\/script')+'</script>')
 delete bundle[key]
 }else if(key.endsWith('.css')){
 html.source=html.source.replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+obj.source+'</style>');delete bundle[key]
 }
 }
 }
}]})
