import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {feishu,obsidian} from '../src/connectors.ts'
import {run as dsh} from '../adapters/dsh/index.ts'
import {run as codex} from '../adapters/codex/index.ts'

test('模拟收集箱 → 草稿 → DSH 保存 → 飞书断网补写 → Codex 续学',t=>{
  const dir=mkdtempSync(join(tmpdir(),'kf-flow-'))
  process.env.KNOWFLOW_HOME=dir
  t.after(()=>rmSync(dir,{recursive:true}))
  const item={title:'自注意力',status:'待处理'}
  let offline=true
  const table=feishu(args=>{
    if(args[1]==='+record-list') return JSON.stringify([item])
    assert.equal(args[1],'+record-upsert')
    assert.ok(args.includes('recDemo'))
    if(offline) throw Error('断网')
    Object.assign(item,JSON.parse(args[args.indexOf('--json')+1]))
    return '{}'
  }).bind('demo').table('tblDemo')
  const notes=new Map<string,string>()
  const vault=obsidian(([target,cmd,path,body])=>{
    if(target==='vaults') return '学习'
    assert.equal(target,'vault=学习')
    if(cmd==='read') return notes.get(path) ?? ''
    assert.equal(cmd,'create')
    assert.ok(!notes.has(path))
    notes.set(path,body.slice(8).replaceAll('\\n','\n'))
    return 'OK'
  }).bind('学习')
  const {title}=table.records()[0]
  const path=`KnowFlow/Drafts/${title}.md`
  const body=`# ${title}\n待验证：为什么要缩放点积？`
  vault.write('create',path,body)
  assert.equal(notes.size,0)
  vault.write('create',path,body,true)
  assert.equal(vault.read(path),body)
  dsh(['save','demo',title,'0',path,'推导缩放因子'])
  const sync=()=>table.save({status:'已整理'},'recDemo',true)
  assert.throws(sync,/断网/)
  assert.equal(item.status,'待处理')
  offline=false
  sync()
  assert.equal(table.records()[0].status,'已整理')
  const saved=codex(['resume','demo',title])
  assert.equal(saved.next,'推导缩放因子')
  assert.equal(saved.done,path)
  assert.equal(notes.size,1)
})
