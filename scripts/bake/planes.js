// Room-local receiver frames. Row zero in the image is the origin side of V.
const x=2.98,z=3.10,h=2.78
const horizontal=y=>({origin:[-x,y,-z],u:[2*x,0,0],v:[0,0,2*z],n:[0,1,0]})
const side=sign=>({origin:[sign*x,0,-z],u:[0,0,2*z],v:[0,h,0],n:[-sign,0,0]})
function top(x,y,z,w,d,yaw=0){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const u=[w*c,0,-w*s],v=[d*s,0,d*c]
  return {origin:[x-(u[0]+v[0])/2,y,z-(u[2]+v[2])/2],u,v,n:[0,1,0]}
}
export const planes={
  coffee:top(-.965,.3535,-1.395,.75,1.434,-.054),
  desk:top(.361,.75,2.639,3.1,.78),
  floor:horizontal(0),rug:horizontal(.013),
  ceiling:{...horizontal(h),n:[0,-1,0]},
  left:side(-1),right:side(1),
  back:{origin:[-x,0,z],u:[2*x,0,0],v:[0,h,0],n:[0,0,-1]}
}
