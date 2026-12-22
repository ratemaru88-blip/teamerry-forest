'use strict';
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {Store,LIMITS,TestError}=require('./storage-v2.cjs');
async function createServer(options={}){
 if(!options.ephemeral&&!await require('./google-adapter.cjs').enabled())throw Error('production_config_required');
 const root=__dirname,privateDir=options.dir||path.join(root,process.env.TEAMERRY_TEST_MOBILE==='1'?'.private-mobile':'.private'),store=new Store(privateDir,options);await store.init();
 const adminKey=options.adminKey||crypto.randomBytes(32).toString('hex');
 if(!options.ephemeral)await fs.writeFile(path.join(privateDir,'admin-key.txt'),adminKey,{mode:0o600});
 const loopback=req=>['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
 const server=http.createServer(async(req,res)=>{
  const start=performance.now();res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','SAMEORIGIN');
  const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  try{
   const url=new URL(req.url,'http://localhost'),pathname=decodeURIComponent(url.pathname);
   if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`)throw new TestError('origin_denied',403);
   if(pathname.startsWith('/api/admin')||pathname==='/admin'){
    if(!loopback(req))throw new TestError('admin_loopback_only',403);
    if(pathname.startsWith('/api/admin')&&req.headers.authorization!==`Bearer ${adminKey}`)throw new TestError('unauthorized',401);
   }
   const body=async()=>{let size=0,chunks=[];for await(const c of req){size+=c.length;if(size>LIMITS.requestBytes)throw new TestError('too_large',413);chunks.push(c)}try{return JSON.parse(Buffer.concat(chunks).toString())}catch{throw new TestError('invalid_json')}};
   const adapter=require('./google-adapter.cjs'),cloud=!options.ephemeral&&await adapter.enabled();
   if(req.method==='POST'&&pathname==='/api/submit'){const payload=await body();if(cloud){const result=await adapter.submit(payload);return send(200,{...result,storageMs:performance.now()-start,backend:'google-apps-script-test'});}const result=await store.save(payload);return send(200,{...result,storageMs:performance.now()-start,backend:'local-filesystem-test'});}
   if(req.method==='POST'&&pathname==='/api/device-report'){const report=await body();if(!report||!['load','manual','performance','diagnostic'].includes(report.kind)||JSON.stringify(report).length>64000)throw new TestError('invalid_device_report');const dir=path.join(privateDir,'device-reports');await fs.mkdir(dir,{recursive:true});await fs.writeFile(path.join(dir,Date.now()+'-'+crypto.randomUUID()+'.json'),JSON.stringify(report,null,2),{flag:'wx'});return send(200,{ok:true});}
   if(req.method==='GET'&&pathname==='/api/admin/posts')return send(200,cloud?await adapter.call('list'):{posts:await store.list()});
   if(req.method==='GET'&&pathname==='/api/admin/backup'){res.setHeader('Content-Disposition','attachment; filename="guestbook-test-backup.json"');return send(200,cloud?await adapter.call('backup'):await store.backup());}
   const update=/^\/api\/admin\/posts\/(test-[a-z0-9-]+)$/.exec(pathname);
   if(req.method==='POST'&&update){const p=await body();return send(200,cloud?await adapter.call('update',{id:update[1],status:p.status,revision:p.revision}):{post:await store.update(update[1],p.status,p.revision)});}
   const asset=/^\/api\/(admin|public)\/asset\/(test-[a-z0-9-]+)\/(original.json|drawing.png|composite.png)$/.exec(pathname);
   if(req.method==='GET'&&asset){if(cloud){if(asset[1]==='public'&&asset[3]!=='composite.png')throw new TestError('not_found',404);const a=await adapter.call(asset[1]==='public'?'publicAsset':'asset',{id:asset[2],name:asset[3]});res.writeHead(200,{'Content-Type':a.mime});return res.end(Buffer.from(a.base64,'base64'));}const data=await store.asset(asset[2],asset[3],asset[1]==='public'),r=await store.read(asset[2]);res.writeHead(200,{'Content-Type':asset[3]==='composite.png'&&r.schemaVersion===2?'image/webp':asset[3].endsWith('.png')?'image/png':'application/json'});return res.end(data);}
   if(req.method==='GET'&&pathname==='/api/public'){const offset=Math.max(0,Number(url.searchParams.get('offset'))||0),limit=Math.min(20,Math.max(1,Number(url.searchParams.get('limit'))||2));if(cloud)return send(200,await adapter.call('public',{offset,limit}));const all=(await store.list()).filter(p=>p.status==='approved'&&p.corner==='guestbook');return send(200,{total:all.length,posts:all.slice(offset,offset+limit).map(p=>({id:p.id,name:p.name,lang:p.lang,publishedAt:p.publishedAt,placement:p.placement,paperAsset:p.preview?.paperAsset}))});}
   if(req.method==='GET'&&pathname==='/api/health')return send(200,{ok:true,environment:'guestbook-production-manager',backend:cloud?'google-apps-script':'local-filesystem',limits:LIMITS});
   if(!['GET','HEAD'].includes(req.method))throw new TestError('method_not_allowed',405);
   const staticMap={'/':'public/index.html','/admin':'public/admin.html','/book':'public/book.html','/bridge.js':'public/bridge.js','/admin.js':'public/admin.js','/book.js':'public/book.js','/test.css':'public/test.css','/writing-core.js':'public/writing-core.js','/device.js':'public/device.js','/diagnostics.js':'public/diagnostics.js','/diagnostics':'public/diagnostics.html','/asset-review':'public/asset-review.html','/runtime/write_screen.html':'runtime/write_screen.html','/runtime/scrapbook_view.html':'runtime/scrapbook_view.html'};
   let file=staticMap[pathname];
   if(pathname==='/guestbook-navigation.js')file='public/guestbook-navigation.js';
   if(pathname==='/guestbook-navigation.css')file='public/guestbook-navigation.css';
   if(pathname==='/shared/paper-v1.webp')file='public/shared/paper-v1.webp';
   if(pathname==='/gas-source')file='public/gas-source.html';
   if(pathname.startsWith('/comparison/')&&/^\/comparison\/[a-z_]+\.png$/.test(pathname))file='public'+pathname;
   if(!file)throw new TestError('not_found',404);
   let bytes=await fs.readFile(path.join(root,file));
   if(pathname==='/runtime/write_screen.html')bytes=Buffer.from(bytes.toString().replace('</head>','<link rel="stylesheet" href="/guestbook-navigation.css"></head>').replace('</body>','<script src="/guestbook-navigation.js"></script><script src="/bridge.js"></script><script src="/device.js"></script></body>'));
   const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp'}[path.extname(file)]||'application/octet-stream';if(pathname==='/shared/paper-v1.webp')res.setHeader('Cache-Control','public,max-age=86400');res.writeHead(200,{'Content-Type':mime});res.end(req.method==='HEAD'?undefined:bytes);
  }catch(e){if(e.code==='ENOENT')return send(404,{ok:false,code:'not_found'});send(e.status||500,{ok:false,code:e.code||'save_failed'});}
 });return {server,store,adminKey};
}
if(require.main===module)createServer().then(({server})=>{const host='127.0.0.1',port=Number(process.env.TEAMERRY_TEST_PORT||18947);server.listen(port,host,()=>{console.log(`Independent Guestbook PHASE4 TEST http://${host}:${port}/`);console.log('OPPO same Wi-Fi: http://192.168.11.5:'+port+'/');});}).catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={createServer};
