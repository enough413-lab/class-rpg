import {createRoomLayout} from './school-life-room-layout.js';
import {worldAnchor,placeAnchor} from './school-life-space.js';
import {sceneObject} from './school-life-objects.js';
import {COOK_TARGET} from './school-life-cooking.js';

const tile = 32;
// Bounds describe feet on the floor. Art and interaction anchors use the original world coordinates.
const pieces = [
  {id:'roomDrawer',target:sceneObject('room','roomDrawer'),art:{x:1370,y:393},depth:520,hit:{left:-34,right:34,top:-12,bottom:25},
   bounds:{left:1150,right:1601,top:409,bottom:510}},
  {id:'bed',art:{x:320,y:550},depth:550,bounds:{left:-1,right:430,top:409,bottom:550}},
  {id:'cookingTable',target:COOK_TARGET,art:{x:980,y:510},depth:565,hit:{left:-65,right:65,top:-49,bottom:54},
   bounds:{left:928,right:1032,top:525,bottom:563}},
  {id:'plant',target:sceneObject('room','plant'),art:{x:1450,y:549},depth:549,hit:{left:-20,right:20,top:-45,bottom:9}}
];

export function createRoomFurniture() {
  const furniture={},placements=[];
  for(const piece of pieces){
    const artCell=worldAnchor(piece.art,tile).cell;
    const box=piece.bounds;
    // A tile belongs to the footprint when its center lies inside the floor bounds.
    const left=box ? Math.max(0,Math.floor(box.left/tile-.5)+1) : artCell.x;
    const top=box ? Math.max(0,Math.floor(box.top/tile-.5)+1) : artCell.y;
    const right=box ? Math.min(50,Math.ceil(box.right/tile-.5)) : left+1;
    const bottom=box ? Math.min(34,Math.ceil(box.bottom/tile-.5)) : top+1;
    const spec={
      width:right-left,height:bottom-top,solid:Boolean(box),
      action:{x:artCell.x-left,y:artCell.y-top}
    };
    if(piece.target){
      const accessCell=worldAnchor({x:piece.target.x,y:piece.target.y+48},tile).cell;
      spec.access={x:accessCell.x-left,y:accessCell.y-top};
    }
    furniture[piece.id]=spec;
    placements.push({id:piece.id,kind:piece.id,x:left,y:top});
  }
  const layout=createRoomLayout({width:50,height:34,doorway:{x:25,y:30},furniture,placements,
    floorContains:cell=>cell.x>=2 && cell.x<=47 && cell.y>=15 && cell.y<=30});
  const objects=new Map();
  for(const piece of pieces){
    const anchor=worldAnchor(piece.art,tile);
    const art=placeAnchor(layout.interaction(piece.id),anchor.offset,tile);
    const dx=art.x-piece.art.x,dy=art.y-piece.art.y;
    const item={art,depth:piece.depth+dy};
    if(piece.target){
      const x=piece.target.x+dx,y=piece.target.y+dy;
      item.target={...piece.target,x,y,access:{x,y:y+48}};
    }
    if(piece.bounds){
      const {left,right,top,bottom}=piece.bounds;
      item.bounds={left:left+dx,right:right+dx,top:top+dy,bottom:bottom+dy};
    }
    objects.set(piece.id,item);
  }
  return {
    get:id=>objects.get(id),
    targetAt(x,y){
      for(const piece of pieces){
        if(!piece.hit)continue;
        const {art,target}=objects.get(piece.id);
        const dx=x-art.x,dy=y-art.y;
        if(dx>=piece.hit.left && dx<=piece.hit.right &&
           dy>=piece.hit.top && dy<=piece.hit.bottom)return target;
      }
      return null;
    },
    blocks(x,y){
      for(const item of objects.values()){
        const b=item.bounds;
        if(b && x>b.left && x<b.right && y>b.top && y<b.bottom)return true;
      }
      return false;
    }
  };
}
