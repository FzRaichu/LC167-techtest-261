import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../../../components/Navbar";
import "./TransactionDetail.css";

type TransactionDetail = {
  id: number;
  subject_code: string;
  subject_name: string;
  class_codes: string[];
  exam_date: string;
  start_time: string;
  end_time: string;
  room_number: string;
  campus: string;
  status: string;
  created_by_initial: string;
  case_file_url: string | null;
  student_count: number;
  assistant_count: number;
};

export default function CoordinatorTransactionDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [transaction, setTransaction] = useState<TransactionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [uploadingCase, setUploadingCase] = useState(false);

  useEffect(() => {
    if (id) {
      loadTransaction();
    }
  }, [id]);

  const loadTransaction = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await invoke<TransactionDetail>("get_transaction_detail", {
        transactionId: parseInt(id!),
      });
      setTransaction(result);
    } catch (err: any) {
      console.error("Error loading transaction:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const handleUploadCase = async () => {
    try {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".zip";

      input.onchange = async (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.name.toLowerCase().endsWith(".zip")) {
          setError("Only .zip files are allowed");
          return;
        }

        try {
          setUploadingCase(true);
          setError(null);

          const arrayBuffer = await file.arrayBuffer();
          const uint8Array = new Uint8Array(arrayBuffer);
          const fileData = Array.from(uint8Array);

          await invoke("upload_case_file", {
            transactionId: parseInt(id!),
            fileName: file.name,
            fileData,
          });

          setSuccess("Case file uploaded successfully!");
          await loadTransaction();
        } catch (err: any) {
          console.error("Error uploading case:", err);
          setError(err.toString());
        } finally {
          setUploadingCase(false);
        }
      };

      input.click();
    } catch (err: any) {
      console.error("Error uploading file:", err);
      setError(err.toString());
    }
  };

  const handleDownloadCase = async () => {
    try {
      setError(null);

      const fileData = await invoke<number[] | null>("download_case_file", {
        transactionId: parseInt(id!),
      });

      if (fileData && fileData.length > 0) {
        const uint8Array = new Uint8Array(fileData);
        const blob = new Blob([uint8Array], { type: "application/zip" });
        const url = window.URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = `case_${transaction?.subject_code}.zip`;
        link.style.display = "none";

        document.body.appendChild(link);

        setTimeout(() => {
          link.click();
          setTimeout(() => {
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
          }, 100);
        }, 0);

        setSuccess("Case file downloaded successfully!");
      } else {
        setError("No case file data received");
      }
    } catch (err: any) {
      console.error("Error downloading case:", err);
      setError(err.toString());
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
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
        <div className="transaction-detail-container">
          <div className="transaction-detail-loading">Loading...</div>
        </div>
      </>
    );
  }

  if (!transaction) {
    return (
      <>
        <Navbar />
        <div className="transaction-detail-container">
          <div className="transaction-detail-error">Transaction not found</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="transaction-detail-container">
        <div className="transaction-detail-header">
          <button
            onClick={() => navigate(-1)}
            className="transaction-detail-back-btn"
          >
            ← Back
          </button>
          <h1>Transaction Detail</h1>
        </div>

        {error && (
          <div className="transaction-detail-alert transaction-detail-alert-error">
            {error}
          </div>
        )}

        {success && (
          <div className="transaction-detail-alert transaction-detail-alert-success">
            {success}
          </div>
        )}

        <div className="transaction-detail-card">
          <div className="transaction-detail-section">
            <h2>Exam Information</h2>
            <div className="transaction-detail-grid">
              <div className="transaction-detail-item">
                <span className="transaction-detail-label">Subject Code</span>
                <span className="transaction-detail-value">
                  {transaction.subject_code}
                </span>
              </div>
              <div className="transaction-detail-item">
                <span className="transaction-detail-label">Subject Name</span>
                <span className="transaction-detail-value">
                  {transaction.subject_name}
                </span>
              </div>
              <div className="transaction-detail-item">
                <span className="transaction-detail-label">Classes</span>
                <span className="transaction-detail-value">
                  {transaction.class_codes.join(", ")}
                </span>
              </div>
              <div className="transaction-detail-item">
                <span className="transaction-detail-label">Status</span>
                <span
                  className={`transaction-detail-status transaction-detail-status-${transaction.status.toLowerCase()}`}
                >
                  {transaction.status}
                </span>
              </div>
            </div>
          </div>

          <div className="transaction-detail-section">
            <h2>Schedule Details</h2>
            <div className="transaction-detail-grid">
              <div className="transaction-detail-item">
                <span className="transaction-detail-label">Exam Date</span>
                <span className="transaction-detail-value">
                  {formatDate(transaction.exam_date)}
                </span>
              </div>
              <div className="transaction-detail-item">
                <span className="transaction-detail-label">Time</span>
                <span className="transaction-detail-value">
                  {formatTime(transaction.start_time)} -{" "}
                  {formatTime(transaction.end_time)}
                </span>
              </div>
              <div className="transaction-detail-item">
                <span className="transaction-detail-label">Room</span>
                <span className="transaction-detail-value">
                  {transaction.room_number}
                </span>
              </div>
              <div className="transaction-detail-item">
                <span className="transaction-detail-label">Campus</span>
                <span className="transaction-detail-value">
                  {transaction.campus}
                </span>
              </div>
            </div>
          </div>

          <div className="transaction-detail-section">
            <h2>Participants</h2>
            <div className="transaction-detail-grid">
              <div className="transaction-detail-item">
                <span className="transaction-detail-label">Students</span>
                <span className="transaction-detail-value transaction-detail-count">
                  {transaction.student_count}
                </span>
              </div>
              <div className="transaction-detail-item">
                <span className="transaction-detail-label">Assistants</span>
                <span className="transaction-detail-value transaction-detail-count">
                  {transaction.assistant_count}
                </span>
              </div>
              <div className="transaction-detail-item">
                <span className="transaction-detail-label">Created By</span>
                <span className="transaction-detail-value">
                  {transaction.created_by_initial}
                </span>
              </div>
            </div>
          </div>

          <div className="transaction-detail-section">
            <h2>Case File Management</h2>
            <p className="transaction-detail-description">
              Upload or download the exam case file (.zip format only)
            </p>

            <div className="transaction-detail-actions">
              <button
                onClick={handleUploadCase}
                disabled={uploadingCase}
                className="transaction-detail-btn transaction-detail-btn-primary"
              >
                {uploadingCase ? "Uploading..." : "Upload Case File"}
              </button>

              {transaction.case_file_url && (
                <button
                  onClick={handleDownloadCase}
                  className="transaction-detail-btn transaction-detail-btn-secondary"
                >
                  Download Case File
                </button>
              )}
            </div>

            {transaction.case_file_url && (
              <div className="transaction-detail-file-info">
                <span className="transaction-detail-file-icon">📎</span>
                <span className="transaction-detail-file-text">
                  Case file uploaded
                </span>
              </div>
            )}

            {!transaction.case_file_url && (
              <div className="transaction-detail-no-file">
                No case file uploaded yet
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
