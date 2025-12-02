import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import Navbar from "../../../components/Navbar";
import "./ExamScheduler.css";

interface AllocationResult {
  successful: Array<{
    nim: string;
    name: string;
    seat_number: string;
  }>;
  failed: Array<{
    nim: string;
    name: string;
    reason: string;
  }>;
}

export default function StudentScheduler() {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [allocationResult, setAllocationResult] = useState<AllocationResult | null>(null);

  const [form, setForm] = useState({
    subject_code: "",
    subject_name: "",
    class_codes: [] as string[],
    exam_date: "",
    start_time: "",
    end_time: "",
    room_number: "",
    campus: "",
    created_by_initial: "GL22-2",
  });

  useEffect(() => {
    async function load() {
      const subs = await invoke("gql_get_all_subject");
      setSubjects(subs as any[]);

      const rms = await invoke("gql_get_all_room");
      setRooms(rms as any[]);
    }
    load();
  }, []);

  useEffect(() => {
    if (!form.subject_code) return;

    async function loadClasses() {
      const cls = await invoke("gql_get_class_by_subject", {
        subjectCode: form.subject_code,
      });
      const uniqueClasses = Array.from(new Set(cls as string[]));
      setClasses(uniqueClasses);
    }

    loadClasses();
  }, [form.subject_code]);

  const handleSubjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedCode = e.target.value;
    const selectedSubject = subjects.find((s) => s.subject_code === selectedCode);

    setForm({
      ...form,
      subject_code: selectedCode,
      subject_name: selectedSubject?.subject_name || "",
      class_codes: [],
    });
  };

  const handleRoomChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedRoomNumber = e.target.value;
    const selectedRoom = rooms.find((r) => r.room_number === selectedRoomNumber);

    setForm({
      ...form,
      room_number: selectedRoomNumber,
      campus: selectedRoom?.campus || "",
    });
  };

  const handleClassSelection = (classCode: string) => {
    setForm((prev) => {
      const isSelected = prev.class_codes.includes(classCode);
      return {
        ...prev,
        class_codes: isSelected
          ? prev.class_codes.filter((c) => c !== classCode)
          : [...prev.class_codes, classCode],
      };
    });
  };

  const change = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const validateForm = (): string | null => {
    if (!form.subject_code) return "Please select a subject";
    if (form.class_codes.length === 0) return "Please select at least one class";
    if (!form.exam_date) return "Please select exam date";
    if (!form.start_time) return "Please select start time";
    if (!form.end_time) return "Please select end time";
    if (!form.room_number) return "Please select a room";
    if (form.start_time >= form.end_time) return "End time must be after start time";
    return null;
  };

  const handleSubmit = async () => {
    const error = validateForm();
    if (error) {
      alert(error);
      return;
    }

    setLoading(true);
    try {
      const result = await invoke<AllocationResult>("create_student_transaction", {
        request: form,
      });
      setAllocationResult(result);
    } catch (err) {
      alert(`Error: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!allocationResult) return;

    setLoading(true);
    try {
      await invoke("confirm_student_transaction", {
        request: form,
        allocations: allocationResult.successful,
      });
      alert("Exam transaction created successfully!");
      setForm({
        subject_code: "",
        subject_name: "",
        class_codes: [],
        exam_date: "",
        start_time: "",
        end_time: "",
        room_number: "",
        campus: "",
        created_by_initial: "GL22-2",
      });
      setAllocationResult(null);
    } catch (err) {
      alert(`Error: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="loading-container">Processing...</div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="exam-scheduler-container">
        <div className="exam-scheduler-header">
          <h1 className="exam-scheduler-title">Create Exam Transaction</h1>
        </div>

        <div className="exam-table-wrapper" style={{ padding: "24px" }}>
          <div className="modal-form">
            {/* Subject Dropdown */}
            <div className="form-group">
              <label>Subject *</label>
              <select
                name="subject_code"
                value={form.subject_code}
                onChange={handleSubjectChange}
              >
                <option value="">Select Subject</option>
                {subjects.map((s) => (
                  <option key={s.subject_code} value={s.subject_code}>
                    {s.subject_code} - {s.subject_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Class Multi-Select */}
            <div className="form-group">
              <label>Classes * (Select multiple)</label>
              <div style={{ border: "1px solid #ced4da", borderRadius: "6px", padding: "10px", minHeight: "100px" }}>
                {form.subject_code ? (
                  classes.length > 0 ? (
                    classes.map((c) => (
                      <label key={c} style={{ display: "block", marginBottom: "8px", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={form.class_codes.includes(c)}
                          onChange={() => handleClassSelection(c)}
                          style={{ marginRight: "8px" }}
                        />
                        {c}
                      </label>
                    ))
                  ) : (
                    <div style={{ color: "#6c757d" }}>No classes available</div>
                  )
                ) : (
                  <div style={{ color: "#6c757d" }}>Select a subject first</div>
                )}
              </div>
              {form.class_codes.length > 0 && (
                <div style={{ marginTop: "8px", fontSize: "14px", color: "#495057" }}>
                  Selected: {form.class_codes.join(", ")}
                </div>
              )}
            </div>

            {/* Exam Date */}
            <div className="form-group">
              <label>Exam Date *</label>
              <input
                type="date"
                name="exam_date"
                value={form.exam_date}
                onChange={change}
              />
            </div>

            {/* Time Range */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div className="form-group">
                <label>Start Time *</label>
                <input
                  type="time"
                  name="start_time"
                  value={form.start_time}
                  onChange={change}
                />
              </div>

              <div className="form-group">
                <label>End Time *</label>
                <input
                  type="time"
                  name="end_time"
                  value={form.end_time}
                  onChange={change}
                />
              </div>
            </div>

            {/* Room Dropdown */}
            <div className="form-group">
              <label>Room *</label>
              <select
                name="room_number"
                value={form.room_number}
                onChange={handleRoomChange}
              >
                <option value="">Select Room</option>
                {rooms.map((r) => (
                  <option key={r.room_number} value={r.room_number}>
                    {r.room_number} - {r.campus} (Capacity: {r.room_capacity})
                  </option>
                ))}
              </select>
            </div>

            {/* Campus (auto-filled) */}
            <div className="form-group">
              <label>Campus</label>
              <input
                type="text"
                name="campus"
                value={form.campus}
                readOnly
                style={{ backgroundColor: "#f0f0f0" }}
              />
            </div>
          </div>

          <div className="modal-actions" style={{ marginTop: "24px" }}>
            <button className="btn-success" onClick={handleSubmit}>
              Create Exam Transaction
            </button>
          </div>
        </div>

        {/* Preview Modal */}
        {allocationResult && (
          <div className="modal-overlay">
            <div className="modal-container" style={{ maxWidth: "800px" }}>
              <h2 className="modal-header">Student Allocation Preview</h2>

              <div style={{ marginBottom: "20px" }}>
                <p><strong>Subject:</strong> {form.subject_code} - {form.subject_name}</p>
                <p><strong>Classes:</strong> {form.class_codes.join(", ")}</p>
                <p><strong>Date:</strong> {form.exam_date} | {form.start_time} - {form.end_time}</p>
                <p><strong>Room:</strong> {form.room_number} ({form.campus})</p>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <h3 style={{ color: "#28a745" }}>
                  ✅ Successfully Assigned: {allocationResult.successful.length} students
                </h3>
                <h3 style={{ color: "#dc3545" }}>
                  ❌ Failed to Assign: {allocationResult.failed.length} students
                </h3>
              </div>

              {allocationResult.failed.length > 0 && (
                <div style={{ marginBottom: "20px" }}>
                  <h4>Failed Students:</h4>
                  <div style={{ maxHeight: "300px", overflowY: "auto" }}>
                    <table className="exam-table">
                      <thead>
                        <tr>
                          <th>NIM</th>
                          <th>Name</th>
                          <th>Reason</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allocationResult.failed.map((f) => (
                          <tr key={f.nim}>
                            <td>{f.nim}</td>
                            <td>{f.name}</td>
                            <td>{f.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="modal-actions">
                <button className="btn-success" onClick={handleConfirm}>
                  Confirm & Create
                </button>
                <button className="btn-secondary" onClick={() => setAllocationResult(null)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
