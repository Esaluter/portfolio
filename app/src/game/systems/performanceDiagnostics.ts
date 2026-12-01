export type PerformanceDiagnosticFlags = {
  enabled: boolean;
  ground: boolean;
  paths: boolean;
  rivers: boolean;
  vegetation: boolean;
  vegetationAnimation: boolean;
};

const checkpoints = [
  { id: 'cottage', x: 1500, y: 1250 }, { id: 'forest', x: 2200, y: 2050 },
  { id: 'bridge', x: 3435, y: 1510 }, { id: 'lake', x: 3500, y: 3050 },
  { id: 'quarter', x: 4330, y: 1500 },
  { id: 'desert', x: -2200, y: 2050 },
] as const;

export function performanceCheckpoint(position: { x: number; y: number } | null, editor = false) {
  if (editor) return 'editor';
  if (!position) return 'loading';
  const nearest = checkpoints.reduce((best, point) => Math.hypot(point.x - position.x, point.y - position.y) < Math.hypot(best.x - position.x, best.y - position.y) ? point : best);
  return Math.hypot(nearest.x - position.x, nearest.y - position.y) <= 520 ? nearest.id : 'world';
}

export function readPerformanceDiagnosticFlags(search = window.location.search): PerformanceDiagnosticFlags {
  const params = new URLSearchParams(search);
  const enabled = import.meta.env.DEV && params.get('perf') === '1';
  return {
    enabled,
    ground: !enabled || params.get('noGround') !== '1',
    paths: !enabled || params.get('noPaths') !== '1',
    rivers: !enabled || params.get('noRiver') !== '1',
    vegetation: !enabled || params.get('noVegetation') !== '1',
    vegetationAnimation: !enabled || params.get('staticVegetation') !== '1',
  };
}
