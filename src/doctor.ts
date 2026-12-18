import {feishu,obsidian} from './connectors.ts'
const report:Record<string,unknown>={}
try {
  const vaultCount=obsidian().vaults().length
  report.obsidian={vaultCount}
  if(!vaultCount) process.exitCode=1
} catch { report.obsidian={error:'检查 CLI、应用与 PATH'}; process.exitCode=1 }
try {
  const f=feishu().status()
  report.feishu=f
  if(f.status!=='ready'||!f.recordRead) process.exitCode=1
} catch { report.feishu={error:'检查 CLI 和登录'}; process.exitCode=1 }
console.log(JSON.stringify(report))
