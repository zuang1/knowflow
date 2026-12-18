import {renameSync,mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {feishu,obsidian} from './connectors.ts'
import {lesson,selectProject} from './lesson.ts'
import {project} from './project.ts'
import {session} from './session.ts'

export function configPath(){
  const dir=process.env.KNOWFLOW_HOME || join(process.env.LOCALAPPDATA || homedir(),'.knowflow')
  mkdirSync(dir,{recursive:true,mode:0o700})
  return join(dir,'workspace.json')
}
export function setup(space:string, vault?:string, base?:string, table?:string){
  if(!space?.trim() || !!base!==!!table) throw Error('init <space> [vault] [base table]')
  const path=configPath()
  const config=JSON.stringify({space,vault,base,table})
  if(existsSync(path)) {
    if(readFileSync(path,'utf8')!==config) throw Error('已有不同配置，拒绝覆盖')
    return
  }
  if(vault) obsidian().bind(vault)
  if(base && table) feishu().bind(base).table(table).fields()
  writeFileSync(path,config,{flag:'wx',mode:0o600})
}
export const commands={
  lesson:'项目课程：action=progress/checkpoint/quiz/note/sync，chapter=1..9，revision,done,next,confirm=yes',
  project:'项目学习：空参数取当前仓库 HEAD 全景、索引、课程与历史；file 精读，offset 字符串分页',
  setup:'初始化学习空间或绑定 vault 和飞书 url。先预览，用户同意后传 confirm=yes',
  doctor:'检测 CLI 授权，list=yes 列出知识库',
  status:'查看本地工作台绑定状态',
  resume:'按 topic 恢复学习进度',
  save:'用户同意后保存 topic, revision, done, next',
  search:'按 query 搜索已绑定知识库',
  inbox:'读取授权飞书表格前30条记录',
}
export function invoke(host:'dsh'|'codex',action:string,input:Record<string,string>){
  if(action==='project') return project(input,selectProject(input,configPath()))
  if(action==='doctor') {
    const report:Record<string,unknown>={}
    try {const names=obsidian().vaults();report.obsidian=input.list==='yes'?names:names.length} catch {report.obsidian='检查 CLI 与 PATH'}
    try {report.feishu=feishu().status()} catch {report.feishu='检查 lark-cli 与登录'}
    return report
  }
  if(action==='setup'){
    const path=configPath()
    const before=existsSync(path)?readFileSync(path,'utf8'):''
    const cfg=before?JSON.parse(before):{space:'learn'}
    if(input.vault){
      if(cfg.vault && cfg.vault!==input.vault) throw Error('拒绝替换已有库')
      obsidian().bind(input.vault);cfg.vault=input.vault
    }
    if(input.url){
      const url=new URL(input.url)
      const token=url.pathname.match(/^\/base\/(\w+)/)?.[1], id=url.searchParams.get('table')
      if(url.protocol!=='https:'||!url.hostname.endsWith('.feishu.cn')||!token||!id) throw Error('需要飞书 Base 数据表链接')
      if(cfg.base && (cfg.base!==token||cfg.table!==id)) throw Error('拒绝替换已有表')
      feishu().bind(token).table(id).fields();cfg.base=token;cfg.table=id
    }
    const preview={space:cfg.space,vault:cfg.vault,table:cfg.table}
    if(input.confirm!=='yes') return {...preview,preview:true}
    if(!before) writeFileSync(path,JSON.stringify(cfg),{flag:'wx',mode:0o600})
    else if(JSON.stringify(cfg)!==before){
      const tmp=path+'.'+process.pid
      if(readFileSync(path,'utf8')!==before) throw Error('配置冲突')
      writeFileSync(tmp,JSON.stringify(cfg),{flag:'wx',mode:0o600});renameSync(tmp,path)
    }
    return {...preview,saved:true}
  }
  const {space,vault,base,table}=JSON.parse(readFileSync(configPath(),'utf8'))
  const {topic,revision,done,next,query}=input
  if(action==='lesson') return lesson(host,input,{space,vault,base,table},configPath())
  switch(action){
    case 'status':return {space,obsidian:!!vault,feishu:!!table}
    case 'resume':return session(host,['resume',space,topic])
    case 'save':return session(host,['save',space,topic,revision,done,next])
    case 'search':if(vault&&query?.trim())return obsidian().bind(vault).search(query);break
    case 'inbox':if(base&&table)return feishu().bind(base).table(table).records();break
  }
  throw Error('未绑定或参数错误')
}
