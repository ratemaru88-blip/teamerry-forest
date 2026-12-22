const fs=require('node:fs/promises'),path=require('node:path'),zlib=require('node:zlib'),{png,webp}=require('./storage-v2.cjs');
async function restore(backup,dest){
 if(![1,2].includes(backup.schemaVersion)||backup.environment!=='local-test-only'||!Array.isArray(backup.posts))throw Error('Unsupported backup');
 const fileNames=post=>JSON.parse(Buffer.from(post.files['record.json'],'base64')).schemaVersion===2?['record.json','original.json.gz','drawing.png','preview.webp']:['record.json','original.json','drawing.png','composite.png'];
 const seen=new Set();for(const post of backup.posts){if(!/^test-[a-z0-9-]{16,64}$/.test(post.id)||seen.has(post.id))throw Error('Invalid backup ID');seen.add(post.id);for(const n of fileNames(post))if(typeof post.files[n]!=='string')throw Error('Missing backup file');const r=JSON.parse(Buffer.from(post.files['record.json'],'base64')),o=JSON.parse(r.schemaVersion===2?zlib.gunzipSync(Buffer.from(post.files['original.json.gz'],'base64'),{maxOutputLength:2097152}):Buffer.from(post.files['original.json'],'base64'));if(r.id!==post.id||o.id!==post.id)throw Error('Mismatched backup');png('data:image/png;base64,'+post.files['drawing.png']);if(r.schemaVersion===2)webp('data:image/webp;base64,'+post.files['preview.webp']);else png('data:image/png;base64,'+post.files['composite.png']);}
 // Destination must not exist: never overwrite an existing data directory.
 await fs.mkdir(path.resolve(dest));await fs.mkdir(path.join(dest,'posts'));await fs.mkdir(path.join(dest,'staging'));
 for(const post of backup.posts){const dir=path.join(dest,'posts',post.id);await fs.mkdir(dir);for(const n of fileNames(post))await fs.writeFile(path.join(dir,n),Buffer.from(post.files[n],'base64'),{flag:'wx'});}
 return backup.posts.length;
}
if(require.main===module){const [file,dest]=process.argv.slice(2);if(!file||!dest)throw Error('node restore.cjs backup.json NEW_DIRECTORY');fs.readFile(file,'utf8').then(JSON.parse).then(b=>restore(b,dest)).then(n=>console.log(`Restored ${n} posts to a new TEST directory`)).catch(e=>{console.error(e.message);process.exitCode=1})}module.exports={restore};
