interface Props {
  label: string;
  value: string;
  sub?: string;
  color?: 'default' | 'green' | 'orange' | 'red' | 'blue' | 'yellow';
  small?: boolean;
}

const colorMap = {
  default: 'text-white',
  green: 'text-emerald-400',
  orange: 'text-orange-400',
  red: 'text-red-400',
  blue: 'text-blue-400',
  yellow: 'text-yellow-400',
};

export default function MetricCard({ label, value, sub, color = 'default', small = false }: Props) {
  return (
    <div className="glass rounded-2xl p-3.5 flex flex-col gap-0.5">
      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest leading-tight">{label}</span>
      <span className={`${small ? 'text-base' : 'text-lg'} font-bold ${colorMap[color]} leading-tight`}>{value}</span>
      {sub && <span className="text-[11px] text-slate-500 font-medium">{sub}</span>}
    </div>
  );
}
