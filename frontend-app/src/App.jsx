import { useEffect, useState } from 'react'
import './App.css'

const API_URL = 'http://127.0.0.1:8000'

// Calculate risk score
function calculateScore(likelihood, impact) {
  return Number(likelihood) * Number(impact)
}

// Determine risk severity
function calculateSeverity(score) {
  if (score >= 13) return 'High'
  if (score >= 6) return 'Medium'
  return 'Low'
}

function App() {
  const [activePage, setActivePage] = useState('Dashboard')

  // Risk states
  const [risks, setRisks] = useState([])
  const [showRiskForm, setShowRiskForm] = useState(false)
  const [selectedRisk, setSelectedRisk] = useState(null)
  const [modalMode, setModalMode] = useState('')
  const [loadingRisks, setLoadingRisks] = useState(true)
  const [riskError, setRiskError] = useState('')

  // Compliance states
  const [complianceRecords, setComplianceRecords] = useState([])
  const [showComplianceForm, setShowComplianceForm] = useState(false)
  const [loadingCompliance, setLoadingCompliance] = useState(true)
  const [complianceError, setComplianceError] = useState('')

  // Security states
  const [securityData, setSecurityData] = useState(null)
  const [loadingChecks, setLoadingChecks] = useState(false)
  const [securityError, setSecurityError] = useState('')

  const menuItems = [
    'Dashboard',
    'Risk Management',
    'Compliance',
    'Security Checks',
    'Reports'
  ]

  // =====================================
  // LOAD RISKS FROM DATABASE
  // =====================================

  async function loadRisks() {
    try {
      setLoadingRisks(true)
      setRiskError('')

      const response = await fetch(`${API_URL}/risks`)

      if (!response.ok) {
        throw new Error('Unable to fetch risks')
      }

      const data = await response.json()

      const formattedRisks = data.risks.map(risk => ({
        ...risk,
        name: risk.title
      }))

      setRisks(formattedRisks)

    } catch (error) {
      console.error('Error loading risks:', error)
      setRiskError('Unable to load risks. Check your backend connection.')
    } finally {
      setLoadingRisks(false)
    }
  }

  // =====================================
  // LOAD COMPLIANCE FROM DATABASE
  // =====================================

  async function loadCompliance() {
    try {
      setLoadingCompliance(true)
      setComplianceError('')

      const response = await fetch(`${API_URL}/compliance`)

      if (!response.ok) {
        throw new Error('Unable to fetch compliance records')
      }

      const data = await response.json()

      setComplianceRecords(data.records)

    } catch (error) {
      console.error('Error loading compliance:', error)
      setComplianceError(
        'Unable to load compliance records. Check your backend connection.'
      )
    } finally {
      setLoadingCompliance(false)
    }
  }

  // Load both modules when application starts
  useEffect(() => {
    loadRisks()
    loadCompliance()
  }, [])

  // =====================================
  // RISK STATISTICS
  // =====================================

  const totalRisks = risks.length

  const highRisks = risks.filter(
    risk => risk.severity === 'High'
  ).length

  const mediumRisks = risks.filter(
    risk => risk.severity === 'Medium'
  ).length

  const lowRisks = risks.filter(
    risk => risk.severity === 'Low'
  ).length

  const resolvedRisks = risks.filter(
    risk => risk.status === 'Resolved'
  ).length

  // =====================================
  // COMPLIANCE STATISTICS
  // =====================================

  const totalCompliance = complianceRecords.length

  const compliantCount = complianceRecords.filter(
    item => item.status === 'Compliant'
  ).length

  const reviewCount = complianceRecords.filter(
    item => item.status === 'Under Review'
  ).length

  const nonCompliantCount = complianceRecords.filter(
    item => item.status === 'Non-Compliant'
  ).length

  const compliancePercentage = totalCompliance === 0
    ? 0
    : Math.round((compliantCount / totalCompliance) * 100)

  // =====================================
  // ADD RISK TO DATABASE
  // =====================================

  async function handleAddRisk(event) {
    event.preventDefault()

    const form = event.currentTarget
    const formData = new FormData(form)

    const likelihood = Number(formData.get('likelihood'))
    const impact = Number(formData.get('impact'))
    const score = calculateScore(likelihood, impact)

    const nextId = Math.max(
      0,
      ...risks.map(risk => Number(risk.id.slice(1)))
    ) + 1

    const newRisk = {
      id: `R${String(nextId).padStart(3, '0')}`,
      name: formData.get('name').trim(),
      category: formData.get('category'),
      likelihood,
      impact,
      score,
      severity: calculateSeverity(score),
      status: 'Open',
      description: formData.get('description').trim()
    }

    try {
      const response = await fetch(`${API_URL}/risks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id: newRisk.id,
          title: newRisk.name,
          category: newRisk.category,
          likelihood: newRisk.likelihood,
          impact: newRisk.impact,
          score: newRisk.score,
          severity: newRisk.severity,
          status: newRisk.status,
          description: newRisk.description
        })
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.detail || 'Unable to save risk')
      }

      setRisks(previous => [...previous, newRisk])
      setShowRiskForm(false)
      setRiskError('')
      form.reset()

      alert('Risk saved successfully in the database!')

    } catch (error) {
      console.error(error)
      setRiskError(error.message)
      alert(`Could not save risk: ${error.message}`)
    }
  }

  // =====================================
  // UPDATE RISK IN DATABASE
  // =====================================

  async function handleUpdateRisk(event) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)

    const likelihood = Number(formData.get('likelihood'))
    const impact = Number(formData.get('impact'))
    const score = calculateScore(likelihood, impact)

    const updatedRisk = {
      ...selectedRisk,
      name: formData.get('name').trim(),
      category: formData.get('category'),
      likelihood,
      impact,
      score,
      severity: calculateSeverity(score),
      status: formData.get('status'),
      description: formData.get('description').trim()
    }

    try {
      const response = await fetch(
        `${API_URL}/risks/${selectedRisk.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            id: selectedRisk.id,
            title: updatedRisk.name,
            category: updatedRisk.category,
            likelihood: updatedRisk.likelihood,
            impact: updatedRisk.impact,
            score: updatedRisk.score,
            severity: updatedRisk.severity,
            status: updatedRisk.status,
            description: updatedRisk.description
          })
        }
      )

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.detail || 'Unable to update risk')
      }

      setRisks(previous =>
        previous.map(risk =>
          risk.id === selectedRisk.id ? updatedRisk : risk
        )
      )

      closeRiskModal()
      setRiskError('')

      alert('Risk updated successfully in the database!')

    } catch (error) {
      console.error(error)
      setRiskError(error.message)
      alert(`Could not update risk: ${error.message}`)
    }
  }

  // =====================================
  // DELETE RISK FROM DATABASE
  // =====================================

  async function handleDeleteRisk(risk) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${risk.name}"?`
    )

    if (!confirmed) return

    try {
      const response = await fetch(
        `${API_URL}/risks/${risk.id}`,
        {
          method: 'DELETE'
        }
      )

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.detail || 'Unable to delete risk')
      }

      setRisks(previous =>
        previous.filter(item => item.id !== risk.id)
      )

      if (selectedRisk?.id === risk.id) {
        closeRiskModal()
      }

      setRiskError('')
      alert('Risk deleted successfully from the database!')

    } catch (error) {
      console.error(error)
      setRiskError(error.message)
      alert(`Could not delete risk: ${error.message}`)
    }
  }

  // =====================================
  // ADD COMPLIANCE TO DATABASE
  // =====================================

  async function handleAddCompliance(event) {
    event.preventDefault()

    const form = event.currentTarget
    const formData = new FormData(form)

    const nextId = Math.max(
      0,
      ...complianceRecords.map(item => Number(item.id.slice(1)))
    ) + 1

    const newRecord = {
      id: `C${String(nextId).padStart(3, '0')}`,
      framework: formData.get('framework'),
      control: formData.get('control').trim(),
      description: formData.get('description').trim(),
      status: formData.get('status')
    }

    try {
      const response = await fetch(`${API_URL}/compliance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newRecord)
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.detail || 'Unable to save compliance record')
      }

      setComplianceRecords(previous => [...previous, newRecord])
      setShowComplianceForm(false)
      setComplianceError('')
      form.reset()

      alert('Compliance record saved successfully in the database!')

    } catch (error) {
      console.error('Error adding compliance:', error)
      setComplianceError(error.message)
      alert(`Could not save compliance record: ${error.message}`)
    }
  }

  // =====================================
  // UPDATE COMPLIANCE STATUS
  // =====================================

  async function updateComplianceStatus(record, newStatus) {
    const updatedRecord = {
      ...record,
      status: newStatus
    }

    try {
      const response = await fetch(
        `${API_URL}/compliance/${record.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(updatedRecord)
        }
      )

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.detail || 'Unable to update compliance status')
      }

      setComplianceRecords(previous =>
        previous.map(item =>
          item.id === record.id ? updatedRecord : item
        )
      )

      setComplianceError('')

    } catch (error) {
      console.error('Error updating compliance:', error)
      setComplianceError(error.message)
      alert(`Could not update status: ${error.message}`)
    }
  }

  // =====================================
  // DELETE COMPLIANCE FROM DATABASE
  // =====================================

  async function deleteComplianceRecord(record) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${record.control}"?`
    )

    if (!confirmed) return

    try {
      const response = await fetch(
        `${API_URL}/compliance/${record.id}`,
        {
          method: 'DELETE'
        }
      )

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.detail || 'Unable to delete compliance record')
      }

      setComplianceRecords(previous =>
        previous.filter(item => item.id !== record.id)
      )

      setComplianceError('')
      alert('Compliance record deleted successfully from the database!')

    } catch (error) {
      console.error('Error deleting compliance:', error)
      setComplianceError(error.message)
      alert(`Could not delete compliance record: ${error.message}`)
    }
  }

  // =====================================
  // SECURITY CHECKS
  // =====================================

  async function runSecurityChecks() {
    setLoadingChecks(true)
    setSecurityError('')

    try {
      const response = await fetch(`${API_URL}/security-checks`)

      if (!response.ok) {
        throw new Error('Unable to run security checks')
      }

      const data = await response.json()
      const checks = data.checks || []

      setSecurityData({
        message: data.message,
        total_checks: data.total_checks ?? checks.length,
        passed: checks.filter(item => item.status === 'Passed').length,
        warnings: checks.filter(item => item.status === 'Warning').length,
        results: checks.map(item => ({
          ...item,
          message: item.description
        }))
      })

    } catch (error) {
      console.error(error)
      setSecurityError(
        'Unable to connect to the backend. Check whether the Python server is running.'
      )
    } finally {
      setLoadingChecks(false)
    }
  }

  // =====================================
  // RISK MODAL FUNCTIONS
  // =====================================

  function openRiskModal(risk, mode) {
    setSelectedRisk({ ...risk })
    setModalMode(mode)
  }

  function closeRiskModal() {
    setSelectedRisk(null)
    setModalMode('')
  }

  // Score dropdown options
  function renderScoreOptions() {
    return (
      <>
        <option value="1">1 - Very Low</option>
        <option value="2">2 - Low</option>
        <option value="3">3 - Moderate</option>
        <option value="4">4 - High</option>
        <option value="5">5 - Very High</option>
      </>
    )
  }

  // =====================================
  // SECURITY CHECKS PAGE
  // =====================================

  function renderSecurityChecks() {
    return (
      <>
        <header>
          <div>
            <h1>Security Checks</h1>
            <p>Run automated security configuration checks.</p>
          </div>

          <button
            className="scan-btn"
            onClick={runSecurityChecks}
            disabled={loadingChecks}
          >
            {loadingChecks ? 'Running Checks...' : 'Run Security Checks'}
          </button>
        </header>

        {securityError && (
          <section className="panel security-error">
            <h3>Connection Error</h3>
            <p>{securityError}</p>
          </section>
        )}

        {!securityData && !loadingChecks && !securityError && (
          <section className="panel">
            <h2>Ready to Scan</h2>
            <p>
              Click Run Security Checks to request results from the backend.
            </p>
          </section>
        )}

        {loadingChecks && (
          <section className="panel">
            <h2>Running Security Checks...</h2>
            <p>Please wait while the backend checks the configuration.</p>
          </section>
        )}

        {securityData && !loadingChecks && (
          <>
            <section className="stats">
              <div className="stat-card">
                <p>Total Checks</p>
                <h2>{securityData.total_checks}</h2>
                <span>Checks performed</span>
              </div>

              <div className="stat-card">
                <p>Passed</p>
                <h2 className="low">{securityData.passed}</h2>
                <span>Successful checks</span>
              </div>

              <div className="stat-card">
                <p>Warnings</p>
                <h2 className="medium">{securityData.warnings}</h2>
                <span>Require review</span>
              </div>
            </section>

            <section className="panel security-results">
              <h2>Security Check Results</h2>
              <p>{securityData.message}</p>

              <div className="security-result-list">
                {securityData.results.map(result => (
                  <div className="security-result" key={result.id}>
                    <div className="security-result-heading">
                      <div>
                        <span className="security-id">{result.id}</span>
                        <h3>{result.name}</h3>
                      </div>

                      <span className={`security-status ${result.status.toLowerCase()}`}>
                        {result.status}
                      </span>
                    </div>

                    <p>{result.message}</p>
                    <span className="security-severity">
                      Severity: {result.severity}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </>
    )
  }

  // =====================================
  // COMPLIANCE PAGE
  // =====================================

  function renderCompliance() {
    return (
      <>
        <header>
          <div>
            <h1>Compliance Monitoring</h1>
            <p>Monitor organizational compliance requirements and controls.</p>
          </div>

          <button
            className="scan-btn"
            onClick={() => setShowComplianceForm(!showComplianceForm)}
          >
            {showComplianceForm ? 'Close Form' : '+ Add Record'}
          </button>
        </header>

        <section className="stats">
          <div className="stat-card">
            <p>Total Controls</p>
            <h2>{totalCompliance}</h2>
            <span>Tracked compliance records</span>
          </div>

          <div className="stat-card">
            <p>Compliant</p>
            <h2 className="low">{compliantCount}</h2>
            <span>Marked compliant</span>
          </div>

          <div className="stat-card">
            <p>Under Review</p>
            <h2 className="medium">{reviewCount}</h2>
            <span>Require assessment</span>
          </div>

          <div className="stat-card">
            <p>Non-Compliant</p>
            <h2 className="high">{nonCompliantCount}</h2>
            <span>Require attention</span>
          </div>
        </section>

        <section className="panel compliance-score-panel">
          <div className="compliance-score-heading">
            <div>
              <h2>Compliance Score</h2>
              <p>Percentage of tracked controls marked compliant.</p>
            </div>
            <strong>{compliancePercentage}%</strong>
          </div>

          <div className="compliance-progress">
            <div style={{ width: `${compliancePercentage}%` }} />
          </div>
        </section>

        {showComplianceForm && (
          <section className="panel add-risk-panel">
            <h2>Add Compliance Record</h2>
            <p>Enter the framework and control you want to track.</p>

            <form onSubmit={handleAddCompliance}>
              <div className="form-group">
                <label>Framework</label>
                <select name="framework" defaultValue="" required>
                  <option value="" disabled>Select framework</option>
                  <option value="ISO 27001">ISO 27001</option>
                  <option value="GDPR">GDPR</option>
                  <option value="PCI DSS">PCI DSS</option>
                </select>
              </div>

              <div className="form-group">
                <label>Control Name</label>
                <input
                  type="text"
                  name="control"
                  placeholder="Example: Password Policy"
                  required
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  placeholder="Describe the compliance requirement..."
                  rows="3"
                  required
                />
              </div>

              <div className="form-group">
                <label>Status</label>
                <select name="status" defaultValue="Under Review" required>
                  <option value="Compliant">Compliant</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Non-Compliant">Non-Compliant</option>
                </select>
              </div>

              <button type="submit" className="scan-btn">
                Save Compliance Record
              </button>
            </form>
          </section>
        )}

        {complianceError && (
          <section className="panel security-error">
            <h3>Compliance Database Error</h3>
            <p>{complianceError}</p>
            <button className="scan-btn" onClick={loadCompliance}>
              Retry Loading Records
            </button>
          </section>
        )}

        <section className="panel compliance-table">
          <h2>Compliance Register</h2>
          <p>Review and update your tracked compliance controls.</p>

          {loadingCompliance ? (
            <p>Loading compliance records from database...</p>
          ) : (
            <div className="compliance-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Record ID</th>
                    <th>Framework</th>
                    <th>Control</th>
                    <th>Status</th>
                    <th>Update Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {complianceRecords.map(record => (
                    <tr key={record.id}>
                      <td>{record.id}</td>
                      <td>{record.framework}</td>
                      <td>
                        <strong>{record.control}</strong>
                        <div className="risk-description">
                          {record.description}
                        </div>
                      </td>

                      <td>
                        <span className={`compliance-badge ${record.status.toLowerCase().replaceAll(' ', '-')}`}>
                          {record.status}
                        </span>
                      </td>

                      <td>
                        <select
                          className="compliance-status-select"
                          value={record.status}
                          onChange={event =>
                            updateComplianceStatus(record, event.target.value)
                          }
                          aria-label={`Update status for ${record.control}`}
                        >
                          <option value="Compliant">Compliant</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Non-Compliant">Non-Compliant</option>
                        </select>
                      </td>

                      <td>
                        <button
                          className="action-btn delete-btn"
                          onClick={() => deleteComplianceRecord(record)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {complianceRecords.length === 0 && (
                <p className="empty-message">
                  No compliance records found. Add your first record.
                </p>
              )}
            </div>
          )}
        </section>

        <p className="compliance-disclaimer">
          Sample project data only. These records do not establish actual
          certification or legal compliance.
        </p>
      </>
    )
  }

  // =====================================
  // REPORTS PAGE
  // =====================================

  function renderReports() {
    const securityTotal = securityData?.total_checks ?? 0
    const securityPassed = securityData?.passed ?? 0
    const securityWarnings = securityData?.warnings ?? 0

    const riskLevels = [
      { name: 'High Risk', count: highRisks, color: '#ef4444' },
      { name: 'Medium Risk', count: mediumRisks, color: '#f59e0b' },
      { name: 'Low Risk', count: lowRisks, color: '#22c55e' }
    ]

    const complianceLevels = [
      { name: 'Compliant', count: compliantCount, color: '#22c55e' },
      { name: 'Under Review', count: reviewCount, color: '#f59e0b' },
      { name: 'Non-Compliant', count: nonCompliantCount, color: '#ef4444' }
    ]

    return (
      <>
        <header>
          <div>
            <h1>GRC Reports</h1>
            <p>View summaries of risks, compliance and security checks.</p>
          </div>

          <button
            className="scan-btn print-btn"
            onClick={() => window.print()}
          >
            Download PDF
          </button>
        </header>

        <section className="stats">
          <div className="stat-card">
            <p>Total Risks</p>
            <h2>{totalRisks}</h2>
            <span>All tracked risks</span>
          </div>

          <div className="stat-card">
            <p>Resolved Risks</p>
            <h2 className="low">{resolvedRisks}</h2>
            <span>Successfully resolved</span>
          </div>

          <div className="stat-card">
            <p>Compliance Score</p>
            <h2>{compliancePercentage}%</h2>
            <span>Tracked controls marked compliant</span>
          </div>

          <div className="stat-card">
            <p>Security Checks</p>
            <h2>{securityTotal}</h2>
            <span>{securityData ? 'Checks performed' : 'Not run yet'}</span>
          </div>
        </section>

        <section className="content-grid">
          <div className="panel">
            <h2>Risk Summary</h2>
            <p>Breakdown of risks by severity.</p>

            {riskLevels.map(level => (
              <div className="risk-row" key={level.name}>
                <span>{level.name}</span>
                <strong>{level.count}</strong>
              </div>
            ))}

            <div style={{
              display: 'flex',
              height: '12px',
              borderRadius: '10px',
              overflow: 'hidden',
              marginTop: '20px',
              background: '#334155'
            }}>
              {riskLevels.map(level => (
                <div
                  key={level.name}
                  style={{
                    width: totalRisks
                      ? `${(level.count / totalRisks) * 100}%`
                      : '0%',
                    background: level.color
                  }}
                />
              ))}
            </div>
          </div>

          <div className="panel">
            <h2>Compliance Summary</h2>
            <p>Breakdown of tracked compliance controls.</p>

            {complianceLevels.map(level => (
              <div className="risk-row" key={level.name}>
                <span>{level.name}</span>
                <strong>{level.count}</strong>
              </div>
            ))}

            <div style={{
              display: 'flex',
              height: '12px',
              borderRadius: '10px',
              overflow: 'hidden',
              marginTop: '20px',
              background: '#334155'
            }}>
              {complianceLevels.map(level => (
                <div
                  key={level.name}
                  style={{
                    width: totalCompliance
                      ? `${(level.count / totalCompliance) * 100}%`
                      : '0%',
                    background: level.color
                  }}
                />
              ))}
            </div>
          </div>
        </section>

        <section className="panel">
          <h2>Security Check Summary</h2>
          <p>Results from your Python backend.</p>

          {securityData ? (
            <div className="stats">
              <div className="stat-card">
                <p>Total Checks</p>
                <h2>{securityTotal}</h2>
              </div>

              <div className="stat-card">
                <p>Passed</p>
                <h2 className="low">{securityPassed}</h2>
              </div>

              <div className="stat-card">
                <p>Warnings</p>
                <h2 className="medium">{securityWarnings}</h2>
              </div>
            </div>
          ) : (
            <p>
              No security check results yet. Visit Security Checks
              and click Run Security Checks to generate results.
            </p>
          )}
        </section>

        <p className="compliance-disclaimer">
          Report summaries are based on the current project data.
          They do not represent an official security audit or compliance certification.
        </p>
      </>
    )
  }

  // =====================================
  // MAIN PAGE CONTENT
  // =====================================

  function renderContent() {

    // DASHBOARD
    if (activePage === 'Dashboard') {
      const riskChartData = [
        { label: 'High Risk', count: highRisks, className: 'high' },
        { label: 'Medium Risk', count: mediumRisks, className: 'medium' },
        { label: 'Low Risk', count: lowRisks, className: 'low' }
      ]

      const complianceChartData = [
        { label: 'Compliant', count: compliantCount, className: 'compliant' },
        { label: 'Under Review', count: reviewCount, className: 'review' },
        { label: 'Non-Compliant', count: nonCompliantCount, className: 'non-compliant' }
      ]

      const recentlyAddedRisks = [...risks].slice(-4).reverse()

      return (
        <>
          <header className="dashboard-header">
            <div>
              <h1>Dashboard</h1>
              <p>Welcome back! Here's your security overview.</p>
            </div>
            <button
              className="scan-btn"
              onClick={() => setActivePage('Security Checks')}
            >
              + New Scan
            </button>
          </header>

          {/* TOP STATISTICS */}
          <section className="stats">
            <div className="stat-card">
              <p>Total Risks</p>
              <h2>{totalRisks}</h2>
              <span>Identified risks</span>
            </div>
            <div className="stat-card">
              <p>High Risks</p>
              <h2 className="high">{highRisks}</h2>
              <span>Require immediate attention</span>
            </div>
            <div className="stat-card">
              <p>Compliance Score</p>
              <h2>{compliancePercentage}%</h2>
              <span>{compliantCount} of {totalCompliance} controls compliant</span>
            </div>
            <div className="stat-card">
              <p>Security Checks</p>
              <h2>{securityData?.total_checks ?? 0}</h2>
              <span>
                {securityData
                  ? `${securityData.passed} passed, ${securityData.warnings} warnings`
                  : 'Run a security scan to begin'}
              </span>
            </div>
          </section>

          {/* RISK AND COMPLIANCE CHARTS */}
          <section className="dashboard-charts">
            <div className="panel dashboard-chart-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <h2>Risk Distribution</h2>
                  <p>Breakdown of risks by severity.</p>
                </div>
                <span className="chart-total">{totalRisks} Total</span>
              </div>

              {riskChartData.map(item => {
                const percentage = totalRisks
                  ? (item.count / totalRisks) * 100
                  : 0
                return (
                  <div className="chart-row" key={item.label}>
                    <div className="chart-label">
                      <span>{item.label}</span>
                      <strong>{item.count}</strong>
                    </div>
                    <div className="chart-track">
                      <div
                        className={`chart-fill ${item.className}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                )
              })}
              {totalRisks === 0 && (
                <p className="empty-message">No risk data available yet.</p>
              )}
            </div>

            <div className="panel dashboard-chart-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <h2>Compliance Status</h2>
                  <p>Current status of tracked controls.</p>
                </div>
                <span className="chart-total">{totalCompliance} Total</span>
              </div>

              {complianceChartData.map(item => {
                const percentage = totalCompliance
                  ? (item.count / totalCompliance) * 100
                  : 0
                return (
                  <div className="chart-row" key={item.label}>
                    <div className="chart-label">
                      <span>{item.label}</span>
                      <strong>{item.count}</strong>
                    </div>
                    <div className="chart-track">
                      <div
                        className={`chart-fill ${item.className}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                )
              })}
              {totalCompliance === 0 && (
                <p className="empty-message">No compliance records available yet.</p>
              )}
            </div>
          </section>

          {/* RECENTLY ADDED RISKS */}
          <section className="panel recent-risks-panel">
            <div className="dashboard-panel-heading">
              <div>
                <h2>Recently Added Risks</h2>
                <p>Your latest risks saved in the database.</p>
              </div>
              <button
                className="text-action"
                onClick={() => setActivePage('Risk Management')}
              >
                View All Risks →
              </button>
            </div>

            {recentlyAddedRisks.length > 0 ? (
              <div className="recent-risk-list">
                {recentlyAddedRisks.map(risk => (
                  <div className="recent-risk-item" key={risk.id}>
                    <div className="recent-risk-info">
                      <strong>{risk.name}</strong>
                      <span>{risk.id} · {risk.category}</span>
                    </div>
                    <div className="recent-risk-meta">
                      <span className={`risk-${risk.severity.toLowerCase()}`}>
                        {risk.severity}
                      </span>
                      <span className="recent-risk-status">{risk.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="empty-message">No risks have been added yet.</p>
            )}
          </section>

          {/* SYSTEM OVERVIEW */}
          <section className="panel system-overview-panel">
            <h2>System Overview</h2>
            <p>Current status of your GRC Engine modules.</p>

            <div className="activity">
              <span className={`dot ${riskError ? 'red' : 'green'}`}></span>
              Risk database: {loadingRisks ? 'Loading...' : riskError ? 'Connection error' : 'Connected'}
            </div>
            <div className="activity">
              <span className={`dot ${complianceError ? 'red' : 'green'}`}></span>
              Compliance database: {loadingCompliance ? 'Loading...' : complianceError ? 'Connection error' : 'Connected'}
            </div>
            <div className="activity">
              <span className={`dot ${securityData ? 'green' : 'yellow'}`}></span>
              Security checks: {securityData ? 'Completed' : 'Not run yet'}
            </div>
          </section>
        </>
      )
    }

    // RISK MANAGEMENT
    if (activePage === 'Risk Management') {
      return (
        <>
          <header>
            <div>
              <h1>Risk Management</h1>
              <p>Identify, assess and manage organizational risks.</p>
            </div>

            <button
              className="scan-btn"
              onClick={() => setShowRiskForm(!showRiskForm)}
            >
              {showRiskForm ? 'Close Form' : '+ Add Risk'}
            </button>
          </header>

          {showRiskForm && (
            <section className="panel add-risk-panel">
              <h2>Add New Risk</h2>
              <p>Enter the details of the risk you identified.</p>

              <form onSubmit={handleAddRisk}>
                <div className="form-group">
                  <label>Risk Title</label>
                  <input
                    type="text"
                    name="name"
                    placeholder="Example: Unauthorized Access"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Category</label>
                  <select name="category" required defaultValue="">
                    <option value="" disabled>Select category</option>
                    <option value="Security">Security</option>
                    <option value="Access Control">Access Control</option>
                    <option value="Technology">Technology</option>
                    <option value="Operations">Operations</option>
                    <option value="Compliance">Compliance</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    name="description"
                    placeholder="Describe the potential risk..."
                    rows="3"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Likelihood (1–5)</label>
                  <select name="likelihood" defaultValue="3" required>
                    {renderScoreOptions()}
                  </select>
                </div>

                <div className="form-group">
                  <label>Impact (1–5)</label>
                  <select name="impact" defaultValue="3" required>
                    {renderScoreOptions()}
                  </select>
                </div>

                <div className="score-help">
                  <strong>How scoring works</strong>
                  <span>Risk Score = Likelihood × Impact</span>
                  <span>Severity is calculated automatically.</span>
                </div>

                <button type="submit" className="scan-btn">
                  Calculate & Save Risk
                </button>
              </form>
            </section>
          )}

          <section className="stats">
            <div className="stat-card">
              <p>Total Risks</p>
              <h2>{totalRisks}</h2>
              <span>All identified risks</span>
            </div>

            <div className="stat-card">
              <p>High Risks</p>
              <h2 className="high">{highRisks}</h2>
              <span>Require immediate attention</span>
            </div>

            <div className="stat-card">
              <p>Resolved Risks</p>
              <h2 className="low">{resolvedRisks}</h2>
              <span>Successfully resolved</span>
            </div>
          </section>

          {loadingRisks && (
            <section className="panel">
              <h2>Loading Risks...</h2>
              <p>Fetching saved risks from the database.</p>
            </section>
          )}

          {riskError && (
            <section className="panel security-error">
              <h3>Database Connection Error</h3>
              <p>{riskError}</p>
              <button className="scan-btn" onClick={loadRisks}>
                Retry Loading Risks
              </button>
            </section>
          )}

          {!loadingRisks && !riskError && (
            <section className="panel risk-table">
              <h2>Risk Register</h2>
              <p>Overview of identified organizational risks.</p>

              <table>
                <thead>
                  <tr>
                    <th>Risk ID</th>
                    <th>Risk Name</th>
                    <th>Category</th>
                    <th>Likelihood</th>
                    <th>Impact</th>
                    <th>Score</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {risks.map(risk => (
                    <tr key={risk.id}>
                      <td>{risk.id}</td>
                      <td>
                        <strong>{risk.name}</strong>
                        <div className="risk-description">
                          {risk.description}
                        </div>
                      </td>
                      <td>{risk.category}</td>
                      <td>{risk.likelihood}/5</td>
                      <td>{risk.impact}/5</td>
                      <td>
                        <strong className="score-number">{risk.score}</strong>
                      </td>
                      <td>
                        <span className={`risk-${risk.severity.toLowerCase()}`}>
                          {risk.severity}
                        </span>
                      </td>
                      <td>{risk.status}</td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="action-btn view-btn"
                            onClick={() => openRiskModal(risk, 'view')}
                          >
                            View
                          </button>

                          <button
                            className="action-btn edit-btn"
                            onClick={() => openRiskModal(risk, 'edit')}
                          >
                            Edit
                          </button>

                          <button
                            className="action-btn delete-btn"
                            onClick={() => handleDeleteRisk(risk)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {risks.length === 0 && (
                <p className="empty-message">
                  No risks found. Add a new risk to get started.
                </p>
              )}
            </section>
          )}
        </>
      )
    }

    if (activePage === 'Compliance') return renderCompliance()
    if (activePage === 'Security Checks') return renderSecurityChecks()
    if (activePage === 'Reports') return renderReports()

    return null
  }

  // =====================================
  // MAIN APPLICATION LAYOUT
  // =====================================

  return (
    <div className="app">
      <aside className="sidebar">
        <h2 className="logo">🛡 GRC ENGINE</h2>

        <p className="menu-title">MAIN MENU</p>

        <nav>
          {menuItems.map(item => (
            <a
              key={item}
              href="#"
              className={activePage === item ? 'active' : ''}
              onClick={event => {
                event.preventDefault()
                setActivePage(item)
                setShowRiskForm(false)
                setShowComplianceForm(false)
                closeRiskModal()
              }}
            >
              {item}
            </a>
          ))}
        </nav>

        <div className="profile">
          <div className="avatar">A</div>
          <div>
            <strong>Admin User</strong>
            <p>Administrator</p>
          </div>
        </div>
      </aside>

      <main className="main">
        {renderContent()}

        {/* VIEW AND EDIT RISK POPUP */}
        {selectedRisk && (
          <div
            className="modal-overlay"
            onClick={closeRiskModal}
          >
            <div
              className="risk-modal"
              onClick={event => event.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <h2>
                    {modalMode === 'view' ? 'Risk Details' : 'Edit Risk'}
                  </h2>
                  <p>Risk ID: {selectedRisk.id}</p>
                </div>

                <button
                  className="modal-close"
                  onClick={closeRiskModal}
                  aria-label="Close popup"
                >
                  ×
                </button>
              </div>

              {modalMode === 'view' ? (
                <div className="risk-details">
                  <div className="detail-item">
                    <span>Risk Title</span>
                    <strong>{selectedRisk.name}</strong>
                  </div>

                  <div className="detail-item">
                    <span>Category</span>
                    <strong>{selectedRisk.category}</strong>
                  </div>

                  <div className="detail-item">
                    <span>Likelihood</span>
                    <strong>{selectedRisk.likelihood} / 5</strong>
                  </div>

                  <div className="detail-item">
                    <span>Impact</span>
                    <strong>{selectedRisk.impact} / 5</strong>
                  </div>

                  <div className="detail-item">
                    <span>Risk Score</span>
                    <strong className="score-number">
                      {selectedRisk.score} / 25
                    </strong>
                  </div>

                  <div className="detail-item">
                    <span>Severity</span>
                    <strong className={`risk-${selectedRisk.severity.toLowerCase()}`}>
                      {selectedRisk.severity}
                    </strong>
                  </div>

                  <div className="detail-item">
                    <span>Status</span>
                    <strong>{selectedRisk.status}</strong>
                  </div>

                  <div className="detail-item full-detail">
                    <span>Description</span>
                    <p>{selectedRisk.description}</p>
                  </div>

                  <div className="modal-actions">
                    <button
                      className="scan-btn"
                      onClick={() => setModalMode('edit')}
                    >
                      Edit Risk
                    </button>

                    <button
                      className="cancel-btn"
                      onClick={closeRiskModal}
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleUpdateRisk} className="edit-risk-form">
                  <div className="form-group">
                    <label>Risk Title</label>
                    <input
                      type="text"
                      name="name"
                      defaultValue={selectedRisk.name}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Category</label>
                    <select
                      name="category"
                      defaultValue={selectedRisk.category}
                      required
                    >
                      <option value="Security">Security</option>
                      <option value="Access Control">Access Control</option>
                      <option value="Technology">Technology</option>
                      <option value="Operations">Operations</option>
                      <option value="Compliance">Compliance</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      name="description"
                      rows="3"
                      defaultValue={selectedRisk.description}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Likelihood (1–5)</label>
                    <select
                      name="likelihood"
                      defaultValue={String(selectedRisk.likelihood)}
                      required
                    >
                      {renderScoreOptions()}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Impact (1–5)</label>
                    <select
                      name="impact"
                      defaultValue={String(selectedRisk.impact)}
                      required
                    >
                      {renderScoreOptions()}
                    </select>
                  </div>

                  <div className="score-help">
                    <strong>Automatic risk calculation</strong>
                    <span>Risk Score = Likelihood × Impact</span>
                    <span>Severity updates when you save.</span>
                  </div>

                  <div className="form-group">
                    <label>Status</label>
                    <select
                      name="status"
                      defaultValue={selectedRisk.status}
                      required
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>

                  <div className="modal-actions">
                    <button type="submit" className="scan-btn">
                      Save Changes
                    </button>

                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={closeRiskModal}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default App