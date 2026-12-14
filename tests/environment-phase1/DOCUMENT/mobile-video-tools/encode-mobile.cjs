const {spawn}=require('child_process'),fs=require('fs'),crypto=require('crypto'),path=require('path');
const base=path.resolve(__dirname,'../../assets/winter-v2');
const decode=(process.env.TEAMERRY_FFMPEG||'C:/Program Files/MediaHuman/Audio Converter/ffmpeg.exe');
const encode=(process.env.TEAMERRY_VP8_ENCODER||path.join(require('os').homedir(),'AppData/Local/ms-playwright/ffmpeg-1011/ffmpeg-win64.exe'));
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
fs.mkdirSync(path.join(__dirname,'assets-v3'),{recursive:true});
const inventory=[];
(async()=>{for(const slot of ['day','evening_a','evening_b','night']){
 const input=path.join(base,'forest_winter_'+slot+'.webm'),output=path.join(__dirname,'assets-v3','forest_winter_'+slot+'_mobile.webm');
 if(fs.existsSync(output))throw Error('Will not overwrite derivative '+output);
 const before=hash(input),filter='[0:v]scale=1280:720:flags=lanczos,fps=18,split=2[main][copy];[copy]trim=duration=0.5,setpts=PTS-STARTPTS,fps=18[head];[main][head]xfade=transition=fade:duration=0.5:offset=5.42,trim=start=0.5,setpts=PTS-STARTPTS,format=yuvj420p[out]';
 const a=spawn(decode,['-hide_banner','-loglevel','warning','-i',input,'-filter_complex',filter,'-map','[out]','-an','-c:v','mjpeg','-q:v','2','-fps_mode','passthrough','-threads','4','-f','image2pipe','pipe:1'],{windowsHide:true});
 const b=spawn(encode,['-hide_banner','-loglevel','warning','-f','image2pipe','-framerate','18','-c:v','mjpeg','-i','pipe:0','-an','-c:v','libvpx','-b:v','1900k','-crf','6','-deadline','good','-cpu-used','2','-threads','4','-g','36','-pix_fmt','yuv420p','-n',output],{windowsHide:true});
 let errors='';a.stderr.on('data',d=>errors+=d);b.stderr.on('data',d=>errors+=d);a.stdout.pipe(b.stdin);b.stdin.on('error',()=>{});
 const exits=await Promise.all([new Promise(r=>a.on('close',r)),new Promise(r=>b.on('close',r))]);
 if(exits.some(x=>x!==0))throw Error(errors.slice(-5000));
 if(hash(input)!==before)throw Error('Original changed');
 const entry={slot,file:path.basename(output),bytes:fs.statSync(output).size,width:1280,height:720,fps:18,codec:'VP8',audio:false,sourceSha256:before,sha256:hash(output),loop:'0.5s wrap crossfade; original untouched'};inventory.push(entry);
 fs.writeFileSync(path.join(__dirname,'mobile-video-inventory.json'),JSON.stringify(inventory,null,2));console.log(JSON.stringify(entry));
}})().catch(e=>{console.error(e);process.exitCode=1});



