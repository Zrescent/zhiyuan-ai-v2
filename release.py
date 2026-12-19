from pathlib import Path
import zipfile,io,subprocess,shutil,sys
label=sys.argv[1]
assert label in ('integrated','forum')
out=Path('dist/release');out.mkdir(exist_ok=True,parents=True)
base='origin/main'
name=next(k for k in subprocess.check_output(['git','-c','core.quotepath=false','ls-tree','--name-only',base]).decode().splitlines() if 'v0.4-signed.apk' in k)
z=zipfile.ZipFile(io.BytesIO(subprocess.check_output(['git','show',base+':'+name])))
web=Path('mobile/www')
shutil.copytree(web,Path('mobile/android/app/src/main/assets/public'),dirs_exist_ok=True)
def keep(p):
 return not (set(p.parts)&{'node_modules','build','private','.gradle','.idea','.git','__pycache__'} or p.name.startswith('.env') or p.name in ('local.properties','signing.properties') or p.suffix in ['.apk','.zip','.keystore','.jks','.pem','.p12'] or ('zy/assets/' in p.as_posix() and p.name not in (web/'zy/index.html').read_text(encoding='utf8')))
with zipfile.ZipFile('private/raw.apk','w',zipfile.ZIP_DEFLATED) as a:
 for k in z.infolist():
  if k.filename.startswith('assets/public/') and k.filename.split('/')[-1] not in ['cordova.js','cordova_plugins.js']:continue
  if k.filename.startswith('META-INF/') and k.filename.upper().endswith(('.SF','.MF','.RSA','.DSA','.EC')):continue
  a.writestr(k,z.read(k))
 for p in web.rglob('*'):
  if p.is_file() and keep(p):a.write(p,'assets/public/'+p.relative_to(web).as_posix())
with zipfile.ZipFile(out/(label+'-source.zip'),'w',zipfile.ZIP_DEFLATED) as a:
 for folder in ['mobile','src','forum']:
  for p in Path(folder).rglob('*'):
   if p.is_file() and keep(p):a.write(p)
 for mask in ['*.mjs','*.ts','package*.json','tsconfig.json','index.html','README.md','RELEASE.md','release.py']:
  for p in Path('.').glob(mask):a.write(p)
with zipfile.ZipFile(out/(label+'-source.zip')) as a:assert a.testzip() is None
print(label,'source verified')
