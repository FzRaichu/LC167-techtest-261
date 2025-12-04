import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "../../../components/Navbar";
import "./AssistantTransactionDetail.css";

type TransactionDetail = {
  id: number;
  subject_code: string;
  subject_name: string;
  assigned_class: string;
  room: string;
  date: string;
  start_time: string;
  end_time: string;
  student_count: number;
  assistant_count: number;
  case_file_url: string | null;
  is_verified: boolean;
  notes: string | null;
};

type StudentDetail = {
  id: number;
  nim: string;
  name: string;
  seat_number: string;
  is_finalized: boolean;
  answer_file_path: string | null;
  time_extension: number;
};

export default function AssistantTransactionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [transaction, setTransaction] = useState<TransactionDetail | null>(null);
  const [students, setStudents] = useState<StudentDetail[]>([]);
  const [isOngoing, setIsOngoing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"seats" | "details">("seats");

  // Modal states
  const [showSeatChangeModal, setShowSeatChangeModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentDetail | null>(null);
  const [newSeat, setNewSeat] = useState("");
  const [seatChangeReason, setSeatChangeReason] = useState("");

  const [showTimeExtensionModal, setShowTimeExtensionModal] = useState(false);
  const [extensionMinutes, setExtensionMinutes] = useState("");
  const [extensionReason, setExtensionReason] = useState("");

  const [showClassExtensionModal, setShowClassExtensionModal] = useState(false);
  const [classExtensionMinutes, setClassExtensionMinutes] = useState("");
  const [classExtensionReason, setClassExtensionReason] = useState("");

  const [showOffenseModal, setShowOffenseModal] = useState(false);
  const [offenseDescription, setOffenseDescription] = useState("");
  const [offenseImages, setOffenseImages] = useState<File[]>([]);

  const [showManualUploadModal, setShowManualUploadModal] = useState(false);
  const [manualUploadFile, setManualUploadFile] = useState<File | null>(null);

  const [newNote, setNewNote] = useState("");

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      setLoading(true);
      const transactionId = parseInt(id || "0");

      const detail = await invoke<TransactionDetail>("get_assistant_transaction_detail", {
        transactionId,
      });
      setTransaction(detail);

      const studentList = await invoke<StudentDetail[]>("get_students_in_transaction", {
        transactionId,
      });
      setStudents(studentList);

      const ongoing = await invoke<boolean>("check_transaction_ongoing", {
        transactionId,
      });
      setIsOngoing(ongoing);

      setLoading(false);
    } catch (err: any) {
      console.error("Error loading data:", err);
      setError(err.toString());
      setLoading(false);
    }
  };

  const handleDownloadCase = async () => {
    try {
      if (!isOngoing) {
        setError("Case can only be downloaded during ongoing transaction");
        setTimeout(() => setError(null), 3000);
        return;
      }

      const transactionId = parseInt(id || "0");
      const fileData = await invoke<number[] | null>("download_case_file", {
        transactionId,
      });

      if (!fileData) {
        setError("Case file not found");
        return;
      }

      const uint8Array = new Uint8Array(fileData);
      const blob = new Blob([uint8Array], { type: "application/zip" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${transaction?.subject_code}_Case.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setSuccess("Case file downloaded successfully!");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      console.error("Error downloading case:", err);
      setError(err.toString());
    }
  };

  const handleSeatClick = (student: StudentDetail) => {
    if (!isOngoing) {
      setError("Seats can only be changed during ongoing transaction");
      setTimeout(() => setError(null), 3000);
      return;
    }
    setSelectedStudent(student);
    setNewSeat("");
    setSeatChangeReason("");
    setShowSeatChangeModal(true);
  };

  const handleChangeSeat = async () => {
    if (!newSeat || !seatChangeReason) {
      setError("All fields must be filled");
      setTimeout(() => setError(null), 3000);
      return;
    }

    if (!selectedStudent) return;

    try {
      const transactionId = parseInt(id || "0");
      await invoke("change_student_seat", {
        transactionId,
        studentId: selectedStudent.id,
        nim: selectedStudent.nim,
        name: selectedStudent.name,
        oldSeat: selectedStudent.seat_number,
        newSeat,
        reason: seatChangeReason,
      });

      setSuccess("Seat changed successfully!");
      setTimeout(() => setSuccess(null), 3000);
      setShowSeatChangeModal(false);
      await loadData();
    } catch (err: any) {
      console.error("Error changing seat:", err);
      setError(err.toString());
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleTimeExtensionClick = (student: StudentDetail) => {
    if (!isOngoing) {
      setError("Time extension can only be given during ongoing transaction");
      setTimeout(() => setError(null), 3000);
      return;
    }
    setSelectedStudent(student);
    setExtensionMinutes("");
    setExtensionReason("");
    setShowTimeExtensionModal(true);
  };

  const handleAddTimeExtension = async () => {
    if (!extensionMinutes || !extensionReason) {
      setError("All fields must be filled");
      setTimeout(() => setError(null), 3000);
      return;
    }

    const minutes = parseInt(extensionMinutes);
    if (isNaN(minutes) || minutes <= 0 || minutes > 20) {
      setError("Time extension must be between 1 and 20 minutes");
      setTimeout(() => setError(null), 3000);
      return;
    }

    if (!selectedStudent) return;

    try {
      const transactionId = parseInt(id || "0");
      await invoke("add_time_extension_student", {
        transactionId,
        studentId: selectedStudent.id,
        nim: selectedStudent.nim,
        minutes,
        reason: extensionReason,
      });

      setSuccess("Time extension added successfully!");
      setTimeout(() => setSuccess(null), 3000);
      setShowTimeExtensionModal(false);
      await loadData();
    } catch (err: any) {
      console.error("Error adding time extension:", err);
      setError(err.toString());
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleClassExtension = async () => {
    if (!classExtensionMinutes || !classExtensionReason) {
      setError("All fields must be filled");
      setTimeout(() => setError(null), 3000);
      return;
    }

    const minutes = parseInt(classExtensionMinutes);
    if (isNaN(minutes) || minutes <= 0 || minutes > 20) {
      setError("Time extension must be between 1 and 20 minutes");
      setTimeout(() => setError(null), 3000);
      return;
    }

    try {
      const transactionId = parseInt(id || "0");
      await invoke("add_time_extension_class", {
        transactionId,
        minutes,
        reason: classExtensionReason,
      });

      setSuccess("Class time extension added successfully!");
      setTimeout(() => setSuccess(null), 3000);
      setShowClassExtensionModal(false);
      await loadData();
    } catch (err: any) {
      console.error("Error adding class extension:", err);
      setError(err.toString());
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleOffenseClick = (student: StudentDetail) => {
    if (!isOngoing) {
      setError("Offense can only be marked during ongoing transaction");
      setTimeout(() => setError(null), 3000);
      return;
    }
    setSelectedStudent(student);
    setOffenseDescription("");
    setOffenseImages([]);
    setShowOffenseModal(true);
  };

  const handleOffenseImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const validFiles = files.filter((file) => file.type.startsWith("image/"));
      if (validFiles.length !== files.length) {
        setError("Only image files are allowed");
        setTimeout(() => setError(null), 3000);
      }
      setOffenseImages(validFiles);
    }
  };

  const handleMarkCheating = async () => {
    if (!offenseDescription || offenseImages.length === 0) {
      setError("All fields must be filled and at least one image must be uploaded");
      setTimeout(() => setError(null), 3000);
      return;
    }

    if (!selectedStudent) return;

    try {
      const transactionId = parseInt(id || "0");
      
      const imagePromises = offenseImages.map((file) => {
        return new Promise<number[]>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const arrayBuffer = reader.result as ArrayBuffer;
            const uint8Array = new Uint8Array(arrayBuffer);
            resolve(Array.from(uint8Array));
          };
          reader.onerror = reject;
          reader.readAsArrayBuffer(file);
        });
      });

      const images = await Promise.all(imagePromises);

      await invoke("mark_student_cheating", {
        transactionId,
        studentNim: selectedStudent.nim,
        studentName: selectedStudent.name,
        description: offenseDescription,
        images,
      });

      setSuccess("Offense marked successfully!");
      setTimeout(() => setSuccess(null), 3000);
      setShowOffenseModal(false);
      await loadData();
    } catch (err: any) {
      console.error("Error marking cheating:", err);
      setError(err.toString());
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleManualUploadClick = (student: StudentDetail) => {
    if (!isOngoing) {
      setError("Manual upload can only be done during ongoing transaction");
      setTimeout(() => setError(null), 3000);
      return;
    }
    if (student.is_finalized) {
      setError("Cannot upload - student has already finalized their answer");
      setTimeout(() => setError(null), 3000);
      return;
    }
    setSelectedStudent(student);
    setManualUploadFile(null);
    setShowManualUploadModal(true);
  };

  const handleManualUpload = async () => {
    if (!manualUploadFile) {
      setError("Please select a file to upload");
      setTimeout(() => setError(null), 3000);
      return;
    }

    if (!manualUploadFile.name.toLowerCase().endsWith(".zip")) {
      setError("Only .zip files are allowed");
      setTimeout(() => setError(null), 3000);
      return;
    }

    if (!selectedStudent) return;

    try {
      const transactionId = parseInt(id || "0");
      const arrayBuffer = await manualUploadFile.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      const fileData = Array.from(uint8Array);

      await invoke("manual_upload_answer", {
        transactionId,
        studentId: selectedStudent.id,
        fileName: manualUploadFile.name,
        fileData,
      });

      setSuccess("Answer uploaded successfully!");
      setTimeout(() => setSuccess(null), 3000);
      setShowManualUploadModal(false);
      await loadData();
    } catch (err: any) {
      console.error("Error uploading answer:", err);
      setError(err.toString());
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleDownloadAnswer = async (student: StudentDetail) => {
    if (!student.answer_file_path) {
      setError("No answer file available");
      setTimeout(() => setError(null), 3000);
      return;
    }

    try {
      const fileData = await invoke<number[] | null>("download_student_answer_by_assistant", {
        studentId: student.id,
      });

      if (!fileData) {
        setError("Answer file not found");
        return;
      }

      const uint8Array = new Uint8Array(fileData);
      const blob = new Blob([uint8Array], { type: "application/zip" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${student.nim}_Answer.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setSuccess("Answer downloaded successfully!");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      console.error("Error downloading answer:", err);
      setError(err.toString());
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) {
      setError("Please enter a note");
      setTimeout(() => setError(null), 3000);
      return;
    }

    try {
      const transactionId = parseInt(id || "0");
      await invoke("add_transaction_note", {
        transactionId,
        note: newNote,
      });

      setSuccess("Note added successfully!");
      setTimeout(() => setSuccess(null), 3000);
      setNewNote("");
      await loadData();
    } catch (err: any) {
      console.error("Error adding note:", err);
      setError(err.toString());
      setTimeout(() => setError(null), 3000);
    }
  };

  const handleVerifyTransaction = async () => {
    try {
      const transactionId = parseInt(id || "0");
      await invoke("verify_transaction", {
        transactionId,
      });

      setSuccess("Transaction verified successfully!");
      setTimeout(() => setSuccess(null), 3000);
      await loadData();
    } catch (err: any) {
      console.error("Error verifying transaction:", err);
      setError(err.toString());
      setTimeout(() => setError(null), 3000);
    }
  };

  const getSubmissionStatus = (student: StudentDetail) => {
    if (student.is_finalized) return "Finalized";
    if (student.answer_file_path) return "Uploaded";
    return "No Uploads";
  };

  const renderSeatMapping = () => {
    const sortedStudents = [...students].sort((a, b) => {
      const seatA = parseInt(a.seat_number.replace(/\D/g, "")) || 0;
      const seatB = parseInt(b.seat_number.replace(/\D/g, "")) || 0;
      return seatA - seatB;
    });

    return (
      <div className="seat-mapping-container">
        <div className="seat-grid">
          {sortedStudents.map((student) => (
            <div
              key={student.id}
              className="seat-card"
              onClick={() => handleSeatClick(student)}
            >
              <div className="seat-header">Seat: {student.seat_number}</div>
              <div className="seat-photo">
                <div className="profile-icon">👤</div>
              </div>
              <div className="seat-info">
                <div className="seat-nim">{student.nim}</div>
                <div className="seat-name">{student.name}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderStudentDetails = () => {
    return (
      <div className="student-details-container">
        <div className="table-container">
          <table className="student-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>NIM</th>
                <th>Name</th>
                <th>Seat</th>
                <th>Status</th>
                <th>Time Ext.</th>
                <th>Offense</th>
                <th>Manual Upload</th>
                <th>Download</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student, index) => (
                <tr key={student.id}>
                  <td>{index + 1}</td>
                  <td>{student.nim}</td>
                  <td>{student.name}</td>
                  <td>{student.seat_number}</td>
                  <td>
                    <span className={`status-badge ${getSubmissionStatus(student).toLowerCase().replace(/\s/g, "-")}`}>
                      {getSubmissionStatus(student)}
                    </span>
                  </td>
                  <td>
                    {student.time_extension > 0 ? `${student.time_extension} min` : "-"}
                    <button
                      className="action-btn small"
                      onClick={() => handleTimeExtensionClick(student)}
                      disabled={!isOngoing}
                    >
                      +
                    </button>
                  </td>
                  <td>
                    <button
                      className="action-btn offense"
                      onClick={() => handleOffenseClick(student)}
                      disabled={!isOngoing}
                    >
                      Mark
                    </button>
                  </td>
                  <td>
                    <button
                      className="action-btn"
                      onClick={() => handleManualUploadClick(student)}
                      disabled={!isOngoing || student.is_finalized}
                    >
                      Upload
                    </button>
                  </td>
                  <td>
                    <button
                      className="action-btn download"
                      onClick={() => handleDownloadAnswer(student)}
                      disabled={!student.answer_file_path}
                    >
                      Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="class-extension-section">
          <h3>Class Time Extension</h3>
          <div className="extension-form">
            <input
              type="number"
              placeholder="Minutes (max 20)"
              value={classExtensionMinutes}
              onChange={(e) => setClassExtensionMinutes(e.target.value)}
              min="1"
              max="20"
              disabled={!isOngoing}
            />
            <input
              type="text"
              placeholder="Reason"
              value={classExtensionReason}
              onChange={(e) => setClassExtensionReason(e.target.value)}
              disabled={!isOngoing}
            />
            <button
              className="submit-btn"
              onClick={() => setShowClassExtensionModal(true)}
              disabled={!isOngoing}
            >
              Add Extension
            </button>
          </div>
        </div>

        <div className="notes-section">
          <h3>Transaction Notes</h3>
          <div className="notes-display">
            {transaction?.notes ? (
              <pre>{transaction.notes}</pre>
            ) : (
              <p style={{ fontStyle: "italic", color: "#6c757d" }}>No notes yet</p>
            )}
          </div>
          <div className="add-note-form">
            <textarea
              placeholder="Add a note..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              rows={3}
            />
            <button className="submit-btn" onClick={handleAddNote}>
              Add Note
            </button>
          </div>
        </div>

        <div className="verify-section">
          <button
            className="verify-btn"
            onClick={handleVerifyTransaction}
            disabled={transaction?.is_verified}
          >
            {transaction?.is_verified ? "Transaction Verified" : "Verify Transaction"}
          </button>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="loading-container">Loading transaction details...</div>
      </div>
    );
  }

  if (!transaction) {
    return (
      <div>
        <Navbar />
        <div className="error-container">Transaction not found</div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="assistant-transaction-container">
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div className="back-button-section">
          <button className="back-btn" onClick={() => navigate(-1)}>
            ← Back
          </button>
        </div>

        <div className="transaction-header">
          <h1>Transaction Details</h1>
          <div className="header-grid">
            <div className="header-item">
              <label>Subject Code</label>
              <span>{transaction.subject_code}</span>
            </div>
            <div className="header-item">
              <label>Subject Name</label>
              <span>{transaction.subject_name}</span>
            </div>
            <div className="header-item">
              <label>Class</label>
              <span>{transaction.assigned_class}</span>
            </div>
            <div className="header-item">
              <label>Room</label>
              <span>{transaction.room}</span>
            </div>
            <div className="header-item">
              <label>Date</label>
              <span>{transaction.date}</span>
            </div>
            <div className="header-item">
              <label>Time</label>
              <span>{transaction.start_time} - {transaction.end_time}</span>
            </div>
          </div>
          <div className="status-indicator">
            <span className={`status-badge ${isOngoing ? "ongoing" : "not-ongoing"}`}>
              {isOngoing ? "Ongoing" : "Not Ongoing"}
            </span>
          </div>
        </div>

        <div className="case-section">
          <h2>Case File</h2>
          {transaction.case_file_url ? (
            <button
              className="download-case-btn"
              onClick={handleDownloadCase}
              disabled={!isOngoing}
            >
              Download Case File
            </button>
          ) : (
            <p style={{ color: "#dc3545", fontStyle: "italic" }}>
              No case file available
            </p>
          )}
        </div>

        <div className="view-mode-toggle">
          <button
            className={`toggle-btn ${viewMode === "seats" ? "active" : ""}`}
            onClick={() => setViewMode("seats")}
          >
            Seat Mapping
          </button>
          <button
            className={`toggle-btn ${viewMode === "details" ? "active" : ""}`}
            onClick={() => setViewMode("details")}
          >
            Student Details
          </button>
        </div>

        {viewMode === "seats" ? renderSeatMapping() : renderStudentDetails()}

        {showSeatChangeModal && (
          <div className="modal-overlay" onClick={() => setShowSeatChangeModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Change Seat</h2>
              <p>
                Student: {selectedStudent?.name} ({selectedStudent?.nim})
              </p>
              <p>Current Seat: {selectedStudent?.seat_number}</p>
              <input
                type="text"
                placeholder="New Seat Number"
                value={newSeat}
                onChange={(e) => setNewSeat(e.target.value)}
              />
              <textarea
                placeholder="Reason for seat change"
                value={seatChangeReason}
                onChange={(e) => setSeatChangeReason(e.target.value)}
                rows={3}
              />
              <div className="modal-actions">
                <button className="cancel-btn" onClick={() => setShowSeatChangeModal(false)}>
                  Cancel
                </button>
                <button className="submit-btn" onClick={handleChangeSeat}>
                  Submit
                </button>
              </div>
            </div>
          </div>
        )}

        {showTimeExtensionModal && (
          <div className="modal-overlay" onClick={() => setShowTimeExtensionModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Add Time Extension</h2>
              <p>
                Student: {selectedStudent?.name} ({selectedStudent?.nim})
              </p>
              <input
                type="number"
                placeholder="Duration (minutes, max 20)"
                value={extensionMinutes}
                onChange={(e) => setExtensionMinutes(e.target.value)}
                min="1"
                max="20"
              />
              <textarea
                placeholder="Reason"
                value={extensionReason}
                onChange={(e) => setExtensionReason(e.target.value)}
                rows={3}
              />
              <div className="modal-actions">
                <button className="cancel-btn" onClick={() => setShowTimeExtensionModal(false)}>
                  Cancel
                </button>
                <button className="submit-btn" onClick={handleAddTimeExtension}>
                  Submit
                </button>
              </div>
            </div>
          </div>
        )}

        {showClassExtensionModal && (
          <div className="modal-overlay" onClick={() => setShowClassExtensionModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Add Class Time Extension</h2>
              <p>This will add time extension for all students in this transaction.</p>
              <div className="modal-actions">
                <button className="cancel-btn" onClick={() => setShowClassExtensionModal(false)}>
                  Cancel
                </button>
                <button className="submit-btn" onClick={handleClassExtension}>
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {showOffenseModal && (
          <div className="modal-overlay" onClick={() => setShowOffenseModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Mark Cheating</h2>
              <p>
                Student: {selectedStudent?.name} ({selectedStudent?.nim})
              </p>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleOffenseImagesChange}
              />
              <textarea
                placeholder="Description of the offense"
                value={offenseDescription}
                onChange={(e) => setOffenseDescription(e.target.value)}
                rows={4}
              />
              <div className="modal-actions">
                <button className="cancel-btn" onClick={() => setShowOffenseModal(false)}>
                  Cancel
                </button>
                <button className="submit-btn" onClick={handleMarkCheating}>
                  Submit
                </button>
              </div>
            </div>
          </div>
        )}

        {showManualUploadModal && (
          <div className="modal-overlay" onClick={() => setShowManualUploadModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Manual Upload Answer</h2>
              <p>
                Student: {selectedStudent?.name} ({selectedStudent?.nim})
              </p>
              <input
                type="file"
                accept=".zip"
                onChange={(e) => setManualUploadFile(e.target.files?.[0] || null)}
              />
              <div className="modal-actions">
                <button className="cancel-btn" onClick={() => setShowManualUploadModal(false)}>
                  Cancel
                </button>
                <button className="submit-btn" onClick={handleManualUpload}>
                  Upload
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
