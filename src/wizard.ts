import {createInterface} from 'node:readline/promises'
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {configPath} from './workspace.ts'
import {obsidian,feishu} from './connectors.ts'

const ui=createInterface({input:process.stdin,output:process.stdout})
const yes=async(q:string)=>(await ui.question(q+' [y/N] ')).trim().toLowerCase()==='y'
async function main(){
  const path=configPath(), original=readFileSync(path,'utf8'), cfg=JSON.parse(original)
  console.log('当前空间:',cfg.space)
  if(!cfg.vault && await yes('绑定 Obsidian？搜索范围为整个所选库')){
    const names=obsidian().vaults()
    names.forEach((n,i)=>console.log(i+1,n))
    const index=Number(await ui.question('选择库编号：'))
    if(!names[index-1]) throw Error('编号无效')
    cfg.vault=names[index-1]
  }
  if(!cfg.base && await yes('绑定飞书收集箱？')){
    const client=feishu()
    const s=client.status()
    if(!s.recordRead || !['ready','needs_refresh'].includes(s.status)){
      if(!await yes('启动飞书官方只读授权？')) return
      const bin=process.env.KNOWFLOW_LARK || (process.platform==='win32'?join(process.env.APPDATA!,'npm/node_modules/@larksuite/cli/bin/lark-cli.exe'):'lark-cli')
      execFileSync(bin,['auth','login','--scope','base:table:read base:field:read base:record:read'],{stdio:'inherit'})
    }
    const url=new URL(await ui.question('粘贴飞书 /base/ 数据表链接（含 table 参数）：'))
    if(url.protocol!=='https:' || !url.hostname.endsWith('.feishu.cn')) throw Error('需要飞书链接')
    cfg.base=url.pathname.match(/^\/base\/(\w+)/)?.[1]
    cfg.table=url.searchParams.get('table')
    client.bind(cfg.base).table(cfg.table).fields()
  }
  if(JSON.stringify(cfg)===original) return console.log('未变更')
  console.log('知识库:',cfg.vault,'表:',cfg.table)
  if(!await yes('保存到本机？')) return
  if(readFileSync(path,'utf8')!==original) throw Error('配置已变化，请重试')
  const temp=path+'.'+process.pid
  writeFileSync(temp,JSON.stringify(cfg),{flag:'wx',mode:0o600})
  renameSync(temp,path)
  console.log('配置已保存')
}
try{await main()}catch{console.error('未保存，请检查初始化、CLI、权限或输入。');process.exitCode=1}finally{ui.close()}
