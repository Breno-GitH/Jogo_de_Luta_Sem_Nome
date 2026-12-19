"""Read-only audit of the new packed gameplay atlases; never modifies artwork."""
from pathlib import Path
import hashlib,json
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]
rows=[]
for name,expected_rows in [('arsenal-shooting-v9',2),('arsenal-fx-v9',4),('gyro-arsenal-v9',3)]:
 path=root/'public/sprites/johnny'/f'{name}.png'
 im=Image.open(path).convert('RGBA');px=np.asarray(im);alpha=px[:,:,3]
 assert im.size==(1536,expected_rows*256),name
 assert set(np.unique(alpha))=={0,255},name
 visible_red=(alpha>0)&(px[:,:,0]>210)&(px[:,:,1]<65)&(px[:,:,2]<75)
 assert not np.any(visible_red),(name,'visible saturated matte')
 cells=[]
 for row in range(expected_rows):
  for col in range(6):
   cel=alpha[row*256:(row+1)*256,col*256:(col+1)*256];ys,xs=np.where(cel>0)
   assert len(xs)>100,(name,row,col,'missing cel')
   assert min(xs)>0 and min(ys)>0 and max(xs)<255 and max(ys)<255,(name,row,col,'clipped cel')
   cells.append({'row':row,'frame':col,'opaque':int(len(xs)),'bounds':[int(min(xs)),int(min(ys)),int(max(xs)),int(max(ys))]})
 rows.append({'file':str(path.relative_to(root)).replace('\\','/'),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'size':list(im.size),'binaryAlpha':True,'visibleSaturatedMatte':0,'cells':cells})
out=root/'docs/characters/johnny/evidence/rework-v9/packed-art-audit.json'
out.write_text(json.dumps({'method':'Read-only native RGBA/alpha/margin audit. Numeric checks do not certify anatomy or human visual fidelity; actual renderer captures are reviewed separately.','atlases':rows},indent=2)+'\n',encoding='utf8')
print(f'{len(rows)} atlases / {sum(len(r["cells"]) for r in rows)} complete cels: binary alpha, no clipping or saturated matte.')
