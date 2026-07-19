import { useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardNavbar from "../components/DashboardNavbar";
import "../styles/ChangePassword.css";

function ChangePassword() {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    if (newPassword !== confirmPassword) {
      setMessage("New password and confirmation do not match");
      return;
    }
    if (newPassword.length < 8) {
      setMessage("New password must contain at least 8 characters");
      return;
    }
    if (currentPassword === newPassword) {
      setMessage("New password must be different from current password");
      return;
    }
    const token = localStorage.getItem("authToken");
    if (!token) {
      localStorage.clear();
      navigate("/login");
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await fetch(
        "http://localhost:3010/api/change-password",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "Unable to change password");
      localStorage.clear();
      navigate("/login", {
        state: {
          message:
            "Password changed successfully. Please log in with your new password.",
        },
      });
    } catch (error) {
      setMessage(error.message || "Unable to change password");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <DashboardNavbar />
      <main className="change-password-page">
        <section className="change-password-card">
          <h1>Change Password</h1>
          <p>Enter your current password and choose a secure new password.</p>
          <form onSubmit={handleSubmit}>
            <label htmlFor="currentPassword">Current password</label>
            <input
              id="currentPassword"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
            <label htmlFor="newPassword">New password</label>
            <input
              id="newPassword"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              minLength="8"
              autoComplete="new-password"
              required
            />
            <label htmlFor="confirmPassword">Confirm new password</label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              minLength="8"
              autoComplete="new-password"
              required
            />
            <button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Changing Password..." : "Change Password"}
            </button>
            {message && (
              <p className="change-password-message" role="alert">
                {message}
              </p>
            )}
            <button
              type="button"
              className="back-button"
              onClick={() => navigate("/dashboard")}
            >
              Back to Dashboard
            </button>
          </form>
        </section>
      </main>
    </>
  );
}

export default ChangePassword;
