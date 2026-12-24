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
            <CartesianGrid stroke="#e4eaf3" vertical={false} />
            <XAxis dataKey="range" tick={{ fill: "#62718a", fontSize: 11 }} angle={-25} textAnchor="end" height={55} interval={0} />
            <YAxis allowDecimals={false} tick={{ fill: "#62718a", fontSize: 11 }} />
            <Tooltip cursor={{ fill: "#edf3ff" }} />
            <Bar dataKey="count" name="Rows" fill="#486de8" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
