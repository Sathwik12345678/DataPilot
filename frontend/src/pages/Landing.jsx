import { useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../context/auth-context"
import GalaxyFormation from "../components/GalaxyFormation"

const features = [
  { number: "01", title: "Upload your file", copy: "Bring a CSV or Excel file up to 20 MB. DataPilot reads up to 100,000 rows and 100 columns." },
  { number: "02", title: "Find the signal", copy: "See missing values, duplicates, column types, numeric summaries, and distribution charts." },
  { number: "03", title: "Share the picture", copy: "Return to your analysis history and download a PDF summary when you need it." },
]

const previewViews = {
  Overview: { label: "REVENUE DISTRIBUTION", title: "Where values cluster", bars: [36, 49, 43, 66, 55, 83, 74, 96, 69, 86, 59, 42], insight: "Explore each numeric column to see its full distribution." },
  Quality: { label: "DATA QUALITY", title: "Completeness by column", bars: [96, 100, 98, 94, 100, 90, 99, 95, 100, 97, 92, 100], insight: "Spot missing cells and duplicate rows before reporting." },
  Patterns: { label: "NUMERIC PATTERNS", title: "Values across your dataset", bars: [20, 36, 57, 79, 92, 84, 72, 58, 43, 27, 15, 8], insight: "Compare minimum, maximum, mean, and median at a glance." },
}

export default function Landing() {
  const { user } = useAuth()
  const [activeView, setActiveView] = useState("Overview")
  const preview = previewViews[activeView]
  const workspace = user ? "/dashboard" : "/signup"

  return (
    <main>
      <section className="hero-section page-container">
        <div className="hero-copy">
          <div className="pill"><span className="pill-dot" /> Your data universe, made clear</div>
          <h1>Explore your data.<br /><span>Discover what matters.</span></h1>
          <p>From a raw spreadsheet to a clear view of quality, trends, and statistics. Upload a file and give every number a little context.</p>
          <div className="hero-actions">
            <Link className="button button-primary button-large" to={workspace}>{user ? "Open workspace" : "Start exploring"} <span aria-hidden="true">↗</span></Link>
            <a className="button button-outline button-large" href="#how-it-works">See how it works</a>
          </div>
          <div className="hero-proof"><span>✦ CSV & Excel</span><span>✦ Full dataset statistics</span><span>✦ PDF reports</span></div>
        </div>
        <GalaxyFormation />
      </section>
      <section className="trust-strip"><div className="page-container trust-content"><span>BUILT FOR EVERYDAY ANALYSIS</span><span>CSV / XLSX / XLS</span><span>Up to 100,000 rows</span><span>Saved account history</span></div></section>
      <section className="demo-section page-container" id="preview">
        <div className="demo-copy"><span className="eyebrow">EXPLORE THE WORKSPACE</span><h2>See the whole picture, one column at a time.</h2><p>Preview how DataPilot turns a spreadsheet into a readable overview. Switch between the example views to see the kinds of questions you can answer.</p><a className="text-link" href="#how-it-works">How it works <span aria-hidden="true">↘</span></a></div>
        <div className="preview-stage">
          <div className="orbit orbit-one" aria-hidden="true" /><div className="orbit orbit-two" aria-hidden="true" />
          <div className="hero-preview" aria-label="Interactive example of the DataPilot analysis dashboard">
            <div className="preview-toolbar"><span className="preview-dots" aria-hidden="true"><i /><i /><i /></span><span>example-dataset.csv</span><span className="preview-status"><span aria-hidden="true">●</span> Example view</span></div>
            <div className="preview-body">
              <div className="preview-topline"><div><span className="preview-label">MISSION CONTROL / SAMPLE DATA</span><h2>Dataset overview</h2></div><span className="preview-live">ANALYSIS READY</span></div>
              <div className="preview-metrics"><div><strong>12,480</strong><span>Rows</span></div><div><strong>18</strong><span>Columns</span></div><div><strong>99.2%</strong><span>Complete</span></div></div>
              <div className="preview-tabs" role="tablist" aria-label="Example dashboard views">{Object.keys(previewViews).map((view) => <button key={view} id={`preview-tab-${view}`} role="tab" type="button" aria-selected={activeView === view} aria-controls="preview-chart" className={activeView === view ? "active" : ""} onClick={() => setActiveView(view)}>{view}</button>)}</div>
              <div className="preview-chart" id="preview-chart" role="tabpanel" aria-labelledby={`preview-tab-${activeView}`}><div className="preview-chart-title"><span>{preview.title}</span><span>{preview.label}</span></div><div className="preview-bars" aria-hidden="true">{preview.bars.map((height, i) => <i key={i} style={{ height: `${height}%` }} />)}</div><div className="preview-axis"><span>Low</span><span>Value range</span><span>High</span></div></div>
              <div className="preview-insight"><span className="insight-icon" aria-hidden="true">✦</span><div><strong>{activeView} insight</strong><p>{preview.insight}</p></div></div>
            </div>
          </div>
        </div>
      </section>
      <section className="features-section page-container" id="how-it-works"><div className="section-heading"><span className="eyebrow">A SIMPLE FLIGHT PATH</span><h2>Go from upload to understanding.</h2><p>A focused workspace for checking the shape and quality of your data before you share it.</p></div><div className="feature-grid">{features.map((feature) => <article className="feature-card" key={feature.number}><span className="feature-number">{feature.number}</span><h3>{feature.title}</h3><p>{feature.copy}</p></article>)}</div></section>
      <section className="details-section page-container"><div className="details-copy"><span className="eyebrow">WHAT YOU GET</span><h2>Useful answers, without the busywork.</h2><p>Choose a column and inspect its distribution. Review dataset quality, keep your past analyses organized, and take a summary with you.</p><Link className="text-link" to={workspace}>Explore the workspace <span aria-hidden="true">↗</span></Link></div><div className="details-list"><div><span>01 / PROFILE</span><strong>Rows, columns, and data types</strong></div><div><span>02 / CHECK</span><strong>Missing values and duplicates</strong></div><div><span>03 / EXPLORE</span><strong>Statistics and distribution charts</strong></div><div><span>04 / EXPORT</span><strong>Downloadable PDF report</strong></div></div></section>
      <section className="cta-section page-container"><div><span className="eyebrow">READY FOR LIFTOFF?</span><h2>See your dataset in a new light.</h2><p>Sign in with Google, upload a file, and start exploring.</p></div><Link className="button button-light button-large" to={workspace}>Open DataPilot <span aria-hidden="true">↗</span></Link></section>
      <footer className="site-footer page-container"><span>DataPilot <span aria-hidden="true">✦</span></span><span>Make sense of your data.</span><Link to="/privacy">Privacy policy</Link></footer>
    </main>
  )
}
