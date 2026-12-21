import { registerArenaSheet } from "./arena-registration";

const cache = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
const layouts: Record<
  string,
  {
    rows: number;
    effect?: boolean;
    packed?: boolean;
    groundRows?: number[];
    usedRows?: number;
    columns?: number;
    reference: number;
    target: number;
    width?: number;
    height?: number;
    rowTargets?: number[];
  }
> = {
  "johnny/spatial-body-v10.png": {rows:4,columns:6,reference:0,target:74},
  "johnny/gyro-spin-v10.png": {rows:3,columns:6,reference:0,target:135},
  "johnny/mounted-aim-v10.png": {rows:4,columns:6,reference:0,target:195,width:384,height:320},
  "johnny/mounted-act3-v10.png": {rows:3,columns:6,reference:0,target:195,width:384,height:320},
  // Separate original cels for physical nails and surface/body openings.
  "johnny/nails-canon-v10.png": {rows:2,columns:6,reference:0,target:10,rowTargets:[10,14],effect:true},
  "johnny/holes-canon-v10.png": {rows:2,columns:6,reference:0,target:12,rowTargets:[12,68],effect:true},
  "johnny/valentine-story-v8.png": {rows:2,reference:0,target:135},
  // Count the long head projections separately from human body height.
  "johnny/d4c-story-v8.png": {rows:2,reference:0,target:180},
  "johnny/ball-breaker-story-v8.png": {rows:2,reference:310,target:118},
  // The seated acting pose is taller than the crawl. One shared anatomical scale
  // keeps its head/torso aligned with movement-v1, rather than forcing equal heights.
  "johnny/final-lesson-acting-v8.png": {rows:3,usedRows:2,reference:0,target:84,rowTargets:[84,135]},
  "johnny/slow-dancer-lesson-v8.png": {rows:1,reference:0,target:152,width:384},
  "johnny/act4-rupture-v7.png": { rows: 2, columns: 3, reference: 0, target: 195, width: 512, height: 384 },
  "johnny/self-shot-v7.png": { rows: 2, columns: 3, reference: 0, target: 74 },
  "johnny/arsenal-shooting-v9.png": {rows:2,columns:6,reference:0,target:74,packed:true},
  "johnny/arsenal-fx-v9.png": {rows:4,columns:6,reference:0,target:174,rowTargets:[174,60,95,145],effect:true,groundRows:[0,3],packed:true},
  "johnny/gyro-arsenal-v9.png": {rows:3,columns:6,reference:0,target:135,packed:true},
  "johnny/entrance-v5.png": { rows: 2, reference: 0, target: 74 },
  "johnny/mounted-strikes-v5.png": {
    rows: 4,
    reference: 0,
    target: 195,
    width: 384,
    height: 320,
  },
  "johnny/mounted-rider-v5.png": {
    rows: 4,
    reference: 0,
    target: 195,
    width: 384,
    height: 320,
  },
  "johnny/mounted-motion-v5.png": {
    rows: 4,
    reference: 0,
    target: 195,
    width: 384,
    height: 320,
  },
  "johnny/valkyrie-actions-v5.png": {
    rows: 4,
    reference: 0,
    target: 202,
    width: 384,
    height: 320,
  },
  "johnny/johnny-physical-v5.png": { rows: 4, reference: 0, target: 74 },
  "johnny/tusk-physical-v5.png": {
    rows: 4,
    reference: 0,
    target: 55,
    rowTargets: [55, 76, 112, 112],
  },
  "johnny/gyro-cooperation-v5.png": { rows: 4, reference: 0, target: 135 },
  "johnny/spin-fx-v5.png": {
    rows: 4,
    reference: 0,
    target: 40,
    rowTargets: [40, 82, 22, 58],
  },
  "johnny/act4-rush-a-v3.png": {
    rows: 4,
    reference: 0,
    target: 185,
    width: 512,
    height: 384,
  },
  "johnny/act4-rush-b-v3.png": {
    rows: 4,
    reference: 0,
    target: 185,
    width: 512,
    height: 384,
  },
  "johnny/act4-pursuit-v3.png": {
    rows: 4,
    reference: 0,
    target: 185,
    width: 512,
    height: 384,
  },
  "johnny/act4-heavy-v3.png": {
    rows: 4,
    reference: 0,
    target: 185,
    width: 512,
    height: 384,
  },
  "johnny/act3-uppercut-v3.png": { rows: 3, reference: 0, target: 112 },
  "johnny/johnny-techniques-v3.png": { rows: 4, reference: 0, target: 74 },
  "johnny/gyro-tactics-v3.png": { rows: 4, reference: 0, target: 135 },
  "johnny/act4-impact-v2.png": {
    rows: 2,
    reference: 0,
    target: 185,
    width: 512,
    height: 384,
  },
  "johnny/johnny-relay-v1.png": { rows: 4, reference: 0, target: 74 },
  "johnny/gyro-relay-v1.png": { rows: 4, reference: 0, target: 135 },
  "johnny/act4-super-v1.png": {
    rows: 4,
    reference: 0,
    target: 185,
    width: 512,
    height: 384,
  },
  "johnny/movement-v1.png": { rows: 5, reference: 174, target: 74 },
  "johnny/combat-v1.png": { rows: 5, reference: 174, target: 74 },
  "johnny/reactions-v1.png": { rows: 5, reference: 174, target: 74 },
  "johnny/air-v1.png": { rows: 4, reference: 174, target: 74 },
  "johnny/gyro-v1.png": { rows: 5, reference: 216, target: 135 },
  "johnny/tea-v1.png": { rows: 2, reference: 235, target: 74 },
  "johnny/gyro-v2.png": { rows: 5, reference: 216, target: 135 },
  "johnny/tea-v2.png": { rows: 2, reference: 235, target: 74 },
  "johnny/specials-v2.png": { rows: 4, reference: 185, target: 74 },
  "johnny/portals-v2.png": { rows: 2, reference: 286, target: 74 },
  "johnny/crossfire-v2.png": { rows: 1, reference: 310, target: 74 },
  "johnny/tusk-act1-v2.png": { rows: 3, reference: 265, target: 55 },
  "johnny/tusk-act2-v2.png": { rows: 3, reference: 272, target: 76 },
  "johnny/tusk-act3-v2.png": { rows: 3, reference: 275, target: 112 },
  "johnny/tusk-act4-v2.png": { rows: 4, reference: 240, target: 140 },
  "johnny/slow-dancer-v1.png": {
    rows: 4,
    reference: 0,
    target: 152,
    width: 384,
  },
  "johnny/mounted-v1.png": { rows: 5, reference: 0, target: 195 },
  "johnny/mount-transitions-v2.png": { rows: 3, reference: 0, target: 74 },
  "johnny/mounted-reactions-v1.png": { rows: 3, reference: 0, target: 195 },
  "johnny/valkyrie-v1.png": { rows: 2, reference: 0, target: 202 },
};
/** Exact effect cells must not borrow a neighbouring pose when the entry cel is a pinhole.
 * Unlike full-body extraction, the open spaces inside an ACT3 spiral are part of its anatomy. */
