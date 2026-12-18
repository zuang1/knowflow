import {createInterface} from 'node:readline'
import {commands,invoke} from '../../src/workspace.ts'
const tools=Object.entries(commands).map(([action,description])=>({name:'knowflow_'+action,description,
  inputSchema:{type:'object',properties:Object.fromEntries(['action','chapter','record','field','file','offset','topic','done','next','revision','query','vault','url','confirm','list'].map(k=>[k,{type:'string'}])),additionalProperties:false}}))
for await(const line of createInterface({input:process.stdin})) {
  let id=null
  try {
    const req=JSON.parse(line)
    if(req.id===undefined)continue
    id=req.id
    let result
    if(req.method==='initialize') result={protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'knowflow',version:'0.2.0-alpha.1'}}
    else if(req.method==='tools/list')result={tools}
    else if(req.method==='tools/call' && tools.some(t=>t.name===req.params.name)){
      const value=await invoke('codex',req.params.name.slice(9),req.params.arguments??{})
      result={content:[{type:'text',text:JSON.stringify(value)}]}
    } else throw Error()
    console.log(JSON.stringify({jsonrpc:'2.0',id,result}))
  } catch {console.log(JSON.stringify({jsonrpc:'2.0',id,error:{code:-32602,message:'检查初始化、参数与进度版本'}}))}
}
