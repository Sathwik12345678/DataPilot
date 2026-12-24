import { Link } from "react-router-dom"

export default function Privacy() {
  return (
    <main className="legal-page page-container">
      <Link to="/" className="text-button">← Back to DataPilot</Link>
      <span className="eyebrow">DATAPILOT</span>
      <h1>Privacy policy</h1>
      <p className="legal-date">Last updated 24 December 2026</p>
      <p>DataPilot helps you analyze CSV and Excel files. This page explains what information the service uses when you create an account and analyze a file.</p>
      <h2>Information we collect</h2>
      <p>We store your account name and email address. For Google sign in, we also store Google's unique account identifier. Existing password accounts retain a password hash; we do not store plain text passwords.</p>
      <p>When you analyze a file, we store its filename, analysis time, row and column counts, column types, missing value counts, descriptive statistics, and histogram counts in your account history. These summaries can reveal information about your file. Raw uploaded rows are processed for the request and are not saved as a dataset by DataPilot.</p>
      <h2>How we use information</h2>
      <p>We use account information to authenticate you and keep your analysis history private. We use file contents to calculate and display the analysis you request and to generate a PDF report. Google account information is used only for sign in and account linking. DataPilot does not request access to your Google Drive, Gmail, or other Google content.</p>
      <h2>Storage and sharing</h2>
      <p>Account records and analysis summaries are stored in the application's database. Hosting and database providers process this information to operate the service. DataPilot does not sell account information or analysis summaries or use them for advertising.</p>
      <p>The app stores an eight-hour session token in your browser's session storage. Google may use its own browser storage when you use the Google sign in button. Server access logs may be retained by the hosting provider under its settings.</p>
      <h2>Deletion and security</h2>
      <p>You can delete individual analyses or your account from the History page. Account deletion removes your saved analysis summaries and account record. Access to account data requires a server-verified session. The public site should be accessed over HTTPS.</p>
      <h2>Contact and updates</h2>
      <p>For privacy questions, contact <a href="mailto:goudsathwik55@gmail.com">goudsathwik55@gmail.com</a>. We may update this page as the service changes; the date above will show the latest revision.</p>
    </main>
  )
}
