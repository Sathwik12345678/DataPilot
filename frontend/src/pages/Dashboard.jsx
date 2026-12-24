import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import API, { errorMessage } from "../api/api"
import Charts from "../components/Charts"
import { useAuth } from "../context/auth-context"

const DEMO_CSV = `month,revenue,orders,returns
January,12000,140,4
February,14200,162,3
March,13900,157,5
April,16800,181,4
May,17500,190,2
June,18900,202,3
July,19400,214,4
August,21200,228,3
September,20500,220,5
October,23100,247,2
November,24900,263,4
December,27100,281,3`

function formatValue(value) {
  return value == null ? "—" : Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })
}

export default function Dashboard() {
  const { analysisId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [file, setFile] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [column, setColumn] = useState("")
  const [busy, setBusy] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState("")
  const result = analysis?.result

  useEffect(() => {
    if (!analysisId) return
    let active = true
    API.get(`/analyses/${analysisId}`).then(({ data }) => {
      if (active) { setAnalysis(data); setColumn(data.result.numeric_columns[0] || "") }
    }).catch((err) => { if (active) setError(errorMessage(err, "Could not open this analysis.")) })
    return () => { active = false }
  }, [analysisId])

  function chooseFile(nextFile) {
    if (!nextFile) return
    if (!/\.(csv|xlsx|xls)$/i.test(nextFile.name)) {
      setError("Choose a CSV, XLSX, or XLS file."); return
    }
    if (nextFile.size > 20 * 1024 * 1024) {
      setError("Choose a file smaller than 20 MB."); return
    }
    setFile(nextFile); setAnalysis(null); setColumn(""); setError("")
    if (analysisId) navigate("/dashboard", { replace: true })
  }

  async function analyze() {
    if (!file || busy) return
    const body = new FormData()
    body.append("file", file)
    setBusy(true); setError("")
    try {
      const { data } = await API.post("/datasets/analyze", body)
      setAnalysis(data)
      setColumn(data.result.numeric_columns[0] || "")
      navigate(`/dashboard/${data.id}`, { replace: true })
    } catch (err) { setError(errorMessage(err, "Could not analyze this file.")) }
    finally { setBusy(false) }
  }

  async function downloadReport() {
    if (!analysis) return
    setDownloading(true); setError("")
    try {
      const response = await API.get(`/analyses/${analysis.id}/report`, { responseType: "blob" })
      const url = URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }))
      const anchor = document.createElement("a")
      anchor.href = url
      anchor.download = `${analysis.filename.replace(/\.[^.]+$/, "")}-report.pdf`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) { setError(errorMessage(err, "Could not download the report.")) }
    finally { setDownloading(false) }
  }

  const stats = result?.statistics[column]
  const missingColumns = result ? Object.entries(result.missing_values).filter(([, count]) => count > 0) : []
  const completeness = result && !result.legacy
    ? `${(100 * (1 - result.quality.missing_cells / (result.rows * result.columns.length))).toFixed(1)}%`
    : "—"

  return (
    <main className="workspace page-container">
      <div className="workspace-header"><div><span className="eyebrow">YOUR WORKSPACE</span><h1>Good to see you, {user?.name?.split(" ")[0]}.</h1><p>Upload a file to uncover its structure, quality, and key numbers.</p></div><Link className="button button-outline" to="/profile">View history ↗</Link></div>
      <section className="upload-panel" aria-labelledby="upload-title">
        <div className="upload-heading"><div className="upload-symbol" aria-hidden="true">↑</div><div><h2 id="upload-title">Start with your data</h2><p>CSV, XLSX, or XLS · up to 20 MB · 100,000 rows</p></div></div>
        <div className="drop-zone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); chooseFile(event.dataTransfer.files?.[0]) }}>
          <div className="drop-icon" aria-hidden="true">▤</div>
          <strong>Drag a file here or browse your computer</strong>
          <span>Your data is analyzed for your account. Only the summary is saved.</span>
          <label className="button button-outline button-small" htmlFor="file-input">Choose file</label>
          <input id="file-input" type="file" accept=".csv,.xlsx,.xls" onChange={(event) => chooseFile(event.target.files?.[0])} />
        </div>
        <div className="upload-footer"><div>{file ? <span className="selected-file">▤ {file.name} · {(file.size / 1024).toFixed(1)} KB</span> : <button className="text-button" onClick={() => chooseFile(new File([DEMO_CSV], "example-sales.csv", { type: "text/csv" }))}>Try an example dataset ↗</button>}</div><button className="button button-primary" disabled={!file || busy} onClick={analyze}>{busy ? "Analyzing…" : "Analyze dataset →"}</button></div>
      </section>
      {error && <div className="alert-error" role="alert">{error}</div>}
      {result && <section className="results-section" aria-live="polite">
        <div className="result-heading"><div><span className="eyebrow">ANALYSIS READY</span><h2>{analysis.filename}</h2><p>{result.legacy ? "Imported from an older version. Some metrics may be unavailable or sampled." : "Statistics use every row in your uploaded dataset."}</p></div><button className="button button-outline" onClick={downloadReport} disabled={downloading}>{downloading ? "Preparing PDF…" : "Download PDF ↓"}</button></div>
        <div className="metric-grid">
          <div className="metric-card"><span>Rows analyzed</span><strong>{formatValue(result.rows)}</strong><small>{result.legacy ? "Legacy record" : "Complete dataset"}</small></div>
          <div className="metric-card"><span>Columns</span><strong>{result.columns.length}</strong><small>{result.numeric_columns.length} numeric</small></div>
          <div className="metric-card"><span>Completeness</span><strong>{completeness}</strong><small>{formatValue(result.quality.missing_cells)} missing cells</small></div>
          <div className="metric-card"><span>Duplicate rows</span><strong>{formatValue(result.quality.duplicate_rows)}</strong><small>Exact matches</small></div>
        </div>
        <div className="analysis-grid">
          <div className="panel"><div className="panel-heading"><span className="eyebrow">EXPLORE A COLUMN</span><h3>Numeric analysis</h3></div>{result.numeric_columns.length ? <><label className="field-label" htmlFor="column-select">Select a column</label><select id="column-select" value={column} onChange={(event) => setColumn(event.target.value)}>{result.numeric_columns.map((name) => <option key={name} value={name}>{name}</option>)}</select><div className="stat-list">{[["Count", stats?.count], ["Mean", stats?.mean], ["Median", stats?.median], ["Std. deviation", stats?.std], ["Minimum", stats?.min], ["25th percentile", stats?.q1], ["75th percentile", stats?.q3], ["Maximum", stats?.max]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{formatValue(value)}</strong></div>)}</div></> : <div className="empty-chart">This file has no numeric columns. Data quality details are still available.</div>}</div>
          <Charts bins={result.histograms[column]} column={column} />
        </div>
        <div className="panel quality-panel"><div className="panel-heading"><span className="eyebrow">DATA QUALITY</span><h3>What to review</h3></div>{missingColumns.length ? <div className="quality-list">{missingColumns.map(([name, count]) => <div key={name}><span>{name}</span><strong>{formatValue(count)} missing <small>({(100 * count / result.rows).toFixed(1)}%)</small></strong></div>)}</div> : <p className="positive-note">✓ No missing cells were found in this dataset.</p>}<p className="method-note">This is descriptive analysis. Review unusual values and missing data in the context of your domain before making decisions.</p></div>
      </section>}
    </main>
  )
}
