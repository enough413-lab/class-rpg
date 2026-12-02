// Scene objects remain independent of the background artwork.
// Coordinates are current world units so existing saves and interactions retain their anchors.
const OBJECTS = {
 room: [
  {id:'roomDrawer',x:1320,y:520,label:'내 방 책상 서랍',kind:'drawer'},
  {id:'plant',x:1400,y:630,label:'내 방의 작은 화분',action:'꾸미기',kind:'plant'}
 ],
 classroom: [
  {id:'classroomShelf',x:1305,y:510,label:'교실 책장',action:'책 고르기',kind:'classroomShelf'},
  {id:'pressedLeaf',x:186,y:655,label:'책상 위 눌러 말린 잎',action:'살펴보기',kind:'pressedLeaf'}
 ],
 campus: [
  {id:'yardPump',x:480,y:485,label:'마당의 물펌프',action:'펌프 누르기',kind:'pump'}
 ]
};
export function sceneObject(scene,id) {
 const object=OBJECTS[scene]?.find(item=>item.id===id);
 if(!object)throw new Error('Unknown scene object: '+scene+'/'+id);
 return {...object};
}
