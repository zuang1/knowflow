import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {setup} from '../src/workspace.ts'
import {apply} from '../adapters/dsh/plugin.mjs'
import {feishu} from '../src/connectors.ts'
test('DSH 注册到模拟宿主，Codex stdio 进程恢复',async t=>{
  const dir=mkdtempSync('.kf-test-')
  t.after(()=>rmSync(dir,{recursive:true}))
  process.env.KNOWFLOW_HOME=dir
  setup('demo');setup('demo');assert.throws(()=>setup('other'))
  const registry=new Map()
  apply({tools:{register:tool=>registry.set(tool.name,tool)}})
  assert.equal(registry.size,9)
  assert.ok(registry.has('knowflow_project'))
  await registry.get('knowflow_save').execute({input:JSON.stringify({topic:'注意力',revision:'0',done:'单头',next:'多头'})})
  const input=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'knowflow_resume',arguments:{topic:'注意力'}}})+'\n'
  const result=JSON.parse(execFileSync(process.execPath,['adapters/codex/server.ts'],{input,encoding:'utf8'}))
  assert.equal(JSON.parse(result.result.content[0].text).next,'多头')
})
test('飞书读后验证：过期值只重读不重复写',async()=>{
  let reads=0
  const table=feishu(args=>{
    assert.equal(args[1],'+record-get')
    return JSON.stringify({data:{fields:['状态'],record_id_list:['recA'],data:[[reads++?'完成':'待办']]}})
  }).bind('demo').table('tblA')
  assert.ok(await table.verify('recA',{状态:'完成'},[0,0]))
  assert.equal(await table.verify('recA',{状态:'未完成'},[0]),false)
})

test('project map and scoped source reading',async()=>{
  const {project}=await import('../src/project.ts')
  const overview=project({})
  assert.ok(overview.total>0)
  assert.equal(overview.course.length,9)
  assert.match(project({file:'package.json'}).lines[0],/^1:/)
  assert.throws(()=>project({file:'../package.json'}))
  assert.throws(()=>project({offset:'-1'}))
})

test('章节预览、跨端续学、测验及隔离',async t=>{
  const dir=mkdtempSync('.kf-test-')
  t.after(()=>rmSync(dir,{recursive:true}))
  process.env.KNOWFLOW_HOME=dir
  setup('project')
  const {invoke}=await import('../src/workspace.ts')
  const args={action:'checkpoint',chapter:'1',revision:'0',done:'overview',next:'stack'}
  assert.ok((await invoke('dsh','lesson',args)).preview)
  await invoke('dsh','lesson',{...args,confirm:'yes'})
  const {chapters}=await invoke('codex','lesson',{action:'progress'})
  assert.equal(chapters[0].next,'stack');assert.equal(chapters[1].revision,0)
  assert.ok((await invoke('codex','lesson',{action:'quiz'})).question)
  assert.throws(()=>invoke('dsh','project',{url:'https://example.org/x/y'}))
})
