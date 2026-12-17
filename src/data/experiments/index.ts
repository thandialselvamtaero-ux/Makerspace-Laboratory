import { ExperimentId, ExperimentSpec } from '../../types/lab';
import { EXPERIMENTS_PART_1 } from './part1';
import { EXPERIMENTS_PART_2 } from './part2';

export const EXPERIMENTS: ExperimentSpec[] = [
  ...EXPERIMENTS_PART_1,
  ...EXPERIMENTS_PART_2,
];

export const EXPERIMENT_MAP: Record<ExperimentId, ExperimentSpec> =
  EXPERIMENTS.reduce((acc, exp) => {
    acc[exp.id] = exp;
    return acc;
  }, {} as Record<ExperimentId, ExperimentSpec>);

export function getDefaultParams(exp: ExperimentSpec): Record<string, number | string> {
  const params: Record<string, number | string> = {};
  for (const ctrl of exp.controls) {
    params[ctrl.id] = ctrl.defaultValue;
  }
  return params;
}