function registerCanonEffect(image:HTMLImageElement,targets:number[]){
 const source=document.createElement('canvas');source.width=image.naturalWidth;source.height=image.naturalHeight;
 const sc=source.getContext('2d',{willReadFrequently:true})!;sc.drawImage(image,0,0);
 const pixels=sc.getImageData(0,0,source.width,source.height);
 for(let i=0;i<pixels.data.length;i+=4){const a=pixels.data[i+3]>=200?255:0;pixels.data[i+3]=a;if(!a)pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=0;}
 sc.putImageData(pixels,0,0);
 const atlas=document.createElement('canvas');atlas.width=1536;atlas.height=512;const c=atlas.getContext('2d')!;c.imageSmoothingEnabled=false;
 for(let row=0;row<2;row++){
  const cells=Array.from({length:6},(_,col)=>{
   const x0=Math.round(col*source.width/6),x1=Math.round((col+1)*source.width/6),y0=Math.round(row*source.height/2),y1=Math.round((row+1)*source.height/2);
   let l=x1,r=x0,t=y1,b=y0;
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(pixels.data[(y*source.width+x)*4+3]){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
   return r>=l?{x:l,y:t,w:r-l+1,h:b-t+1}:null;
  });
  const scale=targets[row]/Math.max(1,...cells.map(p=>p?.h??0));
  cells.forEach((p,col)=>{if(!p)return;const w=Math.max(1,Math.round(p.w*scale)),h=Math.max(1,Math.round(p.h*scale));c.drawImage(source,p.x,p.y,p.w,p.h,col*256+128-Math.floor(w/2),row*256+128-Math.floor(h/2),w,h);});
 }
 return atlas;
}
/** Load-time alpha registration; cels share a pivot, without rotating or stretching body parts. */
export function prepareJohnnySheet(name: string, image: HTMLImageElement) {
  const layout = layouts[name];
  if (!layout) return;
  const found = cache.get(image);
  if (found) return found;
  if(name.endsWith('-canon-v10.png')){
    const atlas=registerCanonEffect(image,layout.rowTargets!);cache.set(image,atlas);return atlas;
  }
  if(layout.packed){
    const atlas=document.createElement('canvas');atlas.width=image.naturalWidth;atlas.height=image.naturalHeight;
    const c=atlas.getContext('2d')!;c.imageSmoothingEnabled=false;c.drawImage(image,0,0);cache.set(image,atlas);return atlas;
  }
  // The prepared atlas is the cache; do not also retain all temporary full-resolution cels.
  const rows = registerArenaSheet(
      image,
      layout.columns ?? 6,
      layout.rows,
      false,
    ),
    atlas = document.createElement("canvas");
  const width = layout.width ?? 256,
    height = layout.height ?? 256,
    pivotY = height - 32;
  atlas.width = (layout.columns ?? 6) * width;
  atlas.height = height * (layout.usedRows ?? layout.rows);
  const c = atlas.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  rows.forEach((row, y) =>
    row.forEach((cel, x) => {
      if(y >= (layout.usedRows ?? layout.rows)) return;
      if(name.endsWith("-v8.png")||name.endsWith('-v9.png')||name.endsWith('-v10.png')){
        // New source cels may contain invisible RGB matte residue. The registered,
        // game-used atlas has hard alpha, with no translucent colored contour.
        const gc=cel.image.getContext("2d")!,rgba=gc.getImageData(0,0,cel.width,cel.height);
        for(let i=3;i<rgba.data.length;i+=4)rgba.data[i]=rgba.data[i]>=128?255:0;
        gc.putImageData(rgba,0,0);
      }
      const effect = name === "johnny/spin-fx-v5.png" || !!layout.effect;
      const scale =
        name.includes("tea") && y === 1
          ? 135 / 442
          : layout.rowTargets
            ? layout.rowTargets[y] /
              (effect
                ? Math.max(...rows[y].map((c) => c.height))
                : rows[y === 3 && name.includes("tusk-physical") ? 2 : y][0]
                    .height)
            : layout.target / (layout.reference || rows[0][0].height);
      c.save();
      c.beginPath();
      c.rect(x * width, y * height, width, height);
      c.clip();
      if(name==='johnny/spatial-body-v10.png'&&y>=2){
        // Authored fragments have their own roots: sleeve at left; torso at waist.
        const w=Math.round(cel.width*scale),h=Math.round(cel.height*scale);
        c.drawImage(cel.image,x*width+128-(y===3?35:0),y*height+(y===2?128-Math.floor(h/2):pivotY-h),w,h);
        c.restore();return;
      }
      c.drawImage(
        cel.image,
        x * width + width / 2 - Math.round((layout.effect?cel.width/2:cel.pivot) * scale),
        y * height +
          (effect && !layout.groundRows?.includes(y)
            ? height / 2 - Math.round((cel.height * scale) / 2)
            : pivotY - Math.round(cel.height * scale)),
        Math.round(cel.width * scale),
        Math.round(cel.height * scale),
      );
      c.restore();
    }),
  );
  cache.set(image, atlas);
  return atlas;
}
