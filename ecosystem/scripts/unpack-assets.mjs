import {mkdir,readdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
for(const file of await readdir('asset-source')){if(!/^(fonts|art)--[a-zA-Z0-9.-]+\.b64$/.test(file))continue;const [folder,name]=file.replace(/\.b64$/,'').split('--');await mkdir(join('public',folder),{recursive:true});await writeFile(join('public',folder,name),Buffer.from((await readFile(join('asset-source',file),'utf8')).trim(),'base64'))}
