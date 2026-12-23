import { local,relative,yearDrum } from "./plan.mjs";

// A low note on the skin, a higher note near the rim. Both views use the same boundary.
export function strokeAt(radius) {
  return radius>.69?1:0;
}

export function strikeAt({origin,direction}) {
  const {angle,face,y,r}=yearDrum;
  const [x,z]=relative([origin.x,origin.z],yearDrum);
  const [dx,dz]=local([0,0],-angle,direction.x,direction.z);
  if(Math.abs(z)<face || z*dz>=0)return null;
  const t=(Math.sign(z)*face-z)/dz;
  const radius=Math.hypot(x+t*dx,origin.y+t*direction.y-y)/r;
  return radius<=1?strokeAt(radius):null;
}
