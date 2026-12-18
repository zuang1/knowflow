import {mkdirSync,cpSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
for(const host of ['dsh','codex']) {
  const root=resolve('.local','stage',host)
  mkdirSync(root,{recursive:true})
  cpSync('skills',root+'/skills',{recursive:true})
  for(const module of ['lesson','project','workspace','session','connectors']) cpSync(`src/${module}.ts`,`${root}/src/${module}.ts`)
  const main=host==='dsh'?'plugin.mjs':'server.ts'
  writeFileSync(root+'/'+main,readFileSync(`adapters/${host}/${main}`,'utf8').replace('../../src/','./src/'))
  writeFileSync(root+'/package.json',JSON.stringify({name:`knowflow-${host}`,version:'0.2.0-alpha.1',private:true,type:'module',main}))
  if(host==='codex'){
    cpSync('adapters/codex/.codex-plugin',root+'/.codex-plugin',{recursive:true})
    const manifest=JSON.parse(readFileSync('adapters/codex/.mcp.json','utf8'))
    manifest.mcpServers.knowflow.args=[resolve(root,main)]
    writeFileSync(root+'/.mcp.json',JSON.stringify(manifest))
  }
}
