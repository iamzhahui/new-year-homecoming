import * as T from "three";

// Two transoms, six individual panes on each side. The lead lines are
// opaque. Only the painted glass responds to the interior lanterns at dusk.
const palettes=[
  ["#8a271c","#de6429","#f4bd56","#ffde99","#37847c"],
  ["#883349","#c66b84","#f1b09b","#ffe5bd","#4d9794"],
  ["#154f53","#30857f","#80bca0","#ecd170","#b54e37"],
];

function pane(c,i,colors) {
  const [border,petal,reflection,light,accent]=colors;
  const dark="#412823",r=76;
  const polygon=(points,color,stroke=3)=>{
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fillStyle=color;c.fill();
    c.lineWidth=stroke;c.strokeStyle=dark;c.stroke();
  };
  polygon([[-93,-80],[93,-80],[93,80],[-93,80]],border,6);
  const paneGradient=c.createLinearGradient(-r,-r,r,r);
  paneGradient.addColorStop(0,reflection);paneGradient.addColorStop(.56,light);
  paneGradient.addColorStop(1,reflection);
  polygon([[-74,-38],[-44,-68],[44,-68],[74,-38],[74,38],[44,68],[-44,68],[-74,38]],paneGradient);
  for(const x of [-1,1])for(const y of [-1,1]){
    c.save();c.scale(x,y);
    polygon([[75,74],[53,74],[84,43],[84,66]],accent);
    polygon([[46,57],[60,24],[64,43]],border,2);
    c.restore();
  }
  c.save();
  const count=[5,6,8,5,7,6][i],stem=i%2?accent:petal;
  c.rotate(-Math.PI/2);
  for(let j=0;j<count;j++){
    c.beginPath();c.moveTo(9,0);
    c.bezierCurveTo(16,-14,35,-24,54,-6);
    c.lineTo(50,0);c.lineTo(54,6);c.bezierCurveTo(35,24,16,14,9,0);
    c.fillStyle=stem;c.fill();c.strokeStyle=dark;c.lineWidth=3;c.stroke();
    polygon([[8,0],[26,-4],[41,0],[26,4]],reflection,1.4);
    c.rotate(2*Math.PI/count);
  }
  c.restore();
  c.beginPath();c.arc(0,0,12,0,Math.PI*2);
  c.fillStyle=light;c.fill();c.strokeStyle=dark;c.stroke();
}

export function fittedWindows(home,style) {
  const canvas=document.createElement("canvas");
  canvas.width=1116;canvas.height=160;
  const c=canvas.getContext("2d"),colors=palettes[style-1];
  for(let i=0;i<6;i++){
    c.save();c.translate((i+.5)*186,80);pane(c,i,colors);c.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshStandardMaterial({
    map,roughness:.32,emissive:0xffe0aa,emissiveMap:map,emissiveIntensity:.29,
  });
  const transom=new T.PlaneGeometry(3.28,.45);
  for(const s of [-1,1]){
    const piece=new T.Mesh(transom,material);
    piece.rotation.y=Math.PI/2;
    piece.position.set(-48.215,3.331,2.93*s);
    home.add(piece);
  }
  return material;
}
