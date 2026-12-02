// Shared world geometry. Grid conversion does not alter existing saved world coordinates.
export const WORLD = Object.freeze({width:1600,height:1067});
export function worldToCell(point, tileSize) {
 if (!Number.isFinite(tileSize) || tileSize <= 0) throw new RangeError('Invalid tile size');
 return {x:Math.floor(point.x/tileSize),y:Math.floor(point.y/tileSize)};
}
export function cellToWorld(cell, tileSize) {
 if (!Number.isFinite(tileSize) || tileSize <= 0) throw new RangeError('Invalid tile size');
 return {x:(cell.x+.5)*tileSize,y:(cell.y+.5)*tileSize};
}
export function worldAnchor(point, tileSize) {
 const cell = worldToCell(point, tileSize);
 const center = cellToWorld(cell, tileSize);
 return {cell, offset:{x:point.x-center.x,y:point.y-center.y}};
}
export function placeAnchor(cell, offset, tileSize) {
 const center = cellToWorld(cell, tileSize);
 return {x:center.x+offset.x,y:center.y+offset.y};
}
export function sceneBlocked(scene,x,y,blocksGate=()=>false,roomBlocks=(px,py)=>(px<430&&py<550)||(px>1150&&py<510)) {
 if(x<80||x>1520||y<410||y>1000)return true;
 if(scene==='campus'){
  if(blocksGate(x,y))return true;
  if(x<440&&y<535)return true;
  if(x>405&&x<1220&&y<405)return true;
  if(((x-1360)/208)**2+((y-650)/172)**2<1.07)return true;
  return false;
 }
 if(y<470)return true;
 return scene==='room'&&roomBlocks(x,y);
}
