import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardNavbar from "../components/DashboardNavbar";
import Navbar from "../components/Navbar";
import "../styles/Dashboard.css";

async function fetchScanHistory(token) {
  const response = await fetch("http://localhost:3010/api/scans", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.message || "Unable to load scan history");
  return Array.isArray(data.scans) ? data.scans : [];
}

function Dashboard({ guestMode = false }) {
  const navigate = useNavigate();
  const [resume, setResume] = useState(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [savedScanId, setSavedScanId] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const userName = localStorage.getItem("userName") || "User";
  useEffect(() => {
    if (guestMode) {
      setIsHistoryLoading(false);
      return;
    }

    const isLoggedIn = localStorage.getItem("isLoggedIn");

    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    const token = localStorage.getItem("authToken");

    if (!token) {
      localStorage.clear();
      navigate("/login");
      return;
    }

    setIsHistoryLoading(true);
    setHistoryError("");

    fetchScanHistory(token)
      .then((scans) => setScanHistory(scans))
      .catch((error) =>
        setHistoryError(error.message || "Unable to load scan history"),
      )
      .finally(() => setIsHistoryLoading(false));
  }, [guestMode, navigate]);

  const handleAnalyze = async (event) => {
    event.preventDefault();
    if (!resume || !jobTitle.trim() || !jobDescription.trim())
      return setAnalysisError(
        "Resume, job title and job description are required",
      );
    setAnalysisError("");
    setAnalysisResult(null);
    setSaveMessage("");
    setSavedScanId(null);
    setIsAnalyzing(true);
    const formData = new FormData();
    formData.append("resume", resume);
    formData.append("jobTitle", jobTitle.trim());
    formData.append("jobDescription", jobDescription.trim());
    try {
      const response = await fetch("http://localhost:3010/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Resume analysis failed");
      }

      setAnalysisResult(data);
    } catch (error) {
      setAnalysisError(error.message || "Unable to analyze resume");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveResult = async () => {
    if (!analysisResult?.suggestions) {
      setSaveMessage("Generate suggestions before saving the result");
      return;
    }
    if (savedScanId) {
      setSaveMessage("This result is already saved");
      return;
    }
    const token = localStorage.getItem("authToken");
    if (!token) {
      localStorage.clear();
      navigate("/login");
      return;
    }
    setSaveMessage("");
    setIsSaving(true);
    try {
      const response = await fetch("http://localhost:3010/api/scans", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jobTitle: jobTitle.trim(),
          jobDescription: jobDescription.trim(),
          score: analysisResult.score,
          suggestions: analysisResult.suggestions,
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "Unable to save result");
      setSavedScanId(data.scanId);
      setSaveMessage(data.message || "Result saved successfully");
      const updatedHistory = await fetchScanHistory(token);
      setScanHistory(updatedHistory);
    } catch (error) {
      setSaveMessage(error.message || "Unable to save result");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      {guestMode ? <Navbar /> : <DashboardNavbar />}

      <main className="dashboard-page">
        <section className="dashboard-hero">
          <h1>
            {guestMode ? "Check Your Resume Match" : `Welcome, ${userName}`}
          </h1>
          <p>
            {guestMode
              ? "Upload your resume and job description to check your match score without creating an account."
              : "Upload a new resume, add a job description or review feedback from your previous scans."}
          </p>
        </section>
        <section
          className={`dashboard-grid ${guestMode ? "guest-dashboard-grid" : ""}`}
        >
          <div className="dashboard-card">
            <h2>Scan a New Resume</h2>
            <p>
              Upload your resume and add a job description to get improvement
              suggestions.
            </p>

            <form className="scan-form" onSubmit={handleAnalyze}>
              <input
                type="text"
                placeholder="Enter job title"
                value={jobTitle}
                onChange={(event) => setJobTitle(event.target.value)}
                required
              />
              <input
                type="file"
                accept=".pdf,.docx"
                onChange={(event) => setResume(event.target.files?.[0] || null)}
                required
              />

              <textarea
                placeholder="Paste the job description here..."
                rows="8"
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                required
              ></textarea>

              <button type="submit" disabled={isAnalyzing}>
                {isAnalyzing ? "Analyzing..." : "Get Suggestions"}
              </button>
              {analysisError && (
                <p className="analysis-error" role="alert">
                  {analysisError}
                </p>
              )}
              {analysisResult?.model_input && (
                <div className="analysis-result">
                  <h3>Match Score: {analysisResult.score}%</h3>
                  {analysisResult.suggestions?.skills_to_focus_on?.length >
                    0 && (
                    <div>
                      <h3>Skills to Focus On</h3>
                      {analysisResult.suggestions.skills_to_focus_on.map(
                        (item, index) => (
                          <p key={index}>
                            <strong>{item.skill}</strong> ({item.priority}):{" "}
                            {item.why_needed}
                            <br />
                            How to demonstrate: {item.how_to_demonstrate}
                          </p>
                        ),
                      )}
                    </div>
                  )}
                  {analysisResult.suggestions
                    ?.projects_to_make_strong_impression?.length > 0 && (
                    <div>
                      <h3>Projects to Make a Strong Impression</h3>
                      {analysisResult.suggestions.projects_to_make_strong_impression.map(
                        (project, index) => (
                          <div key={index}>
                            <h4>{project.title}</h4>
                            <p>{project.goal}</p>
                            <p>
                              <strong>Key features:</strong>{" "}
                              {project.key_features?.join(", ")}
                            </p>
                            <p>
                              <strong>Technology stack:</strong>{" "}
                              {project.technology_stack?.join(", ")}
                            </p>
                            <p>
                              <strong>Skills proven:</strong>{" "}
                              {project.skills_proven?.join(", ")}
                            </p>
                            <p>
                              <strong>Why it impresses:</strong>{" "}
                              {project.why_it_impresses}
                            </p>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    hidden={guestMode}
                    className="save-result-button"
                    onClick={handleSaveResult}
                    disabled={isSaving || Boolean(savedScanId)}
                  >
                    {savedScanId
                      ? "Result Saved"
                      : isSaving
                        ? "Saving..."
                        : "Save Result"}
                  </button>
                  {saveMessage && (
                    <p className="save-result-message" role="status">
                      {saveMessage}
                    </p>
                  )}
                </div>
              )}
            </form>
          </div>
          <div className="dashboard-card" hidden={guestMode}>
            <h2>Previous Resume Feedback</h2>
            <p>Your past resume scans and feedback will appear here.</p>

            <div className="feedback-list">
              {isHistoryLoading && (
                <p className="history-loading">Loading saved results...</p>
              )}
              {!isHistoryLoading && historyError && (
                <p className="history-error" role="alert">
                  {historyError}
                </p>
              )}
              {!isHistoryLoading &&
                !historyError &&
                scanHistory.length === 0 && (
                  <p className="history-empty">
                    No saved results yet. Analyze a resume and choose Save
                    Result.
                  </p>
                )}
              {!isHistoryLoading &&
                !historyError &&
                scanHistory.map((scan) => (
                  <div className="feedback-item" key={scan._id}>
                    <h3>{scan.jobTitle}</h3>
                    <p>Score: {scan.score}%</p>
                    <p className="application-status">
                      Status:{" "}
                      {(scan.applicationStatus || "saved").replaceAll("_", " ")}
                    </p>
                    <p className="scan-date">
                      Saved: {new Date(scan.createdAt).toLocaleDateString()}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(`/scans/${scan._id}`)}
                    >
                      View / Update Application
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

export default Dashboard;
