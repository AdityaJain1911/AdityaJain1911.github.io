import { useRole } from '@/context/RoleContext';
import type { LayerMetric } from '@/data/portfolioData';

interface MetricsProps {
  metrics: readonly LayerMetric[];
  color: string;
}

/** A layer's numbers. The ones that speak for the active pitch are filled in. */
export function Metrics({ metrics, color }: MetricsProps) {
  const { role } = useRole();
  return (
    <ul className="flex gap-2">
      {metrics.map(({ stat: [value, label], for: roles }) => {
        const match = roles.includes(role);
        return (
          <li
            key={label}
            data-match={match || undefined}
            className={`flex items-baseline gap-1.5 rounded-lg border px-2.5 py-0.5 whitespace-nowrap transition-colors duration-300 ${
              match ? 'text-fg' : 'border-line text-muted'
            }`}
            style={
              match
                ? {
                    borderColor: color,
                    background: `color-mix(in srgb, ${color} 20%, transparent)`,
                  }
                : undefined
            }
          >
            <b className="text-xl leading-6 tracking-tight">{value}</b>
            <span className="text-xs">{label}</span>
          </li>
        );
      })}
    </ul>
  );
}
