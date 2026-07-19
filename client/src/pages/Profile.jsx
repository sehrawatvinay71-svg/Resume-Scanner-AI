import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardNavbar from "../components/DashboardNavbar";
import "../styles/Profile.css";

function Profile() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("authToken");

    if (!token) {
      localStorage.clear();
      navigate("/login");
      return;
    }

    let isCancelled = false;

    async function loadProfile() {
      setIsLoading(true);
      setMessage("");

      try {
        const response = await fetch("http://localhost:3010/api/profile", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (response.status === 401) {
          localStorage.clear();
          navigate("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Unable to load profile");
        }

        if (!isCancelled) {
          setName(data.profile.name || "");
          setEmail(data.profile.email || "");
        }
      } catch (error) {
        if (!isCancelled) {
          setMessage(error.message || "Unable to load profile");
          setMessageType("error");
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      isCancelled = true;
    };
  }, [navigate]);

  const handleProfileUpdate = async (event) => {
    event.preventDefault();

    const token = localStorage.getItem("authToken");

    if (!token) {
      localStorage.clear();
      navigate("/login");
      return;
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedName.length < 2) {
      setMessage("Name must contain at least 2 characters");
      setMessageType("error");
      return;
    }

    setMessage("");
    setMessageType("");
    setIsSaving(true);

    try {
      const response = await fetch("http://localhost:3010/api/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: normalizedName,
          email: normalizedEmail,
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        localStorage.clear();
        navigate("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to update profile");
      }

      setName(data.profile.name);
      setEmail(data.profile.email);
      localStorage.setItem("userName", data.profile.name);

      setMessage(data.message || "Profile updated successfully");
      setMessageType("success");
    } catch (error) {
      setMessage(error.message || "Unable to update profile");
      setMessageType("error");
    } finally {
      setIsSaving(false);
    }
  };

  const profileInitial = name.trim().charAt(0).toUpperCase() || "U";

  if (isLoading) {
    return (
      <>
        <DashboardNavbar />

        <main className="profile-page">
          <p className="profile-loading">Loading profile...</p>
        </main>
      </>
    );
  }

  return (
    <>
      <DashboardNavbar />

      <main className="profile-page">
        <section className="profile-card">
          <button
            type="button"
            className="profile-back-button"
            onClick={() => navigate("/dashboard")}
          >
            ← Back to Dashboard
          </button>

          <div className="profile-heading">
            <div className="profile-avatar">{profileInitial}</div>

            <div>
              <p className="profile-label">Account settings</p>
              <h1>Your Profile</h1>
              <p>Update the name and email connected to your account.</p>
            </div>
          </div>

          <form onSubmit={handleProfileUpdate}>
            <label htmlFor="profileName">Full name</label>

            <input
              id="profileName"
              type="text"
              maxLength="100"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />

            <label htmlFor="profileEmail">Email address</label>

            <input
              id="profileEmail"
              type="email"
              maxLength="254"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <button type="submit" disabled={isSaving}>
              {isSaving ? "Saving Profile..." : "Save Profile"}
            </button>

            <button
              type="button"
              className="profile-password-button"
              onClick={() => navigate("/change-password")}
            >
              Change Password
            </button>

            {message && (
              <p className={`profile-message ${messageType}`} role="status">
                {message}
              </p>
            )}
          </form>
        </section>
      </main>
    </>
  );
}

export default Profile;
