import {setup} from './workspace.ts'
const [space,vault,base,table]=process.argv.slice(2)
setup(space,vault,base,table)
console.log('工作台已初始化')
