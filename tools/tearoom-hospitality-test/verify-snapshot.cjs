const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'DOCUMENT/package-manifest.json'),'utf8'));
for(const [name,expected] of Object.entries(manifest.files)){const file=path.resolve(__dirname,name);assert(file.startsWith(path.resolve(__dirname)+path.sep));const actual=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');assert.equal(actual,expected,name);}
console.log(Object.keys(manifest.files).length+' client/material files match the reviewed local TEST snapshot.');
