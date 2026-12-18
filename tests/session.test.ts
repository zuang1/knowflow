import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {run as a} from '../adapters/codex/index.ts'
import {run as b} from '../adapters/dsh/index.ts'
const dir=mkdtempSync(join(tmpdir(),'kf-'))
process.env.KNOWFLOW_HOME=dir
test.after(()=>rmSync(dir,{recursive:true}))
test('双向续学与冲突保护',()=>{
  const read=['resume','demo','注意力']
  const save=['save','demo','注意力','0','单头','多头']
  assert.equal(a(read).revision,0)
  b(save)
  assert.equal(a(read).next,'多头')
  assert.throws(()=>a(save),/冲突/)
  a(['save','demo','注意力','1','多头','练习'])
  assert.equal(b(read).next,'练习')
})
test('工作区隔离和无效输入',()=>{
  assert.equal(b(['resume','other','注意力']).revision,0)
  assert.throws(()=>a(['save','a','b','-1','c','d']))
})
