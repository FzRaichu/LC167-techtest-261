import { BrowserRouter, Routes, Route } from "react-router-dom";

import LoginPage from "../pages/Login";
import StudentHome from "../pages/Student/Home";
import AssistantHome from "../pages/Assistant/Home";
import AssistantTransactionDetail from "../pages/Assistant/TransactionDetail";
import CoordinatorHome from "../pages/Coordinator/Home";
import StudentSchedule from "../pages/Coordinator/StudentScheduler";
import AssistantScheduler from "../pages/Coordinator/AssistantScheduler";
import CoordinatorTransactionDetail from "../pages/Coordinator/TransactionDetail";
import CoordinatorViewTransaction from "../pages/Coordinator/ViewTransaction";
import CoordinatorViewSchedule from "../pages/Coordinator/ViewSchedule";
import CoordinatorSubjectManagement from "../pages/Coordinator/SubjectManagement";
import CoordinatorUserManagement from "../pages/Coordinator/UserManagement";
import CoordinatorRoomManagement from "../pages/Coordinator/RoomManagement";
import CoordinatorReportManagement from "../pages/Coordinator/ReportManagement";
import CoordinatorReportManagementDetails from "../pages/Coordinator/ReportManagementDetails";
import SubdevHome from "../pages/SubjectDevelopment/Home";
import SubdevTransactionDetail from "../pages/SubjectDevelopment/TransactionDetail";
import SubdevViewTransaction from "../pages/SubjectDevelopment/ViewTransaction";
import SubdevSubjectManagement from "../pages/SubjectDevelopment/SubjectManagement";
import SubdevReportManagement from "../pages/SubjectDevelopment/ReportManagement";
import SubdevReportManagementDetails from "../pages/SubjectDevelopment/ReportManagementDetails";
import Profile from "../pages/Profile";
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
          path="/student/profile"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Student"]}>
                <Profile />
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
          path="/assistant/transaction-detail/:id"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Assistant"]}>
                <AssistantTransactionDetail />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/assistant/profile"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Assistant"]}>
                <Profile />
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
          path="/coordinator/transaction-detail/:id"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator"]}>
                <CoordinatorTransactionDetail />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator/view-transaction"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator"]}>
                <CoordinatorViewTransaction />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator/view-schedule"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator"]}>
                <CoordinatorViewSchedule />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator/subject-management"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator", "Subject Development"]}>
                <CoordinatorSubjectManagement />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator/user-management"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator"]}>
                <CoordinatorUserManagement />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator/room-management"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator"]}>
                <CoordinatorRoomManagement />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator/report-management"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator"]}>
                <CoordinatorReportManagement />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator/report-detail/:id"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator"]}>
                <CoordinatorReportManagementDetails />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator/profile"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator"]}>
                <Profile />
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

        <Route
          path="/subjectdevelopment/transaction-detail/:id"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Subject Development"]}>
                <SubdevTransactionDetail />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/subjectdevelopment/view-transaction"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Subject Development"]}>
                <SubdevViewTransaction />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/subjectdevelopment/subject-management"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Exam Coordinator", "Subject Development"]}>
                <SubdevSubjectManagement />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/subjectdevelopment/report-management"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Subject Development"]}>
                <SubdevReportManagement />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/subjectdevelopment/report-detail/:id"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Subject Development"]}>
                <SubdevReportManagementDetails />
              </RoleGuard>
            </ProtectedRoute>
          }
        />

        <Route
          path="/subjectdevelopment/profile"
          element={
            <ProtectedRoute>
              <RoleGuard allowedRoles={["Subject Development"]}>
                <Profile />
              </RoleGuard>
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}