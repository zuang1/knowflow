import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {realpathSync} from 'node:fs'
import {basename} from 'node:path'

export const course=['项目用途与用户场景','技术栈与前置知识','整体架构与数据流','目录与文件地图','入口与业务调用链','模块精读','Git 演进','动手实验','复述与迁移']
function role(path:string){
  if(/(^|\/)readme/i.test(path)) return '项目介绍'
  if(/(lock\.json|\.lock|\.min\.js|\.gitkeep)$/.test(path)) return '辅助文件'
  if(/(^|\/)(package\.json|Cargo.toml|pyproject.toml|go.mod|pom.xml|requirements.txt)$/.test(path)) return '依赖与工程配置'
  if(/(^|\/)(tests?\/|.*\.(test|spec)\.)/.test(path)) return '测试'
  if(/\.(md|rst)$/i.test(path)) return '文档'
  if(/(^|\/)(main|app|cli|server|index|plugin)\./.test(path)) return '候选入口'
  return '待精读'
}
// Read immutable Git objects only. Never follow working-tree links or execute project scripts.
export function project(input:Record<string,string>,root=process.env.KNOWFLOW_PROJECT||process.cwd()){
  const cwd=realpathSync(root)
  function git(...args:string[]){
    return execFileSync('git',['--no-replace-objects','--no-lazy-fetch',...args],{cwd,encoding:'utf8',timeout:10000,maxBuffer:16*1024*1024,stdio:['ignore','pipe','ignore']})
  }
  if(git('rev-parse','--show-prefix').trim()) throw Error('请指定仓库根目录')
  const commit=git('rev-parse','--verify','HEAD^{commit}').trim()
  const topic='project:'+createHash('sha256').update(cwd).digest('hex').slice(0,20)+':'+commit
  const entries=git('ls-tree','-rlz',commit).split('\0').flatMap(row=>{
    const parts=/^100(?:644|755) blob (\w+) +([0-9]+)\t([^\r\n]+)$/.exec(row)
    if(!parts) return []
    const [,oid,size,path]=parts
    if(/(^|\/)(\.env|\.git|\.ssh|node_modules\/|dist\/|build\/|id_rsa|credentials|secrets?)|\.(pem|key|p12|db)$/i.test(path)) return []
    return [{path,oid,size:Number(size),role:role(path)}]
  })
  function read(path:string){
    const e=entries.find(x=>x.path===path)
    if(!e||e.size>512000) throw Error('文件不在可读索引或超过 512KB')
    const source=git('cat-file','blob',e.oid)
    if(source.includes('\0')) throw Error('不支持二进制')
    return source
  }
  const start=Number(input.offset??0)
  if(!Number.isSafeInteger(start)||start<0) throw Error('无效偏移')
  const languages:Record<string,number>={}
  for(const {path} of entries){
    const ext=path.match(/\.([a-z0-9]+)$/i)?.[1]
    if(ext) languages[ext]=(languages[ext]||0)+1
  }
  let packages:string[]=[]
  if(entries.some(e=>e.path==='package.json'&&e.size<=512000)){
    try{const manifest=JSON.parse(read('package.json'));packages=Object.keys({...manifest.dependencies,...manifest.devDependencies}).slice(0,80)}catch{}
  }
  const meta={name:basename(cwd),commit,topic}
  if(input.file){
    const lines=read(input.file).split(/\r?\n/)
    const chunk=lines.slice(start,start+60)
    const imports=lines.flatMap((line,i)=>{
      const match=line.match(/(?:\bfrom\s+|\bimport\s*\(?|\brequire\s*\()\s*['"]([^'"]{1,180})['"]|^\s*(?:from|import)\s+([\w.]+)/)
      return match?[{line:i+1,module:match[1]||match[2]}]:[]
    }).slice(0,100)
    return {...meta,imports,file:input.file,lines:chunk.map((line,i)=>`${start+i+1}: ${line.slice(0,300)}`),next:start+60<lines.length?start+60:null}
  }
  const index=entries.slice(start,start+50)
  const readme=entries.find(e=>/^readme(\.md)?$/i.test(e.path)&&e.size<=512000)
  return {...meta,languages,packages,course,total:entries.length,index,next:start+50<entries.length?start+50:null,
    summary:start===0&&readme?read(readme.path).slice(0,1800):undefined,
    keyFiles:entries.filter(e=>['依赖与工程配置','候选入口'].includes(e.role)).slice(0,25).map(e=>e.path),
    history:start===0?git('log','-8','--format=%h %as %s',commit).slice(0,1600):undefined}
}
