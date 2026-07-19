import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

function DashboardNavbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  const userName = localStorage.getItem("userName") || "User";
  const firstInitial = userName.trim().charAt(0).toUpperCase() || "U";

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    const handleEscapeKey = (event) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscapeKey);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, []);

  const handleChangePassword = () => {
    setIsMenuOpen(false);
    navigate("/change-password");
  };

  const handleLogout = () => {
    localStorage.clear();
    setIsMenuOpen(false);
    navigate("/login");
  };

  return (
    <nav className="dashboard-navbar">
      <h2>Resume Scanner AI</h2>

      <div className="user-menu" ref={menuRef}>
        <button
          type="button"
          onClick={() => setIsMenuOpen((currentValue) => !currentValue)}
          aria-expanded={isMenuOpen}
          aria-label={`${userName} account menu`}
        >
          {firstInitial}
        </button>

        {isMenuOpen && (
          <div className="user-dropdown">
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                navigate("/profile");
              }}
            >
              Profile
            </button>

            <button type="button" onClick={handleChangePassword}>
              Change Password
            </button>

            <button type="button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

export default DashboardNavbar;
