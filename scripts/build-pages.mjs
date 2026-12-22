import {spawnSync} from 'node:child_process';
import {normalizeBasePath} from './paths.mjs';
const args=process.argv.slice(2);
const base=normalizeBasePath(args[0]||'/morse-angular/');
if(args.length>1)throw new Error('Usage: npm run build:pages -- /repository-name/');
for(const command of [ ['node_modules/@angular/cli/bin/ng.js','build','--base-href',base], ['scripts/pwa.mjs'] ]){
  const result=spawnSync(process.execPath,command,{stdio:'inherit'});
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status||1);
}
