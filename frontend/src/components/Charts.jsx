import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

export default function Charts({ bins, column }) {
  if (!bins?.length) return <div className="empty-chart">No numeric values to chart for this column.</div>
  return (
    <div className="chart-panel">
      <div className="chart-heading">
        <div><span className="eyebrow">Distribution</span><h3>{column}</h3></div>
        <span className="chart-caption">Number of rows by value range</span>
      </div>
      <div className="chart-canvas" role="img" aria-label={`Histogram of ${column}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={bins} margin={{ top: 12, right: 14, left: -14, bottom: 30 }}>
            <defs><linearGradient id="chartBarGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#73e2ed" /><stop offset="100%" stopColor="#8665ef" /></linearGradient></defs>
            <CartesianGrid stroke="rgba(165, 159, 225, .14)" vertical={false} />
            <XAxis dataKey="range" tick={{ fill: "#a6aec7", fontSize: 11 }} angle={-25} textAnchor="end" height={55} interval={0} />
            <YAxis allowDecimals={false} tick={{ fill: "#a6aec7", fontSize: 11 }} />
            <Tooltip cursor={{ fill: "rgba(143, 111, 239, .12)" }} contentStyle={{ background: "#16192b", border: "1px solid rgba(167, 147, 239, .3)", borderRadius: 10, color: "#f4f2ff" }} labelStyle={{ color: "#c8baff" }} />
            <Bar dataKey="count" name="Rows" fill="url(#chartBarGradient)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
