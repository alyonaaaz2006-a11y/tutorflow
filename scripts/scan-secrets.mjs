import {execFileSync} from 'node:child_process';
const revisions=execFileSync('git',['rev-list','--all'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
const patterns=[/sk-(?:proj-)?[A-Za-z0-9_-]{20,}/,/gh[pousr]_[A-Za-z0-9]{20,}/,/-----BEGIN (?:RSA |OPENSSH )?PRIVATE KEY-----/,/sb_secret_[A-Za-z0-9_-]{15,}/];
let count=0;
for(const rev of revisions){
 const files=execFileSync('git',['ls-tree','-r','--name-only',rev],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 for(const file of files){
  if(/(^|\/)\.env(?:$|\.)/.test(file)&&!file.endsWith('.env.example'))throw Error(`Environment file committed at ${rev.slice(0,7)}: ${file}`);
  if(/\.(png|jpe?g|woff2?)$/.test(file))continue;
  const text=execFileSync('git',['show',`${rev}:${file}`],{encoding:'utf8',maxBuffer:10e6});
  if(patterns.some(pattern=>pattern.test(text)))throw Error(`Potential credential at ${rev.slice(0,7)}: ${file}`);
  if(/\/Users\/[a-z][a-z._-]*\//i.test(text))throw Error(`Personal machine path at ${rev.slice(0,7)}: ${file}`);
  count++;
 }
}
console.log(`Checked ${revisions.length} commits, ${count} file revisions: no matching secret or private-path patterns. Public IDZ1 mock credentials and artificial test fixtures are not secrets.`);
