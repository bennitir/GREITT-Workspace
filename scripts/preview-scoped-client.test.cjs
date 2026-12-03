const test=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const {AsyncLocalStorage}=require('node:async_hooks');
const m={exports:{}};
new Function('module','exports',ts.transpileModule(fs.readFileSync('lib/core/preview-scoped-client.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText)(m,m.exports);
const {previewScopedClient}=m.exports;
function fixture(){
 const request=new AsyncLocalStorage();const connections=[],calls=[];
 const base={$transaction:async(fn,options)=>{
   const connection={token:'previous-user',company:'previous-company'};connections.push(connection);
   const tx={$executeRaw:async(parts,...values)=>{assert.match(parts.join('?'),/set_config.*preview_session_token/s);assert.match(parts.join('?'),/true.*true/s);[connection.token,connection.company]=values;},
     user:{findUnique:async()=>{await new Promise(r=>setTimeout(r,2));return {...connection};}},
     $queryRaw:async()=>({...connection})};
   calls.push(options);try{return await fn(tx);}finally{connection.token='';connection.company='';}
 },user:{}};
 return {request,connections,calls,client:previewScopedClient(base,async()=>request.getStore())};
}
test('concurrent requests keep tokens/company scopes on their own transactions',async()=>{
 const f=fixture();const result=await Promise.all([1,2].map(id=>f.request.run({sessionToken:'token-'+id,companyId:id},()=>f.client.user.findUnique({where:{id}}))));
 assert.deepEqual(result,[{token:'token-1',company:'1'},{token:'token-2',company:'2'}]);
 assert.ok(f.connections.every(c=>c.token===''&&c.company===''));
});
test('interactive transaction sets context once and retains Serializable',async()=>{
 const f=fixture();await f.request.run({sessionToken:'actor',companyId:3},()=>f.client.$transaction(async tx=>{
 assert.deepEqual(await tx.user.findUnique({}),{token:'actor',company:'3'});assert.deepEqual(await tx.$queryRaw([]),{token:'actor',company:'3'});
 },{isolationLevel:'Serializable'}));assert.equal(f.connections.length,1);assert.equal(f.calls[0].isolationLevel,'Serializable');
});
test('rollback clears context; next unauthenticated operation sets empty scope',async()=>{
 const f=fixture();await assert.rejects(f.request.run({sessionToken:'actor',companyId:3},()=>f.client.$transaction(async()=>{throw Error('abort');})),/abort/);
 const result=await f.request.run({sessionToken:'',companyId:null},()=>f.client.$queryRaw([]));assert.deepEqual(result,{token:'',company:''});
 assert.ok(f.connections.every(c=>c.token===''&&c.company===''));
});
test('array transaction rejected, never leaks operations outside transaction',()=>{const f=fixture();assert.throws(()=>f.client.$transaction([]),/interactive/);assert.equal(f.connections.length,0);});
