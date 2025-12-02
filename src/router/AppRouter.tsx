import { BrowserRouter, Routes, Route } from "react-router-dom";

import LoginPage from "../pages/Login";
import StudentHome from "../pages/Student/Home";
import AssistantHome from "../pages/Assistant/Home";
import CoordinatorHome from "../pages/Coordinator/Home";
import StudentSchedule from "../pages/Coordinator/StudentScheduler";
import AssistantScheduler from "../pages/Coordinator/AssistantScheduler";
import SubdevHome from "../pages/SubjectDevelopment/Home";
import ProtectedRoute from "./ProtectedRoute";
import RoleGuard from "./RoleGuard";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />

        <Route
          path="/student/home"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Student"]}>
                <StudentHome />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/assistant/home"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Assistant"]}>
                <AssistantHome />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator/home"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator"]}>
                <CoordinatorHome />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator/studentscheduler"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator"]}>
                <StudentSchedule />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator/assistantscheduler"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator"]}>
                <AssistantScheduler />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/subjectdevelopment/home"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Subject Development"]}>
                <SubdevHome />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}