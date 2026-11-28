import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const COLORS = [
  "#10b981", // Emerald (Present)
  "#ef4444", // Rose (Absent)
  "#f59e0b", // Amber (Late)
];

function AttendancePieChart({ data }) {
  const chartData = [
    {
      name: "Present",
      value: data.present || 0,
    },
    {
      name: "Absent",
      value: data.absent || 0,
    },
    {
      name: "Late",
      value: data.late || 0,
    },
  ].filter((item) => item.value > 0);

  if (chartData.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center text-sm text-slate-400">
        No attendance entries recorded yet.
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const item = payload[0];
      return (
        <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur-md">
          <p className="text-xs font-bold text-slate-700">{item.name}</p>
          <p className="mt-0.5 text-base font-extrabold text-slate-900">
            {item.value} <span className="text-xs font-normal text-slate-400">students</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-72 w-full pt-2">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            innerRadius={65}
            outerRadius={105}
            paddingAngle={4}
            stroke="none"
          >
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={COLORS[index % COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            formatter={(value) => (
              <span className="text-xs font-bold text-slate-700">{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export default AttendancePieChart;
