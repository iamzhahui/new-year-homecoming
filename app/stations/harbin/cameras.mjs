import { clamp, lerp } from "./paths.mjs";
import { seats, sledPoint } from "./play.mjs";

const half = Math.PI/2;
const between=(a,b,t)=>a.map((n,i)=>lerp(n,b[i],t));
const smooth=t=>t*t*(3-2*t);
export const shelf = [-69.48,-68,-66.52];

export function roundCamera(s,plan,aspect,still) {
  const slim = aspect < .85;
  const extra = clamp(1/aspect-1,0,1.5);
  const f = (eye,look,fov=55,angle) => ({eye,look,fov,angle});
  switch (s.id) {
    case "gate":{
      const walk=s.stage==="walking" ? smooth(Math.min(1,s.t/2.82)) : Number(s.done);
      const p=still ? Number(walk>.65) : walk;
      return f([54-19*p,0,1.74],[3,4.5,8.75],slim?78:62);
    }
    case "moon":return f([46,0,8],[4,7,25],slim?75:59);
    case "finale":{
      const p=still || s.done ? 1 : s.stage==="choose"?0:smooth(clamp(s.t/11.5,0,1));
      const eye=between([52,0,3],[55,13,22],p);
      return f(eye,between([4,3,11.6],[0,slim?9.9:5,13.6],p),slim?77:53);
    }
    case "tree":{
      const [x,y] = seats[s.seat], [sx,sy] = plan.seats[s.seat];
      const focus=[sx,sy,1.36];
      if (s.stage==="align") {
        return f([x+(x-sx)*.42,y+(y-sy)*.42,2.65],focus,slim?66:52);
      }
      const growth=still?1:smooth(clamp((s.t-s.lift)/.96,0,1));
      return f(between([x,y,2.5],[34,1,7.4],growth),between(focus,[4,0,13.1],growth),slim?82:71);
    }
    case "fish":{
      if (s.ram) return f([13.5-3*extra,20-4.6*extra,2.5],[17,24.8,1.98],49);
      const d=slim?13.2:7.62;
      return f([28+Math.sin(s.angle)*d,15-Math.cos(s.angle)*d,2.68],[28,15,2],slim?64:49);
    }
    case "bells":{
      const p=still?0:s.progress;
      return f([-20.8-p*20.9,15,1.82],[-46-p*3,15,3.3],slim?81:64);
    }
    case "wheel":{
      const [x,y,z,r,a]=plan.wheel;
      const angle=-half+Math.PI*smooth(still ? 1 : s.height);
      const eye=[x+r*Math.cos(angle)*Math.cos(a)+1.52*Math.sin(a),
        y+r*Math.cos(angle)*Math.sin(a)-1.52*Math.cos(a),z+r*Math.sin(angle)+.16];
      const look=[[4,0,10],[-32,15,1],[-39,39,4.9]][s.focus];
      const target=[look[0]+s.angle*30,look[1]+s.angle*38,look[2]];
      return f(eye,target,(slim?1.21:1)*[49,52,55][s.focus],angle);
    }
    case "slide":{
      const a=sledPoint(s,0),b=sledPoint(s,1);
      const middle=between(a,b,.5);
      const gap=Math.abs(a[0]-b[0]);
      if (s.stage==="choose") return f([-18.85,middle[1],18.6],[-40,39,3.4],slim?79:57);
      if (still) return f([-9.1,39,28.9],[-48,39,1.8],slim?78:57);
      if (s.done) return f([-87,39,2.68],[-80,39,.9],slim?71:46);
      return f([middle[0]+4.6+gap*.66+extra*2.4,middle[1],middle[2]+3.45+gap*.39+extra*1.4],
        [middle[0]-3,middle[1],middle[2]+.24],slim?74:61);
    }
    case "house":
      return f([-68,23.08,2.34],[-68,26.5,1.28],slim?70:52);
    case "gift":
      if(s.stage==="shelf")return f(slim?[-68,23.4,3.08]:[-68,21.6,2.74],[-68,26.13,1.74],slim?Math.min(136,2*Math.atan(.90/aspect)*180/Math.PI):43);
      return f([shelf[s.shelf]-.25,22.12,1.91],[shelf[s.shelf],25.91,1.55],slim?59:40);
    case "waltz":
      return f([-74,-15.5,27+15*extra],[-74,-12,0],slim?68:57);
    case "top":
      return f([-54,-27.4-3.6*extra,6.2+3*extra],[-54,-21,0],slim?75:53);
    case "frost":{
      const d=slim?Math.min(19,7.9/aspect):8.1;
      return f([-42.6,-38.4+d,.41],[-42.6,-38.4,2.53],slim?68:57);
    }
    case "river":
      return f([-26,-19-3.1*extra,5.15],[-26,-28,.75],slim?70:46);
    case "stage":
      return f([-82,18.65-3*extra,3.35],[-82,24.55,slim?1.86:2.27],slim?76:52);
    default:return null;
  }
}
