import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const token=randomUUID()
const s=spawn(process.execPath,['forum/server.mjs'],{windowsHide:true,env:{...process.env,FORUM_PORT:'28947',FORUM_USERS:JSON.stringify({[token]:{id:'test',role:'seeker'}})}})
try{
 await new Promise(r=>setTimeout(r,1500))
 const call=(key,body)=>fetch('http://127.0.0.1:28947/api/forum',{method:'POST',headers:{authorization:'Bearer '+key},body:JSON.stringify(body)})
 assert.equal((await call('invalid',{})).status,401)
 assert.equal((await call(token,{action:'rules',role:'platform',min:1})).status,400)
 const view=await (await call(token,{})).json()
 assert.equal(view.role,'seeker')
 assert.equal(view.menu_entry.tabs.length,4)
 assert.equal(view.audit,undefined)
 console.log('HTTP test passed')
}finally{s.kill()}
