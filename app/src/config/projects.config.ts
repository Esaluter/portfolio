import { assetsConfig } from './assets.config';
import type { PanelId, SceneId } from './types';

export type ProjectId = 'snake'|'warehouse'|'uselessBox'|'cinema'|'hunters'|'moneyButton'|'analytics'|'laboratory'|'github'|'about'|'contacts';
export type ProjectConfig = {
  id: ProjectId;
  titleKey: string;
  descriptionKey: string;
  scene: SceneId;
  interactionId: string;
  kind: 'local'|'external'|'panel';
  href?: string;
  panel?: Exclude<PanelId,null>;
};

export const projectsConfig: Record<ProjectId,ProjectConfig> = {
  about:{id:'about',titleKey:'project.about.title',descriptionKey:'project.about.desc',scene:'green-valley',interactionId:'cottage',kind:'panel',panel:'about'},
  contacts:{id:'contacts',titleKey:'project.contacts.title',descriptionKey:'project.contacts.desc',scene:'green-valley',interactionId:'contacts',kind:'panel',panel:'contact'},
  snake:{id:'snake',titleKey:'project.snake.title',descriptionKey:'project.snake.desc',scene:'festival-hollow',interactionId:'snake',kind:'local',href:assetsConfig.legacyApps.snake},
  warehouse:{id:'warehouse',titleKey:'project.warehouse.title',descriptionKey:'project.warehouse.desc',scene:'industrial-harbor',interactionId:'warehouse',kind:'local',href:assetsConfig.legacyApps.warehouse},
  uselessBox:{id:'uselessBox',titleKey:'project.uselessBox.title',descriptionKey:'project.uselessBox.desc',scene:'festival-hollow',interactionId:'useless-box',kind:'local',href:assetsConfig.legacyApps.uselessBox},
  cinema:{id:'cinema',titleKey:'project.cinema.title',descriptionKey:'project.cinema.desc',scene:'festival-hollow',interactionId:'cinema',kind:'local',href:assetsConfig.legacyApps.cinema},
  hunters:{id:'hunters',titleKey:'project.hunters.title',descriptionKey:'project.hunters.desc',scene:'festival-hollow',interactionId:'hunters',kind:'local',href:assetsConfig.legacyApps.hunters},
  moneyButton:{id:'moneyButton',titleKey:'project.moneyButton.title',descriptionKey:'project.moneyButton.desc',scene:'festival-hollow',interactionId:'money-button',kind:'local',href:assetsConfig.legacyApps.moneyButton},
  analytics:{id:'analytics',titleKey:'project.analytics.title',descriptionKey:'project.analytics.desc',scene:'technology-quarter',interactionId:'analytics',kind:'external',href:'https://datalens.yandex/tjwdh9gz68q6d?_theme=dark'},
  laboratory:{id:'laboratory',titleKey:'project.laboratory.title',descriptionKey:'project.laboratory.desc',scene:'technology-quarter',interactionId:'laboratory',kind:'external',href:'https://datalens.yandex/0w26s5wwwfwqj?_theme=dark'},
  github:{id:'github',titleKey:'project.github.title',descriptionKey:'project.github.desc',scene:'technology-quarter',interactionId:'github',kind:'external',href:'https://github.com/Esaluter'},
};

export const projectList = Object.values(projectsConfig);
