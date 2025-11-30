import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

import LoginPage from "../pages/Login";
import StudentHome from "../pages/Student/Home";
import AssistantHome from "../pages/Assistant/Home";
import CoordinatorHome from "../pages/Coordinator/Home";
import SubdevHome from "../pages/SubjectDevelopment/Home";

function AppContent() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const user: any = await invoke("get_current_user");
        if (user) {
          // Redirect based on role if user is logged in
          if (user.role === "Student") navigate("/student/home");
          else if (user.role === "Exam Coordinator") navigate("/coordinator/home");
          else if (user.role === "Assistant") navigate("/assistant/home");
          else if (user.role === "Subject Development") navigate("/subdev/home");
        }
      } catch (err) {
        console.error("Error checking session:", err);
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, [navigate]);

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />

      <Route path="/student/home" element={<StudentHome />} />
      <Route path="/assistant/home" element={<AssistantHome />} />
      <Route path="/coordinator/home" element={<CoordinatorHome />} />
      <Route path="/subdev/home" element={<SubdevHome />} />
    </Routes>
  );
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}