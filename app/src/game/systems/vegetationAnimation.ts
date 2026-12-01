import {
  vegetationAnimationConfig,
  type VegetationInstanceConfig,
  type VegetationTypeConfig,
} from '../../config';

export type VegetationPlayback = {
  enabled: boolean;
  startFrame: number;
  timeScale: number;
};

function stableHash(value: string, seed: number) {
  let hash = seed >>> 0;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return hash >>> 0;
}

export function vegetationPlayback(
  instance: VegetationInstanceConfig,
  type: VegetationTypeConfig,
): VegetationPlayback {
  const enabled = vegetationAnimationConfig.enabled
    && type.animation.enabled
    && instance.animation?.enabled !== false;
  const hash = stableHash(instance.id, vegetationAnimationConfig.seed);
  const phase = instance.animation?.phase ?? hash % vegetationAnimationConfig.cycle.length;
  const normalizedPhase = ((phase % vegetationAnimationConfig.cycle.length) + vegetationAnimationConfig.cycle.length)
    % vegetationAnimationConfig.cycle.length;
  const unit = ((hash >>> 8) & 0xffff) / 0xffff;
  const variation = 1 + (unit * 2 - 1) * vegetationAnimationConfig.speedVariation;
  return {
    enabled,
    startFrame: normalizedPhase,
    timeScale: type.animation.speedMultiplier * (instance.animation?.speed ?? variation),
  };
}

export function vegetationAnimationKey(type: VegetationTypeConfig) {
  return `${type.animation.sheet}-sway`;
}
