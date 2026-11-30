import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('public/fonts',{recursive:true});
for(const [name,weights] of [['ibm-plex-sans',[400,600,700]],['ibm-plex-mono',[400]]]){
 for(const weight of weights){
  const file=name+'-latin-'+weight+'-normal.woff2';
  await copyFile('node_modules/@fontsource/'+name+'/files/'+file,'public/fonts/'+file);
 }
 await copyFile('node_modules/@fontsource/'+name+'/LICENSE','public/fonts/'+name+'-LICENSE.txt');
}
