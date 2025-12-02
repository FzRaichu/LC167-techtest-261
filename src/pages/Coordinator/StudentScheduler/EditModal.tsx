import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";

interface EditModalProps {
  data: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditModal({ data, onClose, onSuccess }: EditModalProps) {
  const [form, setForm] = useState(data);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);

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
      setClasses(cls as string[]);
    }

    loadClasses();
  }, [form.subject_code]);

  const handleSubjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedCode = e.target.value;
    const selectedSubject = subjects.find((s) => s.subject_code === selectedCode);
    
    const shouldResetClass = selectedCode !== data.subject_code;
    
    setForm({
      ...form,
      subject_code: selectedCode,
      subject_name: selectedSubject?.subject_name || "",
      class_code: shouldResetClass ? "" : form.class_code,
    });
  };

  const handleRoomChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedRoomNumber = e.target.value;
    const selectedRoom = rooms.find((r) => r.room_number === selectedRoomNumber);
    
    const shouldUpdateCampus = selectedRoomNumber !== data.room_number;
    
    setForm({
      ...form,
      room_number: selectedRoomNumber,
      campus: shouldUpdateCampus && selectedRoom ? selectedRoom.campus : form.campus,
    });
  };

  const change = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const save = async () => {
    const { id, created_at, created_by_initial, ...scheduleData } = form;
    await invoke("update_exam_schedule", { id, schedule: scheduleData });
    onSuccess();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-header">Edit Schedule #{data.id}</h2>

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
              value={form.exam_date ?? ""}
              onChange={change}
            />
          </div>

          <div className="form-group">
            <label>Start Time</label>
            <input
              type="time"
              name="start_time"
              value={form.start_time ?? ""}
              onChange={change}
            />
          </div>

          <div className="form-group">
            <label>End Time</label>
            <input
              type="time"
              name="end_time"
              value={form.end_time ?? ""}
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
              value={form.campus ?? ""}
              onChange={change}
              readOnly
              style={{ backgroundColor: '#f0f0f0' }}
            />
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn-success" onClick={save}>Save Changes</button>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
