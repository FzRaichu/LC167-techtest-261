import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useNavigate } from "react-router-dom";
import Navbar from "../../../components/Navbar";
import "./CoordinatorHome.css";

type ProctoringSchedule = {
  id: number;
  assistant_initial: string;
  transaction_id: number;
  exam_date: string;
  start_time: string;
  end_time: string;
  subject_code: string;
  subject_name: string;
  room_number: string;
  campus: string;
  schedule_type: string;
  is_finished: boolean;
};

export default function CoordinatorHome() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [schedules, setSchedules] = useState<ProctoringSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFinished, setShowFinished] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (user) {
      loadSchedules();
    }
  }, [showFinished, user]);

  const loadData = async () => {
    try {
      setLoading(true);
      const currentUser: any = await invoke("get_current_user");
      setUser(currentUser);
    } catch (err: any) {
      console.error("Error loading user:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const loadSchedules = async () => {
    try {
      setError(null);
      const result = await invoke<ProctoringSchedule[]>("get_proctoring_schedules", {
        userInitial: user.initial,
        includeFinished: showFinished,
      });
      setSchedules(result);
    } catch (err: any) {
      console.error("Error loading schedules:", err);
      setError(err.toString());
    }
  };

  const handleRowClick = (transactionId: number) => {
    navigate(`/coordinator/transaction-detail/${transactionId}`);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (timeString: string) => {
    return timeString.substring(0, 5);
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="coordinator-home-container">
          <div className="coordinator-home-loading">Loading...</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="coordinator-home-container">
        <div className="coordinator-home-header">
          <h1>Coordinator Dashboard</h1>
          <p className="coordinator-home-subtitle">
            Welcome back, {user?.name || "Coordinator"}
          </p>
        </div>

        {error && (
          <div className="coordinator-home-alert coordinator-home-alert-error">
            {error}
          </div>
        )}

        <div className="coordinator-home-controls">
          <div className="coordinator-home-toggle">
            <label className="coordinator-home-toggle-label">
              <input
                type="checkbox"
                checked={showFinished}
                onChange={(e) => setShowFinished(e.target.checked)}
                className="coordinator-home-toggle-input"
              />
              <span className="coordinator-home-toggle-text">
                Show Finished Schedules
              </span>
            </label>
          </div>
        </div>

        {schedules.length === 0 ? (
          <div className="coordinator-home-empty">
            <div className="coordinator-home-empty-icon">📅</div>
            <h3>No Proctoring Schedules</h3>
            <p>
              {showFinished
                ? "You have no proctoring schedules."
                : "You have no unfinished proctoring schedules."}
            </p>
          </div>
        ) : (
          <div className="coordinator-home-table-container">
            <table className="coordinator-home-table">
              <thead>
                <tr>
                  <th>Subject Code</th>
                  <th>Subject Name</th>
                  <th>Room</th>
                  <th>Campus</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {schedules.map((schedule) => (
                  <tr
                    key={schedule.id}
                    onClick={() => handleRowClick(schedule.transaction_id)}
                    className={`coordinator-home-table-row ${
                      schedule.is_finished
                        ? "coordinator-home-row-finished"
                        : "coordinator-home-row-unfinished"
                    }`}
                  >
                    <td className="coordinator-home-cell-code">
                      {schedule.subject_code}
                    </td>
                    <td className="coordinator-home-cell-name">
                      {schedule.subject_name}
                    </td>
                    <td>{schedule.room_number}</td>
                    <td>{schedule.campus}</td>
                    <td>{formatDate(schedule.exam_date)}</td>
                    <td>
                      {formatTime(schedule.start_time)} -{" "}
                      {formatTime(schedule.end_time)}
                    </td>
                    <td className="coordinator-home-cell-type">
                      {schedule.schedule_type}
                    </td>
                    <td>
                      <span
                        className={`coordinator-home-status-badge ${
                          schedule.is_finished
                            ? "coordinator-home-status-finished"
                            : "coordinator-home-status-unfinished"
                        }`}
                      >
                        {schedule.is_finished ? "Finished" : "Unfinished"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
