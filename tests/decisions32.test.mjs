import test from 'node:test'
import assert from 'node:assert/strict'
import {dispatchPlan,learnFare,stressPlan} from '../web/decisions32.js'
test('Stress budget covers every combination and monthly break-even',()=>{
 const risk=stressPlan(1800,300,600000)
 assert.equal(risk.states.length,7)
 assert.equal(risk.worst.net,-228000)
 assert.equal(risk.target,2779)
 assert.equal(stressPlan(risk.target,300,600000).worst.net>=0,true)
 assert.equal(stressPlan(risk.target-1,300,600000).worst.net<0,true)
 assert.equal(stressPlan(1800,-1,600000).target,null)
 assert.throws(()=>stressPlan(-1,300,0))
})
const line={src:'أشمون',dest:'المنوفية'}
const job={...line,state:1,scheduled:10,updated:1,offers:[],vehicles:['car','bike']}
const shifts=['car','bike'].map(vehicle=>({...line,start_at:0,end_at:11,driver:vehicle,vehicle}))
test('Augmenting paths recover a second match and never reuse a captain',()=>{
 const trips=[{...job,id:'a'},{...job,id:'b',vehicles:['car']}]
 const {plan}=dispatchPlan({trips,shifts,invites:[]},5)
 assert.equal(plan.get('a').driver,'bike')
 assert.equal(plan.get('b').driver,'car')
 assert.equal(dispatchPlan({trips,shifts:[shifts[0],shifts[0]],invites:[]},5).plan.size,1)
})
test('Expired, invited, occupied, bid and incompatible routes skipped',()=>{
 const trips=[{...job,id:'a'}]
 const run=(extra={},time=5)=>dispatchPlan({trips,shifts,invites:[],...extra},time).plan.size
 assert.equal(run({},2000000),0)
 assert.equal(run({trips:[{...job,offers:[{}]}]}),0)
 assert.equal(run({trips:[{...job,src:'بعيد'}]}),0)
 assert.equal(run({trips:[...trips,{state:2,driver:'car',scheduled:9}],invites:[{driver:'bike',trip:'a'}]}),0)
})
test('Personal fare model learns from completed rides only, rejects sparse or flat samples',()=>{
 const rows=Array.from({length:40},(_,i)=>({...line,vehicle:'car',kind:0,created:i*2,updated:i*2+1,state:5,seats:i%2+1,fare:i%2?100:50}))
 const query={...line,vehicles:['car'],kind:0,seats:2}
 const model=learnFare(rows,query,90)
 assert.equal(model.fare,100)
 assert.ok(model.mae<model.reference)
 assert.equal(learnFare(rows,query,40),null)
 assert.equal(learnFare(rows.map(x=>({...x,fare:10})),query,90),null)
 assert.deepEqual(learnFare([...rows,{...rows[0],updated:100,fare:900}],query,90),model)
 assert.equal(learnFare(rows.map(x=>({...x,state:6})),query,90),null)
})
