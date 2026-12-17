import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Sparkles } from 'lucide-react';
import { ExperimentSpec, ObservationRow } from '../../types/lab';

interface GraphPanelProps {
  experiment: ExperimentSpec;
  observations: ObservationRow[];
  onLoadSampleData: () => void;
}

export const GraphPanel: React.FC<GraphPanelProps> = ({
  experiment,
  observations,
  onLoadSampleData,
}) => {
  const graph = experiment.graphs[0];
  if (!graph) return null;

  const chartData = React.useMemo(() => {
    return [...observations]
      .map((r) => ({
        trialNo: r.trialNo,
        isSample: Boolean(r.isSample),
        ...r.data,
      }))
      .sort((a, b) => {
        const ax = Number((a as Record<string, unknown>)[graph.xKey] ?? 0);
        const bx = Number((b as Record<string, unknown>)[graph.xKey] ?? 0);
        return ax - bx;
      });
  }, [observations, graph.xKey]);

  const hasSample = observations.some((o) => o.isSample);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{graph.title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{graph.description}</p>
        </div>
        <div className="text-xs font-mono text-slate-600 tabular-nums">
          {observations.length} data point{observations.length === 1 ? '' : 's'}
          {hasSample ? ' · Includes Sample Demo Data' : ' · From Recorded Trials'}
        </div>
      </div>

      {observations.length < 2 ? (
        <div className="py-12 px-4 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
          <BarChart3 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-800">
            Record at least 2 trials to plot experimental curves
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            This graph plots strictly from your recorded Observation Table readings—never fabricated background data. Record 2+ readings in Step 6/7, or load labeled sample data to preview.
          </p>
          {observations.length === 0 && (
            <button
              type="button"
              onClick={onLoadSampleData}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              Load Labeled Sample Trials
            </button>
          )}
        </div>
      ) : (
        <div className="w-full h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 12, right: 24, left: 10, bottom: 24 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey={graph.xKey}
                type="number"
                domain={['auto', 'auto']}
                tick={{ fontSize: 11, fill: '#475569' }}
                label={{
                  value: `${graph.xLabel}${graph.xUnit ? ` (${graph.xUnit})` : ''}`,
                  position: 'insideBottom',
                  offset: -14,
                  fontSize: 11,
                  fill: '#334155',
                }}
              />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 11, fill: '#475569' }}
                label={{
                  value: `${graph.ySeries[0].label}${graph.ySeries[0].unit ? ` (${graph.ySeries[0].unit})` : ''}`,
                  angle: -90,
                  position: 'insideLeft',
                  fontSize: 11,
                  fill: graph.ySeries[0].color,
                }}
              />
              {graph.ySeries[1] && (
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  label={{
                    value: `${graph.ySeries[1].label}${graph.ySeries[1].unit ? ` (${graph.ySeries[1].unit})` : ''}`,
                    angle: 90,
                    position: 'insideRight',
                    fontSize: 11,
                    fill: graph.ySeries[1].color,
                  }}
                />
              )}
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#cbd5e1',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontFamily: 'JetBrains Mono, monospace',
                }}
              />
              <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: '12px' }} />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey={graph.ySeries[0].key}
                name={`${graph.ySeries[0].label} (${graph.ySeries[0].unit})`}
                stroke={graph.ySeries[0].color}
                strokeWidth={2.5}
                dot={{ r: 4, strokeWidth: 1.5 }}
                activeDot={{ r: 6 }}
              />
              {graph.ySeries[1] && (
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey={graph.ySeries[1].key}
                  name={`${graph.ySeries[1].label} (${graph.ySeries[1].unit})`}
                  stroke={graph.ySeries[1].color}
                  strokeWidth={2.5}
                  strokeDasharray="5 3"
                  dot={{ r: 4, strokeWidth: 1.5 }}
                  activeDot={{ r: 6 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
