import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardNavbar from "../components/DashboardNavbar";
import "../styles/ScanDetails.css";

function ScanDetails() {
  const { scanId } = useParams();
  const navigate = useNavigate();

  const [scan, setScan] = useState(null);
  const [applicationStatus, setApplicationStatus] = useState("saved");
  const [employerResponse, setEmployerResponse] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("authToken");

    if (!token) {
      localStorage.clear();
      navigate("/login");
      return;
    }

    let isCancelled = false;

    async function loadScanDetails() {
      setIsLoading(true);
      setMessage("");

      try {
        const response = await fetch(
          `http://localhost:3010/api/scans/${scanId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await response.json();

        if (response.status === 401) {
          localStorage.clear();
          navigate("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Unable to load saved result");
        }

        if (!isCancelled) {
          setScan(data.scan);
          setApplicationStatus(data.scan.applicationStatus || "saved");
          setEmployerResponse(data.scan.employerResponse || "");
        }
      } catch (error) {
        if (!isCancelled) {
          setMessage(error.message || "Unable to load saved result");
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadScanDetails();

    return () => {
      isCancelled = true;
    };
  }, [navigate, scanId]);

  const handleUpdateApplication = async (event) => {
    event.preventDefault();

    const token = localStorage.getItem("authToken");

    if (!token) {
      localStorage.clear();
      navigate("/login");
      return;
    }

    setMessage("");
    setIsSaving(true);

    try {
      const response = await fetch(
        `http://localhost:3010/api/scans/${scanId}/application`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            applicationStatus,
            employerResponse,
          }),
        },
      );

      const data = await response.json();

      if (response.status === 401) {
        localStorage.clear();
        navigate("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to update application");
      }

      setScan((currentScan) => ({
        ...currentScan,
        applicationStatus: data.applicationStatus,
        employerResponse: data.employerResponse,
        feedback: null,
      }));

      setMessage(data.message || "Application details updated successfully");
    } catch (error) {
      setMessage(error.message || "Unable to update application");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <>
        <DashboardNavbar />
        <main className="scan-details-page">
          <p className="scan-details-loading">Loading saved result...</p>
        </main>
      </>
    );
  }

  if (!scan) {
    return (
      <>
        <DashboardNavbar />
        <main className="scan-details-page">
          <section className="scan-details-card">
            <p className="scan-details-error">
              {message || "Saved result not found"}
            </p>
            <button type="button" onClick={() => navigate("/dashboard")}>
              Back to Dashboard
            </button>
          </section>
        </main>
      </>
    );
  }

  const skillsToFocus = scan.suggestions?.skills_to_focus_on || [];

  const projects = scan.suggestions?.projects_to_make_strong_impression || [];

  return (
    <>
      <DashboardNavbar />

      <main className="scan-details-page">
        <section className="scan-details-card">
          <button
            type="button"
            className="scan-details-back"
            onClick={() => navigate("/dashboard")}
          >
            ← Back to Dashboard
          </button>

          <header className="scan-details-header">
            <div>
              <p className="scan-details-label">Saved Resume Analysis</p>
              <h1>{scan.jobTitle}</h1>
              <p>Saved on {new Date(scan.createdAt).toLocaleDateString()}</p>
            </div>

            <div className="saved-score">
              <strong>{scan.score}%</strong>
              <span>Match Score</span>
            </div>
          </header>

          <details className="job-description-details">
            <summary>View saved job description</summary>
            <p>{scan.jobDescription}</p>
          </details>

          <section className="saved-suggestions-section">
            <h2>Skills to Focus On</h2>

            <div className="saved-skills-grid">
              {skillsToFocus.map((item, index) => (
                <article className="saved-skill-card" key={index}>
                  <h3>{item.skill}</h3>
                  <p className="skill-priority">Priority: {item.priority}</p>
                  <p>{item.why_needed}</p>
                  <p>
                    <strong>How to demonstrate:</strong>{" "}
                    {item.how_to_demonstrate}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section className="saved-suggestions-section">
            <h2>Projects to Make a Strong Impression</h2>

            <div className="saved-projects-list">
              {projects.map((project, index) => (
                <article className="saved-project-card" key={index}>
                  <h3>{project.title}</h3>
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
                </article>
              ))}
            </div>
          </section>

          <section className="application-update-section">
            <h2>Update Application Outcome</h2>
            <p>
              After applying, update the current status and paste any response
              received from the company.
            </p>

            <form onSubmit={handleUpdateApplication}>
              <label htmlFor="applicationStatus">Application status</label>

              <select
                id="applicationStatus"
                value={applicationStatus}
                onChange={(event) => setApplicationStatus(event.target.value)}
              >
                <option value="saved">Saved</option>
                <option value="applied">Applied</option>
                <option value="no_response">No response</option>
                <option value="interview">Interview</option>
                <option value="rejected">Rejected</option>
                <option value="offer">Offer</option>
              </select>

              <label htmlFor="employerResponse">Employer response</label>

              <textarea
                id="employerResponse"
                rows="8"
                maxLength="10000"
                placeholder="Paste the recruiter or company response here..."
                value={employerResponse}
                onChange={(event) => setEmployerResponse(event.target.value)}
              />

              <button type="submit" disabled={isSaving}>
                {isSaving ? "Saving Application..." : "Save Application Update"}
              </button>

              {message && (
                <p className="application-update-message" role="status">
                  {message}
                </p>
              )}
            </form>
          </section>
        </section>
      </main>
    </>
  );
}

export default ScanDetails;
