from PIL import Image
import numpy as np
import sys,json
for path in sys.argv[1:]:
    im=Image.open(path).convert('RGBA');a=np.array(im)[:,:,3]
    print(json.dumps({'path':path,'size':im.size,'transparent':int((a==0).sum()),'opaque':int((a==255).sum()),'partial':int(((a>0)&(a<255)).sum()),'corners':[int(a[0,0]),int(a[-1,-1]),int(a[im.height//2,0])]}))
