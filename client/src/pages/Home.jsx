import { Link } from "react-router-dom";
import "../index.css";
import Navbar from "../components/Navbar";
function Home() {
  return (
    <div className="home-page">
      <Navbar />
      <div className="home-content">
        <h1>Get your resume matched with any job description</h1>

        <p>
          Upload your resume and paste the job description. Resume Scanner AI
          will rate your resume, highlight weak areas, and suggest improvements
          to increase your chances of getting shortlisted.
        </p>

        <div>
          <Link to="/guest">Get Started Without Login</Link>
        </div>
      </div>
    </div>
  );
}

export default Home;
