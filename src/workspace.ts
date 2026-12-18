import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {feishu,obsidian} from './connectors.ts'
import {session} from './session.ts'

function configPath(){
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
  status:'查看本地工作台绑定状态',
  resume:'按 topic 恢复学习进度',
  save:'用户同意后保存 topic, revision, done, next',
  search:'按 query 搜索已绑定知识库',
  inbox:'读取授权飞书表格前30条记录',
}
export function invoke(host:'dsh'|'codex',action:string,input:Record<string,string>){
  const {space,vault,base,table}=JSON.parse(readFileSync(configPath(),'utf8'))
  const {topic,revision,done,next,query}=input
  switch(action){
    case 'status':return {space,obsidian:!!vault,feishu:!!table}
    case 'resume':return session(host,['resume',space,topic])
    case 'save':return session(host,['save',space,topic,revision,done,next])
    case 'search':if(vault&&query?.trim())return obsidian().bind(vault).search(query);break
    case 'inbox':if(base&&table)return feishu().bind(base).table(table).records();break
  }
  throw Error('未绑定或参数错误')
}
