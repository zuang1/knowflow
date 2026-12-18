import {project} from './project.ts'
const [, ,root,file,offset]=process.argv
console.log(JSON.stringify(project({file,offset},root),null,2))
