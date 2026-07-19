import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ChangePassword from "./pages/ChangePassword";
import ScanDetails from "./pages/ScanDetails";
import Profile from "./pages/Profile";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/guest" element={<Dashboard guestMode />} />
      <Route path="/change-password" element={<ChangePassword />} />
      <Route path="/scans/:scanId" element={<ScanDetails />} />
      <Route path="/profile" element={<Profile />} />
    </Routes>
  );
}

export default App;
