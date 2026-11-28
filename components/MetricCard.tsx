interface Props {
  label: string;
  value: string;
  sub?: string;
  color?: 'default' | 'green' | 'orange' | 'red' | 'blue' | 'yellow';
  small?: boolean;
}

const colorMap = {
  default: 'text-slate-900',
  green: 'text-emerald-600',
  orange: 'text-orange-600',
  red: 'text-red-600',
  blue: 'text-blue-600',
  yellow: 'text-amber-600',
};

export default function MetricCard({ label, value, sub, color = 'default', small = false }: Props) {
  return (
    <div className="glass rounded-2xl p-3.5 flex flex-col gap-0.5">
      <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest leading-tight">{label}</span>
      <span className={`${small ? 'text-base' : 'text-lg'} font-bold ${colorMap[color]} leading-tight`}>{value}</span>
      {sub && <span className="text-[11px] text-slate-400 font-medium">{sub}</span>}
    </div>
  );
}
