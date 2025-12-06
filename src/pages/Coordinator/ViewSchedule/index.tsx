import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import Navbar from "../../../components/Navbar";
import "./ViewSchedule.css";

type AssistantScheduleView = {
  assistant_initial: string;
  generation: string;
  subject_code: string;
  subject_name: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  shift: number;
  transaction_id: number;
  room_number: string;
  campus: string;
  status: string;
};

type StudentScheduleView = {
  nim: string;
  subject_code: string;
  subject_name: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  shift: number;
  transaction_id: number;
  room_number: string;
  campus: string;
  status: string;
};

export default function CoordinatorViewSchedule() {
  const [activeTab, setActiveTab] = useState<"assistant" | "student">("assistant");
  
  const [assistantSchedules, setAssistantSchedules] = useState<AssistantScheduleView[]>([]);
  const [generationFilter, setGenerationFilter] = useState("");
  const [initialSearch, setInitialSearch] = useState("");
  const [availableGenerations, setAvailableGenerations] = useState<string[]>([]);

  const [studentSchedules, setStudentSchedules] = useState<StudentScheduleView[]>([]);
  const [nimSearch, setNimSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tooltipData, setTooltipData] = useState<{
    visible: boolean;
    x: number;
    y: number;
    data: {
      transaction_id: number;
      exam_date: string;
      start_time: string;
      end_time: string;
      shifts: number[];
      subject_code: string;
      subject_name: string;
      room_number: string;
      campus: string;
      status: string;
    } | null;
  }>({ visible: false, x: 0, y: 0, data: null });

  useEffect(() => {
    if (activeTab === "assistant") {
      loadAssistantSchedules();
    } else {
      loadStudentSchedules();
    }
  }, [activeTab]);

  const loadAssistantSchedules = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await invoke<AssistantScheduleView[]>("get_assistant_schedules");

      setAssistantSchedules(result);

      const generations = Array.from(
        new Set(result.map((a) => a.generation).filter(g => g))
      ).sort();
      setAvailableGenerations(generations);
    } catch (err: any) {
      console.error("Error loading assistant schedules:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const loadStudentSchedules = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await invoke<StudentScheduleView[]>("get_student_schedules");

      setStudentSchedules(result);
    } catch (err: any) {
      console.error("Error loading student schedules:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => {
    if (activeTab === "assistant") {
      setGenerationFilter("");
      setInitialSearch("");
    } else {
      setNimSearch("");
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case "scheduled":
        return "status-scheduled";
      case "ongoing":
        return "status-ongoing";
      case "finished":
        return "status-finished";
      case "unfinished":
        return "status-unfinished";
      case "verified":
        return "status-verified";
      default:
        return "";
    }
  };

  const getShiftColor = (shiftNum: number) => {
    const colors = [
      "#FF0000",
      "#FF7F00",
      "#FFFF00",
      "#00FF00",
      "#0000FF",
      "#4B0082",
      "#9400D3"
    ];
    return colors[shiftNum - 1] || "#f0f0f0";
  };

  const handleMouseEnter = (
    event: React.MouseEvent,
    schedule: {
      transaction_id: number;
      exam_date: string;
      start_time: string;
      end_time: string;
      shifts: number[];
      subject_code: string;
      subject_name: string;
      room_number: string;
      campus: string;
      status: string;
    }
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setTooltipData({
      visible: true,
      x: rect.left + rect.width / 2,
      y: rect.top - 10,
      data: schedule,
    });
  };

  const handleMouseLeave = () => {
    setTooltipData({ visible: false, x: 0, y: 0, data: null });
  };

  return (
    <div className="page-container">
      <Navbar />
      <div className="content-container">
        <div className="header-section">
          <h1 className="page-title">View Schedule</h1>
          <p className="page-description">
            View and manage assistant and student examination schedules
          </p>
        </div>

        <div className="tabs-container">
          <button
            className={`tab-button ${activeTab === "assistant" ? "active" : ""}`}
            onClick={() => setActiveTab("assistant")}
          >
            Assistant Schedule
          </button>
          <button
            className={`tab-button ${activeTab === "student" ? "active" : ""}`}
            onClick={() => setActiveTab("student")}
          >
            Student Schedule
          </button>
        </div>

        <div className="filters-section">
          {activeTab === "assistant" ? (
            <>
              <div className="filter-group">
                <label htmlFor="generation">Generation</label>
                <select
                  id="generation"
                  value={generationFilter}
                  onChange={(e) => setGenerationFilter(e.target.value)}
                >
                  <option value="">All Generations</option>
                  {availableGenerations.map((gen) => (
                    <option key={gen} value={gen}>
                      {gen}
                    </option>
                  ))}
                </select>
              </div>
              <div className="filter-group">
                <label htmlFor="initial">Search Initial</label>
                <input
                  type="text"
                  id="initial"
                  placeholder="Enter initial..."
                  value={initialSearch}
                  onChange={(e) => setInitialSearch(e.target.value)}
                />
              </div>
            </>
          ) : (
            <div className="filter-group">
              <label htmlFor="nim">Search NIM</label>
              <input
                type="text"
                id="nim"
                placeholder="Enter NIM..."
                value={nimSearch}
                onChange={(e) => setNimSearch(e.target.value)}
              />
            </div>
          )}
          <div className="filter-actions">
            <button className="btn-secondary" onClick={handleClearFilters}>
              Clear Filters
            </button>
          </div>
        </div>

        <div className="legend-section">
          <h3>Shift Legend</h3>
          <div className="legend-items">
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: "#FF0000" }}></span>
              <span>Shift 1 (07:00 - 09:00)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: "#FF7F00" }}></span>
              <span>Shift 2 (09:00 - 11:00)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: "#FFFF00" }}></span>
              <span>Shift 3 (11:00 - 13:00)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: "#00FF00" }}></span>
              <span>Shift 4 (13:00 - 15:00)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: "#0000FF" }}></span>
              <span>Shift 5 (15:00 - 17:00)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: "#4B0082" }}></span>
              <span>Shift 6 (17:00 - 19:00)</span>
            </div>
            <div className="legend-item">
              <span className="legend-color" style={{ backgroundColor: "#9400D3" }}></span>
              <span>Shift 7 (19:00 - 21:00)</span>
            </div>
          </div>
        </div>

        {loading && <div className="loading">Loading schedules...</div>}
        {error && <div className="error-message">{error}</div>}

        {!loading && !error && (
          <div className="table-container">
            {activeTab === "assistant" ? (
              <table className="schedule-table">
                <thead>
                  <tr>
                    <th>Subject Code</th>
                    <th>Assistant (Initial)</th>
                    <th>Exam Date</th>
                    <th>Shift</th>
                  </tr>
                </thead>
                <tbody>
                  {assistantSchedules
                    .filter((a) => !generationFilter || a.generation === generationFilter)
                    .filter((a) => !initialSearch || a.assistant_initial.toLowerCase().includes(initialSearch.toLowerCase()))
                    .length === 0 ? (
                    <tr>
                      <td colSpan={4} className="no-data">
                        No assistant schedules found
                      </td>
                    </tr>
                  ) : (
                    assistantSchedules
                      .filter((a) => !generationFilter || a.generation === generationFilter)
                      .filter((a) => !initialSearch || a.assistant_initial.toLowerCase().includes(initialSearch.toLowerCase()))
                      .map((schedule, index) => (
                        <tr 
                          key={`${schedule.transaction_id}-${schedule.assistant_initial}-${index}`}
                          className="schedule-row"
                          style={{ backgroundColor: schedule.shift === 0 ? '#f0f0f0' : getShiftColor(schedule.shift) }}
                          onMouseEnter={(e) => handleMouseEnter(e, {
                            transaction_id: schedule.transaction_id,
                            exam_date: schedule.exam_date,
                            start_time: schedule.start_time,
                            end_time: schedule.end_time,
                            shifts: [schedule.shift],
                            subject_code: schedule.subject_code,
                            subject_name: schedule.subject_name,
                            room_number: schedule.room_number,
                            campus: schedule.campus,
                            status: schedule.status
                          })}
                          onMouseLeave={handleMouseLeave}
                        >
                          <td>{schedule.subject_code}</td>
                          <td>{schedule.assistant_initial}</td>
                          <td>{schedule.exam_date}</td>
                          <td>{schedule.shift === 0 ? 'Off-Shift' : `Shift ${schedule.shift}`}</td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            ) : (
              <table className="schedule-table">
                <thead>
                  <tr>
                    <th>Subject Code</th>
                    <th>NIM</th>
                    <th>Exam Date</th>
                  </tr>
                </thead>
                <tbody>
                  {studentSchedules
                    .filter((s) => !nimSearch || s.nim.includes(nimSearch))
                    .length === 0 ? (
                    <tr>
                      <td colSpan={3} className="no-data">
                        No student schedules found
                      </td>
                    </tr>
                  ) : (
                    studentSchedules
                      .filter((s) => !nimSearch || s.nim.includes(nimSearch))
                      .map((schedule, index) => (
                        <tr 
                          key={`${schedule.transaction_id}-${schedule.nim}-${index}`}
                          className="schedule-row"
                          style={{ backgroundColor: schedule.shift === 0 ? '#f0f0f0' : getShiftColor(schedule.shift) }}
                          onMouseEnter={(e) => handleMouseEnter(e, {
                            transaction_id: schedule.transaction_id,
                            exam_date: schedule.exam_date,
                            start_time: schedule.start_time,
                            end_time: schedule.end_time,
                            shifts: [schedule.shift],
                            subject_code: schedule.subject_code,
                            subject_name: schedule.subject_name,
                            room_number: schedule.room_number,
                            campus: schedule.campus,
                            status: schedule.status
                          })}
                          onMouseLeave={handleMouseLeave}
                        >
                          <td>{schedule.subject_code}</td>
                          <td>{schedule.nim}</td>
                          <td>{schedule.exam_date}</td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tooltipData.visible && tooltipData.data && (
          <div
            className="schedule-tooltip"
            style={{
              left: `${tooltipData.x}px`,
              top: `${tooltipData.y}px`,
            }}
          >
            <div className="tooltip-content">
              <h4>{tooltipData.data.subject_code}</h4>
              <p className="tooltip-subject">{tooltipData.data.subject_name}</p>
              <div className="tooltip-info">
                <p>
                  <strong>Date:</strong> {tooltipData.data.exam_date}
                </p>
                <p>
                  <strong>Time:</strong> {tooltipData.data.start_time} -{" "}
                  {tooltipData.data.end_time}
                </p>
                <p>
                  <strong>Shifts:</strong> {tooltipData.data.shifts.join(", ")}
                </p>
                <p>
                  <strong>Room:</strong> {tooltipData.data.room_number}
                </p>
                <p>
                  <strong>Campus:</strong> {tooltipData.data.campus}
                </p>
                <p>
                  <strong>Status:</strong>{" "}
                  <span className={getStatusClass(tooltipData.data.status)}>
                    {tooltipData.data.status}
                  </span>
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
