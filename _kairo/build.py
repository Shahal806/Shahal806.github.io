import sys,hashlib,json,zipfile,pathlib,subprocess
P=pathlib.Path
platform=sys.argv[1]
assert platform in ('linux','win32')
v=json.load(open('package.json'))['devDependencies']['electron']
name=f'electron-v{v}-{platform}-x64.zip'
binary='electron'+('.exe' if platform=='win32' else '')
subprocess.run(['curl','-fsSL','--retry','3','-o',name,'https://github.com/electron/electron/releases/download/v'+v+'/'+name],check=True)
expected=json.load(open('node_modules/electron/checksums.json'))[name]
if hashlib.sha256(P(name).read_bytes()).hexdigest()!=expected: raise ValueError('Runtime digest mismatch')
with zipfile.ZipFile(f'Kairo-{platform}-x64.zip','w',8) as out,zipfile.ZipFile(name) as z:
 for i in z.infolist():
  if i.filename=='resources/default_app.asar': continue
  data=z.read(i)
  if i.filename==binary:i.filename=binary.replace('electron','Kairo')
  out.writestr(i,data)
 for f in [P('package.json'),P('main.cjs'),P('verify.cjs'),*P('app').rglob('*')]:
  if f.is_file():out.write(f,'resources/app/'+f.as_posix())
 out.write('README.md')
