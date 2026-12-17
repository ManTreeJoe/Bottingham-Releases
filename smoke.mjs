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
writeFileSync('smoke-passed','ok')
