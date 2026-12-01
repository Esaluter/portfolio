import { playerConfig } from '../../config';

export function playerMovementSpeed(running: boolean) {
  return playerConfig.speed * (running ? playerConfig.runMultiplier : 1);
}

export function playerAnimationSpeed(running: boolean) {
  return running ? playerConfig.runMultiplier : 1;
}
