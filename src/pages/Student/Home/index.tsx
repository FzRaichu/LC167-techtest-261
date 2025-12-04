import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import Navbar from "../../../components/Navbar";
import "./StudentHome.css";

type StudentTransactionDetail = {
  id: number;
  transaction_id: number;
  subject_code: string;
  subject_name: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  room_number: string;
  campus: string;
  seat_number: string;
  status: string;
  is_finalized: boolean;
  answer_file_path: string | null;
  case_file_url: string | null;
};

type OngoingExam = {
  transaction_detail: StudentTransactionDetail;
  is_ongoing: boolean;
};

export default function StudentHome() {
  const [user, setUser] = useState<any>(null);
  const [transactions, setTransactions] = useState<StudentTransactionDetail[]>([]);
  const [ongoingExam, setOngoingExam] = useState<OngoingExam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const currentUser: any = await invoke("get_current_user");
      setUser(currentUser);

      if (currentUser && currentUser.nim) {
        const ongoing = await invoke<OngoingExam | null>("check_ongoing_exam", {
          nim: currentUser.nim,
        });

        if (ongoing) {
          setOngoingExam(ongoing);
        } else {
          const txs = await invoke<StudentTransactionDetail[]>("get_student_transactions", {
            nim: currentUser.nim,
          });
          setTransactions(txs);
        }
      }
    } catch (err: any) {
      console.error("Error loading data:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const handleUploadAnswer = async () => {
    if (!ongoingExam) return;

    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.zip';
      
      input.onchange = async (e: any) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.name.endsWith('.zip')) {
          setError("Please select a ZIP file");
          return;
        }

        setUploadingFile(true);
        setError(null);
        
        try {
          const arrayBuffer = await file.arrayBuffer();
          const bytes = Array.from(new Uint8Array(arrayBuffer));

          await invoke("upload_student_answer", {
            studentTransactionId: ongoingExam.transaction_detail.id,
            fileName: file.name,
            fileData: bytes,
          });

          setSuccess("Answer file uploaded successfully!");
          await loadData();
        } catch (err: any) {
          setError(err.toString());
        } finally {
          setUploadingFile(false);
        }
      };

      input.click();
    } catch (err: any) {
      console.error("Error uploading file:", err);
      setError(err.toString());
    }
  };

  const handleDownloadAnswer = async () => {
    if (!ongoingExam) return;

    try {
      const fileData = await invoke<number[] | null>("download_student_answer", {
        studentTransactionId: ongoingExam.transaction_detail.id,
      });

      if (fileData && fileData.length > 0) {
        const uint8Array = new Uint8Array(fileData);
        const blob = new Blob([uint8Array], { type: 'application/zip' });
        const url = window.URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `answer_${ongoingExam.transaction_detail.subject_code}.zip`;
        link.style.display = 'none';
        
        document.body.appendChild(link);
        
        // Use setTimeout to ensure the link is in DOM before clicking
        setTimeout(() => {
          link.click();
          setTimeout(() => {
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
          }, 100);
        }, 0);
        
        setSuccess("Answer file downloaded successfully!");
      } else {
        setError("No file data received. Please ensure you have uploaded an answer file.");
      }
    } catch (err: any) {
      console.error("Download error:", err);
      setError(err.toString());
    }
  };

  const handleFinalizeAnswer = async () => {
    if (!ongoingExam) return;

    try {
      setError(null);
      await invoke("finalize_student_answer", {
        studentTransactionId: ongoingExam.transaction_detail.id,
      });

      setSuccess("Your answer has been finalized successfully!");
      setShowFinalizeModal(false);
      await loadData();
    } catch (err: any) {
      console.error("Error finalizing answer:", err);
      setError(err.toString());
      setShowFinalizeModal(false);
    }
  };

  const handleDownloadCase = async (transactionId: number, fileName: string) => {
    try {
      const fileData = await invoke<number[] | null>("download_case_file", {
        transactionId: transactionId,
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
      link.download = fileName;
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

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="loading-container">Loading your exams...</div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="student-home-container">
        <div className="student-home-header">
          <h1 className="student-home-title">My Exams</h1>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {success && (
          <div className="success-message">
            {success}
          </div>
        )}

        {ongoingExam ? (
          <div className="ongoing-exam-card">
            <div className="exam-header">
              <h2>
                Ongoing Exam
                {ongoingExam.transaction_detail.is_finalized && (
                  <span className="finalized-badge">✓ Finalized</span>
                )}
              </h2>
              <div className="exam-detail-grid">
                <div className="exam-detail-item">
                  <span className="exam-detail-label">Subject Code</span>
                  <span className="exam-detail-value">
                    {ongoingExam.transaction_detail.subject_code}
                  </span>
                </div>
                <div className="exam-detail-item">
                  <span className="exam-detail-label">Subject Name</span>
                  <span className="exam-detail-value">
                    {ongoingExam.transaction_detail.subject_name}
                  </span>
                </div>
                <div className="exam-detail-item">
                  <span className="exam-detail-label">Room</span>
                  <span className="exam-detail-value">
                    {ongoingExam.transaction_detail.room_number} ({ongoingExam.transaction_detail.campus})
                  </span>
                </div>
                <div className="exam-detail-item">
                  <span className="exam-detail-label">Date</span>
                  <span className="exam-detail-value">
                    {ongoingExam.transaction_detail.exam_date}
                  </span>
                </div>
                <div className="exam-detail-item">
                  <span className="exam-detail-label">Time</span>
                  <span className="exam-detail-value">
                    {ongoingExam.transaction_detail.start_time} - {ongoingExam.transaction_detail.end_time}
                  </span>
                </div>
                <div className="exam-detail-item">
                  <span className="exam-detail-label">Seat Number</span>
                  <span className="exam-detail-value">
                    {ongoingExam.transaction_detail.seat_number}
                  </span>
                </div>
              </div>
            </div>

            <div className="exam-section">
              <h3>📄 Download Exam Case</h3>
              <p>
                Click the button below to download the exam case file. Make sure to read all instructions carefully before starting.
              </p>
              {ongoingExam.transaction_detail.case_file_url ? (
                <button
                  className="download-case-btn"
                  onClick={() => handleDownloadCase(
                    ongoingExam.transaction_detail.transaction_id,
                    `${ongoingExam.transaction_detail.subject_code}_Case.zip`
                  )}
                >
                  Download Case File
                </button>
              ) : (
                <p style={{ color: '#dc3545', fontStyle: 'italic' }}>
                  Case file not available yet. Please check back later.
                </p>
              )}
            </div>

            <div className="exam-section">
              <h3>📤 Upload Your Answer</h3>
              <p>
                Upload your answer file here. Your answer must be in .zip format. You can re-upload multiple times before finalizing.
              </p>
              
              {ongoingExam.transaction_detail.answer_file_path && (
                <div className="uploaded-file-info">
                  ✓ Answer file uploaded: {ongoingExam.transaction_detail.answer_file_path.split('/').pop()}
                </div>
              )}

              <div className="upload-section">
                <div className="file-input-wrapper">
                  <button
                    className="upload-btn"
                    onClick={handleUploadAnswer}
                    disabled={ongoingExam.transaction_detail.is_finalized || uploadingFile}
                  >
                    {uploadingFile ? "Uploading..." : "Choose & Upload ZIP File"}
                  </button>
                  
                  {ongoingExam.transaction_detail.answer_file_path && (
                    <button
                      className="download-answer-btn"
                      onClick={handleDownloadAnswer}
                    >
                      Download My Answer
                    </button>
                  )}
                </div>

                {ongoingExam.transaction_detail.is_finalized && (
                  <p style={{ color: '#28a745', fontWeight: 600 }}>
                    Your answer has been finalized. No further changes allowed.
                  </p>
                )}
              </div>
            </div>

            <div className="finalize-section">
              <h3 style={{ marginBottom: 16 }}>🔒 Finalize Your Answer</h3>
              <p style={{ marginBottom: 20, color: '#721c24' }}>
                <strong>Warning:</strong> Once you finalize your answer, you cannot make any more changes or upload new files. Please make sure you have uploaded your final answer before clicking this button.
              </p>
              <button
                className="finalize-btn"
                onClick={() => setShowFinalizeModal(true)}
                disabled={ongoingExam.transaction_detail.is_finalized || !ongoingExam.transaction_detail.answer_file_path}
              >
                {ongoingExam.transaction_detail.is_finalized ? "Already Finalized" : "Finalize My Answer"}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <p className="student-home-subtitle">
              Below are all your scheduled exam transactions. If you have an ongoing exam, it will appear at the top.
            </p>

            {transactions.length === 0 ? (
              <div className="empty-state">
                <p>You have no exam transactions yet.</p>
                <p>Your exam schedule will appear here once assigned by the coordinator.</p>
              </div>
            ) : (
              <div className="exam-table-wrapper">
                <table className="exam-table">
                  <thead>
                    <tr>
                      <th>Subject Code</th>
                      <th>Subject Name</th>
                      <th>Room</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Seat Number</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td>{tx.subject_code}</td>
                        <td>{tx.subject_name}</td>
                        <td>{tx.room_number} ({tx.campus})</td>
                        <td>{tx.exam_date}</td>
                        <td>{tx.start_time} - {tx.end_time}</td>
                        <td>{tx.seat_number}</td>
                        <td>
                          <span className={`status-badge status-${tx.is_finalized ? 'finalized' : 'assigned'}`}>
                            {tx.is_finalized ? 'Finalized' : 'Assigned'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {showFinalizeModal && (
          <div className="modal-overlay" onClick={() => setShowFinalizeModal(false)}>
            <div className="modal-container" onClick={(e) => e.stopPropagation()}>
              <h2 className="modal-header">Confirm Finalization</h2>
              <div className="modal-content">
                <p>
                  Are you absolutely sure you want to finalize your answer?
                </p>
                <p>
                  <strong>This action cannot be undone.</strong> After finalizing:
                </p>
                <ul style={{ paddingLeft: 20, marginTop: 8 }}>
                  <li>You cannot upload new answer files</li>
                  <li>You cannot modify your submitted answer</li>
                  <li>Your current answer will be marked as final</li>
                </ul>
              </div>
              <div className="modal-actions">
                <button className="btn-cancel" onClick={() => setShowFinalizeModal(false)}>
                  Cancel
                </button>
                <button className="btn-confirm" onClick={handleFinalizeAnswer}>
                  Yes, Finalize My Answer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}