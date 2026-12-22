"""Read-only source/protected-art audit. The game performs its own fixed-cell registration."""
from pathlib import Path
from PIL import Image
import hashlib,json
import numpy as np
root=Path(__file__).resolve().parents[1]
baseline=json.loads((root/'docs/characters/johnny/evidence/rework-v10/protected-baseline.json').read_text(encoding='utf8'))
for record in baseline['checks']:
 data=(root/record['file']).read_bytes()
 if record['normalization']=='lf': data=data.replace(b'\r\n',b'\n')
 assert hashlib.sha256(data).hexdigest()==record['sha256'],record['file']
rows=[]
for name in ['nails','holes']:
 path=root/'public/sprites/johnny'/f'{name}-canon-v10.png'
 im=Image.open(path).convert('RGBA');a=np.array(im);alpha=a[:,:,3]
 assert im.size==(2172,724),(name,im.size)
 opaque=alpha>=200
 assert not np.any(opaque&(a[:,:,0]>210)&(a[:,:,1]<65)&(a[:,:,2]<75)),(name,'opaque red matte')
 cells=[]
 for row in range(2):
  for col in range(6):
   cel=alpha[row*362:(row+1)*362,col*362:(col+1)*362];ys,xs=np.where(cel>=200)
   if len(xs):
    assert min(xs)>2 and min(ys)>2 and max(xs)<359 and max(ys)<359,(name,row,col,'clipped')
   cells.append({'row':row,'frame':col,'opaque':len(xs),'bounds':[int(min(xs)),int(min(ys)),int(max(xs)),int(max(ys))] if len(xs) else None})
 rows.append({'file':str(path.relative_to(root)).replace('\\','/'),'size':list(im.size),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'sourceAlphaValues':len(np.unique(alpha)),'cells':cells})
out=root/'docs/characters/johnny/evidence/rework-v10/fx-source-audit.json'
out.write_text(json.dumps({'method':'Read-only audit. Native sources are retained unchanged; the game registers exact 6x2 cells, hard alpha at 200 and nearest sampling into 256px cells. Runtime alpha and visual evidence are audited separately in the actual browser. Numeric checks cannot certify artistic fidelity.','protectedFilesUnchanged':len(baseline['checks']),'sources':rows},indent=2)+'\n',encoding='utf8')
print(f"{len(rows)} new sources checked; {len(baseline['checks'])} protected files unchanged.")
