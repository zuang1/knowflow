import {execFileSync} from 'node:child_process'
import {join} from 'node:path'

type Run=(args:string[])=>string
function runner(bin:string):Run {
  return args=>{
    try {
      return execFileSync(bin,args,{encoding:'utf8',timeout:15000,maxBuffer:4194304,
        windowsHide:true,stdio:['ignore','pipe','ignore']}).replace(/\r?\n$/,'')
    } catch {throw Error('CLI 执行失败，请检查路径与权限；写入请先核对结果再重试')}
  }
}
const win=process.platform==='win32'
const env=process.env
function note(path:string){
  if(!path.endsWith('.md') || /[:\\\r\n\0]/.test(path) || path.split('/').some(p=>!p||p.startsWith('.')||p!==p.trim()||p.endsWith('.'))) throw Error('需要库内相对 Markdown 路径')
  return `path=${path}`
}
export function obsidian(run=runner(env.KNOWFLOW_OBSIDIAN || (win?'Obsidian.com':'obsidian'))){
  function call(...args:string[]){
    const out=run(args)
    if(/^(error:|command line interface is not enabled|the CLI is unable|unknown command)/i.test(out)) throw Error('Obsidian 命令失败，请检查 CLI、库和路径')
    return out
  }
  function vaults(){return call('vaults').split(/\r?\n/).filter(Boolean)}
  return {vaults, bind(name:string){
    if(!name || vaults().filter(v=>v===name).length!==1) throw Error('知识库不存在或重名')
    const invoke=(...args:string[])=>call(`vault=${name}`,...args)
    function write(action:'create'|'append',path:string,body:string,confirmed=false){
      if(!['create','append'].includes(action)||!path.startsWith('KnowFlow/Drafts/') || !body.trim() || body.includes('\0')) throw Error('仅允许非空草稿')
      const target=note(path)
      if(confirmed!==true) return {preview:true,name,action,path,body}
      return invoke(action,target,'content='+body.replace(/\r?\n/g,'\\n'))
    }
    return {
      search:(q:string)=>JSON.parse(invoke('search',`query=${q}`,'limit=30','format=json')),
      read:(path:string)=>invoke('read',note(path)),
      properties:(path:string)=>JSON.parse(invoke('properties',note(path),'format=json')),
      backlinks:(path:string)=>invoke('backlinks',note(path)),write
    }
  }}
}
export function feishu(run=runner(env.KNOWFLOW_LARK || (win && env.APPDATA?join(env.APPDATA,'npm/node_modules/@larksuite/cli/bin/lark-cli.exe'):'lark-cli'))){
  function request(args:string[]){
    const result=JSON.parse(run(args))
    if(result.ok===false || result.error || result.code) throw Error('飞书请求失败，请核对资源和授权')
    return result
  }
  return {
    status(){
      const u=request(['auth','status']).identities?.user
      return {status:u?.status??'login_required',recordRead:String(u?.scope).split(/\s+/).includes('base:record:read')}
    },
    bind(token:string){
      if(!token||!/^[a-zA-Z0-9]+$/.test(token)) throw Error('无效 Base token')
      const base=(command:string,...args:string[])=>request(['base','+'+command,'--as','user','--base-token',token,'--format','json',...args])
      return {tables:()=>base('table-list'),table(id:string){
        if(!/^tbl\w+$/.test(id)) throw Error('无效 table ID')
        const target=['--table-id',id]
        return {
          fields:()=>base('field-list',...target),
          records(offset=0){
            if(!Number.isSafeInteger(offset)||offset<0) throw Error('无效分页位置')
            return base('record-list',...target,'--limit','30','--offset',String(offset))
          },
          async verify(recordId:string, fields:Record<string,string>, delays=[0,200,600,1200]) {
            if(!/^rec\w+$/.test(recordId)||!Object.keys(fields).length) throw Error('需要记录与检查字段')
            for (const delay of delays) {
              if(delay) await new Promise(resolve=>setTimeout(resolve,delay))
              const {data}=base('record-get',...target,'--record-id',recordId)
              const index=data.record_id_list.indexOf(recordId)
              if(index>=0 && Object.entries(fields).every(([key,value])=>{
                const col=data.fields.indexOf(key)
                return col>=0 && data.data[index][col]===value
              })) return true
            }
            return false // Never replay a write after an inconclusive read.
          },
          save(fields:Record<string,unknown>,recordId?:string,confirmed=false){
            if(recordId!==undefined&&!/^rec\w+$/.test(recordId)) throw Error('无效 record ID')
            if(!fields||Array.isArray(fields)||!Object.keys(fields).length) throw Error('缺少字段')
            if(confirmed!==true) return {preview:true,id,recordId,fields}
            return base('record-upsert',...target,...(recordId?['--record-id',recordId]:[]),'--json',JSON.stringify(fields))
          }
        }
      }}
    }
  }
}
