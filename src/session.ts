import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'

export function session(host:'codex'|'dsh', args:string[]) {
  const [action,space,topic,rev,done,next] = args
  const writing = action === 'save'
  if (!['save','resume'].includes(action) || args.length !== (writing?6:3) ||
      args.some(x=>!x.trim() || x.length>4096 || x.includes('\0')) ||
      (writing && (!/^\d+$/.test(rev) || !Number.isSafeInteger(Number(rev)))))
    throw Error('resume <workspace> <topic> | save <workspace> <topic> <revision> <done> <next>')
  const dir = process.env.KNOWFLOW_HOME || join(process.env.LOCALAPPDATA || homedir(),'.knowflow')
  mkdirSync(dir,{recursive:true, mode:0o700})
  const db = new DatabaseSync(join(dir,'learning.db'))
  try {
    db.exec(`PRAGMA busy_timeout=3000;
      CREATE TABLE IF NOT EXISTS checkpoints(
        space TEXT, topic TEXT, revision INTEGER, host TEXT, done TEXT, next TEXT,
        saved TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(space,topic,revision))`)
    if (!writing) return db.prepare(`SELECT * FROM checkpoints WHERE space=? AND topic=?
      ORDER BY revision DESC LIMIT 1`).get(space,topic) ?? {space,topic,revision:0}
    const row=db.prepare(`INSERT INTO checkpoints(space,topic,revision,host,done,next)
      SELECT ?,?,?,?,?,? WHERE (SELECT coalesce(max(revision),0) FROM checkpoints
      WHERE space=? AND topic=?)=? RETURNING *`).get(space,topic,Number(rev)+1,host,done,next,space,topic,Number(rev))
    if (!row) throw Error('进度版本冲突，请重新读取并确认')
    return row
  } finally { db.close() }
}
