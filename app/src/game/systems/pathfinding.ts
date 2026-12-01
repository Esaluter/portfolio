import type { CollisionRect, NavigationConfig, Point } from '../../config';

const key = (x: number, y: number) => `${x}:${y}`;
const blocked = (p: Point, obstacles: CollisionRect[], padding: number) => obstacles.some((o) => p.x > o.x - padding && p.x < o.x + o.width + padding && p.y > o.y - padding && p.y < o.y + o.height + padding);

export function pointInPolygon(point: Point, polygon: Point[]) {
  let inside = false;
  for (let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const a=polygon[i], b=polygon[j];
    if (((a.y>point.y)!==(b.y>point.y)) && point.x < (b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x) inside=!inside;
  }
  return inside;
}

export function isWalkable(point:Point, navigation:NavigationConfig, obstacles:CollisionRect[]) {
  return navigation.walkablePolygons.some(poly=>pointInPolygon(point,poly)) && !blocked(point,obstacles,navigation.padding);
}

export function isAgentWalkable(point:Point,navigation:NavigationConfig,obstacles:CollisionRect[]){
  const radius=navigation.agentRadius??0;if(!isWalkable(point,navigation,obstacles))return false;
  if(!radius)return true;
  return [[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[.707,-.707],[-.707,.707],[-.707,-.707]].every(([dx,dy])=>isWalkable({x:point.x+dx*radius,y:point.y+dy*radius},navigation,obstacles));
}

export function nearestWalkable(goal:Point,navigation:NavigationConfig,obstacles:CollisionRect[],maxRadius=420):Point|null {
  if(isAgentWalkable(goal,navigation,obstacles)) return goal;
  for(let radius=navigation.cellSize;radius<=maxRadius;radius+=navigation.cellSize){
    for(let a=0;a<Math.PI*2;a+=Math.PI/12){const p={x:goal.x+Math.cos(a)*radius,y:goal.y+Math.sin(a)*radius};if(isAgentWalkable(p,navigation,obstacles))return p;}
  }
  return null;
}

export function segmentIsWalkable(a:Point,b:Point,navigation:NavigationConfig,obstacles:CollisionRect[],step=12){const distance=Math.hypot(b.x-a.x,b.y-a.y);for(let d=0;d<=distance;d+=step){const t=distance?d/distance:0;if(!isWalkable({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},navigation,obstacles))return false;}return true;}

export function agentSegmentIsWalkable(a:Point,b:Point,navigation:NavigationConfig,obstacles:CollisionRect[],step=8){const distance=Math.hypot(b.x-a.x,b.y-a.y);for(let d=0;d<=distance;d+=step){const t=distance?d/distance:0;if(!isAgentWalkable({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},navigation,obstacles))return false;}return isAgentWalkable(b,navigation,obstacles);}

export function findPath(start: Point, goal: Point, obstacles: CollisionRect[], bounds: { x?: number; y?: number; width: number; height: number; navigation?: NavigationConfig }, cell = bounds.navigation?.cellSize ?? 50, padding = bounds.navigation?.padding ?? 20): Point[] {
  const navigation=bounds.navigation;
  const minX=bounds.x??0,minY=bounds.y??0,maxX=minX+bounds.width,maxY=minY+bounds.height;
  const destination=navigation?nearestWalkable(goal,navigation,obstacles):(!blocked(goal,obstacles,padding)?goal:null);
  if(!destination) return [];
  const toCell = (p: Point) => ({ x: Math.round((p.x-minX) / cell), y: Math.round((p.y-minY) / cell) });
  const fromCell = (p: Point) => ({ x: minX+p.x * cell, y: minY+p.y * cell });
  const s = toCell(start); const g = toCell(destination);
  const open: Array<{ x: number; y: number; score: number }> = [{ ...s, score: 0 }];
  const came = new Map<string, Point>(); const cost = new Map([[key(s.x, s.y), 0]]);
  const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  let end: Point | null = null;
  for (let steps = 0; open.length && steps < 6000; steps += 1) {
    open.sort((a,b) => a.score - b.score); const current = open.shift()!;
    if (current.x === g.x && current.y === g.y) { end = current; break; }
    for (const [dx,dy] of dirs) {
      const next = { x: current.x + dx, y: current.y + dy }; const world = fromCell(next);
      if (world.x < minX+padding || world.y < minY+padding || world.x > maxX-padding || world.y > maxY-padding || (navigation ? !isAgentWalkable(world,navigation,obstacles) : blocked(world,obstacles,padding))) continue;
      if(dx&&dy&&navigation){const sideA=fromCell({x:current.x+dx,y:current.y}),sideB=fromCell({x:current.x,y:current.y+dy});if(!isAgentWalkable(sideA,navigation,obstacles)||!isAgentWalkable(sideB,navigation,obstacles))continue;}
      const nextCost = (cost.get(key(current.x,current.y)) ?? 0) + (dx && dy ? 1.414 : 1);
      if (nextCost >= (cost.get(key(next.x,next.y)) ?? Infinity)) continue;
      cost.set(key(next.x,next.y), nextCost); came.set(key(next.x,next.y), current);
      open.push({ ...next, score: nextCost + Math.hypot(g.x-next.x, g.y-next.y) });
    }
  }
  if (!end) return [];
  const cells: Point[] = [end]; let cursor = end;
  while (key(cursor.x,cursor.y) !== key(s.x,s.y)) { const prev = came.get(key(cursor.x,cursor.y)); if (!prev) break; cells.push(prev); cursor = prev; }
  cells.reverse(); const points = cells.map(fromCell); points[0] = start; points[points.length - 1] = destination;
  if(navigation&&!points.slice(1).every((point,index)=>agentSegmentIsWalkable(points[index],point,navigation,obstacles)))return [];
  return points;
}
