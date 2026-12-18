import test from 'node:test'
import assert from 'node:assert/strict'
import {feishu,obsidian} from '../src/connectors.ts'
test('绑定知识库、禁止越界、写入预览',()=>{
  const calls:string[][]=[]
  const vault=obsidian(a=>{calls.push(a);return '学习'}).bind('学习')
  assert.throws(()=>vault.read('../私人.md'))
  assert.throws(()=>vault.write('append','正式.md','a',true))
  vault.write('create','KnowFlow/Drafts/a.md','a')
  assert.equal(calls.length,1)
  vault.write('create','KnowFlow/Drafts/a.md','a',true)
  assert.deepEqual(calls[1],['vault=学习','create','path=KnowFlow/Drafts/a.md','content=a'])
})
test('飞书预览不联网，绑定用户身份与记录',()=>{
  const calls:string[][]=[]
  const table=feishu(a=>{calls.push(a);return '{}'}).bind('demo').table('tblA')
  table.save({标题:'a'})
  assert.throws(()=>table.save({标题:'a'},'',true))
  assert.equal(calls.length,0)
  table.save({标题:'学习'},'recA',true)
  assert.ok(['user','recA','tblA','+record-upsert'].every(v=>calls[0].includes(v)))
})
