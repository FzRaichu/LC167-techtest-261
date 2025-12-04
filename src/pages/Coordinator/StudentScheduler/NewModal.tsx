import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";

interface NewModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function NewModal({ onClose, onSuccess }: NewModalProps) {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);

  const [form, setForm] = useState({
    subject_code: "",
    subject_name: "",
    class_code: "",
    exam_date: "",
    start_time: "",
    end_time: "",
    room_number: "",
    campus: "",
    created_by_initial: "",
  });

  useEffect(() => {
    async function load() {
      const currentUser = await invoke("get_current_user");
      setUser(currentUser);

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
      setClasses(cls as string[]);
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
      class_code: "",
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

  const change = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async () => {
    await invoke("create_exam_schedule", { 
      schedule: { ...form, created_by_initial: user?.initial || "" } 
    });
    onSuccess();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-header">New Exam Schedule</h2>

        <div className="modal-form">
          <div className="form-group">
            <label>Subject</label>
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

          <div className="form-group">
            <label>Class Code</label>
            <select
              name="class_code"
              value={form.class_code}
              onChange={change}
              disabled={!form.subject_code}
            >
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Exam Date</label>
            <input
              type="date"
              name="exam_date"
              value={form.exam_date}
              onChange={change}
            />
          </div>

          <div className="form-group">
            <label>Start Time</label>
            <input
              type="time"
              name="start_time"
              value={form.start_time}
              onChange={change}
            />
          </div>

          <div className="form-group">
            <label>End Time</label>
            <input
              type="time"
              name="end_time"
              value={form.end_time}
              onChange={change}
            />
          </div>

          <div className="form-group">
            <label>Room</label>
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

          <div className="form-group">
            <label>Campus</label>
            <input
              type="text"
              name="campus"
              value={form.campus}
              onChange={change}
              readOnly
              style={{ backgroundColor: '#f0f0f0' }}
            />
          </div>

          <div className="form-group">
            <label>Created By</label>
            <input
              type="text"
              name="created_by_initial"
              value={form.created_by_initial}
              onChange={change}
            />
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn-success" onClick={submit}>Create</button>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
