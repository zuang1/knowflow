import {commands,invoke} from '../../src/workspace.ts'
export const name='knowflow'
export const inject=['tools']
export function apply(ctx){
  for(const [action,description] of Object.entries(commands)){
    ctx.tools.register({name:'knowflow_'+action,host:'independent',description,
      parameters:{type:'object',properties:{input:{type:'string',description:'JSON object with string values, or {}'}},required:['input']},
      output:{schema:{type:'object',properties:{result:{type:'string'}},required:['result']},
        render:(_,v)=>[{type:'text',text:v.result}]},
      async execute({input}){return {result:JSON.stringify(await invoke('dsh',action,JSON.parse(input)))}}})
  }
}
