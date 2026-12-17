import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const root=process.argv[2]
const {Workspace,snapshot}=await import(pathToFileURL(join(root,'app/roaming/engine.mjs')))
const engine=new Workspace(join(root,'engine'),mkdtempSync(join(tmpdir(),'bottingham-test-')))
try{
 assert(engine.available)
 const url=await engine.pairing()
 assert(url.startsWith(engine.origin+'/pair#token='))
 assert.equal((await fetch(engine.origin)).status,200)
 assert.deepEqual(snapshot(engine.db),[])
}finally{engine.closing=true;await engine.stop()}
assert.equal(engine.child,null)
await assert.rejects(fetch(engine.origin))
const {folderRoot,target,findFiles}=await import(pathToFileURL(join(root,'app/roaming/desktop.mjs')))
const folder=folderRoot(mkdtempSync(join(tmpdir(),'bottingham-files-')))
writeFileSync(join(folder,'Notes.txt'),'Local desktop check')
writeFileSync(join(folder,'secret-notes.txt'),'Skip')
assert.deepEqual(await findFiles(folder,'notes'),['Notes.txt'])
assert.equal(target(folder,'Notes.txt'),join(folder,'Notes.txt'))
assert.equal(target(folder,'../Notes.txt'),undefined)
const {scanDownloads,selection,trashUnchanged}=await import(pathToFileURL(join(root,'app/roaming/downloads.mjs')))
const scratch=mkdtempSync(join(tmpdir(),'bottingham-sample-'))
writeFileSync(join(scratch,'Test.txt'),'test')
writeFileSync(join(scratch,'Busy.crdownload'),'skip')
const plan=await scanDownloads(scratch,tmpdir())
assert.equal(plan.entries.size,1)
const [item]=selection(plan,[...plan.entries.keys()])
assert.equal(item.name,'Test.txt')
const calls=[]
assert(await trashUnchanged(plan.root,item,file=>calls.push(file)))
assert.deepEqual(calls,[join(plan.root,'Test.txt')])
writeFileSync(join(scratch,'Test.txt'),'changed')
assert.equal(await trashUnchanged(plan.root,item,()=>calls.push('bad')),false)
assert.equal(calls.length,1)
const {namedFile}=await import(pathToFileURL(join(root,'app/roaming/desktop.mjs')))
assert.equal(namedFile(folder,'Edit Notes.txt'),join(folder,'Notes.txt'))
assert.equal(namedFile(folder,'Edit ../Notes.txt'),undefined)
writeFileSync('smoke-passed','ok')
