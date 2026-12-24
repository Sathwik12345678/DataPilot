import { Link } from "react-router-dom"
import { useAuth } from "../context/auth-context"

const features = [
  { number: "01", title: "Know your data", copy: "See row counts, column types, missing values, and duplicates the moment you upload." },
  { number: "02", title: "Explore with confidence", copy: "Review exact descriptive statistics and distributions for each numeric column." },
  { number: "03", title: "Take the results with you", copy: "Keep an organized analysis history and export a clean, shareable PDF report." },
]

export default function Landing() {
  const { user } = useAuth()
  return (
    <main>
      <section className="hero-section page-container">
        <div className="hero-copy">
          <div className="pill"><span className="pill-dot" /> A clearer way to understand your data</div>
          <h1>From raw files to <span>clear answers.</span></h1>
          <p>Upload a CSV or Excel file. DataPilot turns it into a focused view of quality, patterns, and descriptive statistics you can trust.</p>
          <div className="hero-actions">
            <Link className="button button-primary button-large" to={user ? "/dashboard" : "/signup"}>{user ? "Open workspace" : "Start analyzing"} <span aria-hidden="true">↗</span></Link>
            <a className="button button-outline button-large" href="#how-it-works">See how it works</a>
          </div>
          <div className="hero-proof"><span className="check-icon">✓</span> Exact calculations <span className="check-icon">✓</span> Private account history <span className="check-icon">✓</span> PDF export</div>
        </div>
        <div className="hero-preview" aria-label="Illustration of the DataPilot analysis dashboard">
          <div className="preview-toolbar"><span className="preview-dots"><i /><i /><i /></span><span>sales-overview.csv</span><span className="preview-status">● Ready</span></div>
          <div className="preview-body">
            <div className="preview-label">YOUR DATA AT A GLANCE</div>
            <div className="preview-metrics"><div><strong>12,480</strong><span>Rows</span></div><div><strong>18</strong><span>Columns</span></div><div><strong>99.2%</strong><span>Complete</span></div></div>
            <div className="preview-chart"><div className="preview-chart-title"><span>Revenue distribution</span><span>Last upload ↗</span></div><div className="preview-bars" aria-hidden="true">{[38, 58, 46, 72, 61, 82, 67, 93, 76, 100, 84, 95].map((height, i) => <i key={i} style={{ height: `${height}%` }} />)}</div><div className="preview-axis"><span>Low</span><span>Value range</span><span>High</span></div></div>
            <div className="preview-insight"><span className="insight-icon">✦</span><div><strong>Quality check</strong><p>Only 0.8% of cells are missing. Your summary is ready.</p></div></div>
          </div>
        </div>
      </section>
      <section className="trust-strip"><div className="page-container trust-content"><span>BUILT FOR EVERYDAY ANALYSIS</span><span>CSV & Excel</span><span>Full dataset statistics</span><span>Your history, organized</span></div></section>
      <section className="features-section page-container" id="how-it-works"><div className="section-heading"><span className="eyebrow">A BETTER WORKFLOW</span><h2>Everything you need to make sense of a dataset.</h2><p>Simple enough to start in minutes. Detailed enough to find the issues that matter.</p></div><div className="feature-grid">{features.map((feature) => <article className="feature-card" key={feature.number}><span className="feature-number">{feature.number}</span><h3>{feature.title}</h3><p>{feature.copy}</p></article>)}</div></section>
      <section className="cta-section page-container"><div><span className="eyebrow">READY WHEN YOU ARE</span><h2>Make your next dataset make sense.</h2><p>Start with a file you already have, or try the built in example.</p></div><Link className="button button-light button-large" to={user ? "/dashboard" : "/signup"}>Open DataPilot ↗</Link></section>
      <footer className="site-footer page-container"><span>DataPilot</span><span>Clearer data, better decisions.</span><Link to="/privacy">Privacy policy</Link></footer>
    </main>
  )
}
