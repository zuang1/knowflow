import {execFileSync} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {course,project} from './project.ts'
import {session} from './session.ts'
import {feishu,obsidian} from './connectors.ts'

type Input=Record<string,string>
export function selectProject(input:Input,config:string){
  if(!input.url) return process.env.KNOWFLOW_PROJECT||process.cwd()
  const match=/^https:\/\/github\.com\/([\w-]+)\/([\w-][\w.-]*)\/?$/.exec(input.url)
  if(!match) throw Error('需要 GitHub 仓库 URL')
  const key=match[1]+'--'+match[2].replace(/\.git$/,'')
  const dir=dirname(config), file=join(dir,encodeURIComponent(input.url.replace(/\/$/,''))+'.json')
  if(existsSync(file)) return JSON.parse(readFileSync(file,'utf8')).root as string
  if(input.confirm!=='yes') throw Error('首次导入请确认下载')
  const root=mkdtempSync(join(dir,'repo-'))
  execFileSync('git',['clone','--no-checkout','--depth=40','--single-branch','--',input.url,root],{timeout:90000,stdio:'ignore',env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})
  writeFileSync(file,JSON.stringify({root,key}),{flag:'wx'})
  return root
}
const questions=['谁用它解决什么问题？','哪个依赖可替换？依据是什么？','画出模块边界并解释数据归属。','哪个文件可以作为阅读起点？','追踪一次请求从入口到结果。','解释一个函数的不变量。','哪次提交改变了行为？','设计最小实验并给出预期和实际差异。','如何在另一项目复用这个设计？']
export async function lesson(host:'codex'|'dsh',input:Input,cfg:Input,config:string){
  const root=selectProject({...input,confirm:'no'},config)
  const p=project({},root),n=Number(input.chapter??1)
  if(!Number.isInteger(n)||n<1||n>course.length) throw Error('无效章节')
  const title=course[n-1],topic=p.topic+':'+n
  const read=(id:string)=>session(host,['resume',cfg.space,id])
  const progress=read(topic)
  switch(input.action){
    case 'quiz':return {title,question:questions[n-1],experiment:'引用具体文件和行号，预测变更影响，再用测试或调用链核对。',criteria:['独立解释','源码证据','实验验证']}
    case 'checkpoint':
      if(input.confirm!=='yes')return {preview:true,title,done:input.done,next:input.next}
      return session(host,['save',cfg.space,topic,input.revision,input.done,input.next])
    case 'note':case 'sync':{
      if(!progress.revision||String(progress.revision)!==input.revision) throw Error('请先读取已保存的章节版本')
      const body=`# ${p.name} · ${n}. ${title}\n\n版本：${p.commit}\n\n## 学习记录\n${progress.done}\n\n## 自测\n${questions[n-1]}\n\n## 下一步\n${progress.next}`
      const confirm=input.confirm==='yes'
      if(input.action==='note'){
        if(!cfg.vault)throw Error('未绑定 Vault')
        const path=`KnowFlow/Drafts/${p.topic.split(':')[1]}-${p.commit.slice(0,10)}-${n}-r${progress.revision}.md`
        return obsidian().bind(cfg.vault).write('create',path,body,confirm)
      }
      if(!cfg.base||!cfg.table||!input.field||!input.record)throw Error('需绑定表并指定已有记录和文本字段')
      const table=feishu().bind(cfg.base).table(cfg.table)
      const fields={[input.field]:`${p.name} ${p.commit.slice(0,8)} 第${n}章 ${title} r${progress.revision} 下一步：${progress.next}`}
      const result=table.save(fields,input.record,confirm)
      return confirm?{verified:await table.verify(input.record,fields)}:result
    }
    case 'progress':return {topic:p.topic,chapters:course.map((name,i)=>({name,...read(p.topic+':'+(i+1))}))}
    default:throw Error('未知课程操作')
  }
}
