import { getSceneConfig, projectsConfig, type Lang, type Point, type ProjectId, type SceneId } from '../../config';
import { loadSave, patchSave } from './saveState';
import { saveTransition } from './transitionState';

export type LaunchContext={scene:SceneId;position?:Point;camera?:{scrollX:number;scrollY:number;zoom:number};language:Lang;entrance?:string};

export function contextFromSave(language:Lang):LaunchContext{
  const save=loadSave();
  if(!save)return{scene:'green-valley',entrance:'home',language};
  return{scene:save.scene,position:save.position,camera:save.camera,language,entrance:Object.keys(getSceneConfig(save.scene).entrances)[0]};
}

export function launchProject(id:ProjectId,context:LaunchContext){
  const project=projectsConfig[id];
  if(!project?.href)return;
  if(project.kind==='external'){
    const href = id === 'laboratory' ? `${project.href}?lang=${context.language}` : project.href;
    window.open(href,'_blank','noopener,noreferrer');
    return;
  }
  saveTransition({scene:context.scene,entrance:context.entrance??Object.keys(getSceneConfig(context.scene).entrances)[0],sourceScene:context.scene,externalApp:id,objectId:project.interactionId,position:context.position,camera:context.camera,language:context.language});
  patchSave({scene:context.scene,position:context.position??getSceneConfig(context.scene).spawn,language:context.language,introSeen:true});
  const url=new URL(project.href,window.location.href);url.searchParams.set('lang',context.language);window.location.assign(url);
}
