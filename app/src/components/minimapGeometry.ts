export const worldToMap=(x:number,y:number,width:number,height:number)=>({left:`${Math.max(0,Math.min(100,x/width*100))}%`,top:`${Math.max(0,Math.min(100,y/height*100))}%`});
