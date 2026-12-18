import {run as codex} from '../adapters/codex/index.ts'
import {run as dsh} from '../adapters/dsh/index.ts'
const [host,...args]=process.argv.slice(2)
try {
  if(host!=='codex' && host!=='dsh') throw Error('choose codex or dsh')
  console.log(JSON.stringify((host==='codex'?codex:dsh)(args)))
} catch(e){console.error((e as Error).message);process.exitCode=1}
