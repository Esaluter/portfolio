export type Flippable = { flipX: boolean; setFlipX(value: boolean): unknown };

export function animalFlipXForDirection(directionX: number, previousFlipX: boolean) {
  if (directionX < 0) return true;
  if (directionX > 0) return false;
  return previousFlipX;
}

export function setAnimalDirection(object: Flippable, directionX: number) {
  object.setFlipX(animalFlipXForDirection(directionX, object.flipX));
}
