import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useNavigate } from "react-router-dom";
import Navbar from "../../../components/Navbar";
import "./SubdevHome.css";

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

export default function SubdevHome() {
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
    navigate(`/subdev/transaction-detail/${transactionId}`);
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
        <div className="subdev-home-container">
          <div className="subdev-home-loading">Loading...</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="subdev-home-container">
        <div className="subdev-home-header">
          <h1>Subject Development Dashboard</h1>
          <p className="subdev-home-subtitle">
            Welcome back, {user?.name || "Subject Development"}
          </p>
        </div>

        {error && (
          <div className="subdev-home-alert subdev-home-alert-error">
            {error}
          </div>
        )}

        <div className="subdev-home-controls">
          <div className="subdev-home-toggle">
            <label className="subdev-home-toggle-label">
              <input
                type="checkbox"
                checked={showFinished}
                onChange={(e) => setShowFinished(e.target.checked)}
                className="subdev-home-toggle-input"
              />
              <span className="subdev-home-toggle-text">
                Show Finished Schedules
              </span>
            </label>
          </div>
        </div>

        {schedules.length === 0 ? (
          <div className="subdev-home-empty">
            <div className="subdev-home-empty-icon">📅</div>
            <h3>No Proctoring Schedules</h3>
            <p>
              {showFinished
                ? "You have no proctoring schedules."
                : "You have no unfinished proctoring schedules."}
            </p>
          </div>
        ) : (
          <div className="subdev-home-table-container">
            <table className="subdev-home-table">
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
                    className={`subdev-home-table-row ${
                      schedule.is_finished
                        ? "subdev-home-row-finished"
                        : "subdev-home-row-unfinished"
                    }`}
                  >
                    <td className="subdev-home-cell-code">
                      {schedule.subject_code}
                    </td>
                    <td className="subdev-home-cell-name">
                      {schedule.subject_name}
                    </td>
                    <td>{schedule.room_number}</td>
                    <td>{schedule.campus}</td>
                    <td>{formatDate(schedule.exam_date)}</td>
                    <td>
                      {formatTime(schedule.start_time)} -{" "}
                      {formatTime(schedule.end_time)}
                    </td>
                    <td className="subdev-home-cell-type">
                      {schedule.schedule_type}
                    </td>
                    <td>
                      <span
                        className={`subdev-home-status-badge ${
                          schedule.is_finished
                            ? "subdev-home-status-finished"
                            : "subdev-home-status-unfinished"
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
