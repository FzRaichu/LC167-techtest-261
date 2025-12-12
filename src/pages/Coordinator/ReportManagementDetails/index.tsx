import { useEffect, useState } from "react";
import { invoke, convertFileSrc } from "@tauri-apps/api/core";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../../../components/Navbar";
import Modal from "../../../components/common/Modal";
import "./ReportManagementDetails.css";

type ReportTransaction = {
  id: number;
  subject_code: string;
  subject_name: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  room_number: string;
  campus: string;
  proctoring_assistants: string[];
  report_count: number;
};

type ReportDetail = {
  id: number;
  transaction_id: number;
  student_nim: string;
  student_name: string;
  seat_number: string;
  offense_type: string;
  description: string;
  evidence_paths: string | null;
  created_at: string;
};

type TransactionReportDetail = {
  transaction: ReportTransaction;
  reports: ReportDetail[];
};

export default function CoordinatorReportManagementDetails() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<TransactionReportDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadReportDetails();
    }
  }, [id]);

  const loadReportDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await invoke<TransactionReportDetail>(
        "get_transaction_reports",
        {
          transactionId: parseInt(id!),
        }
      );
      setData(result);
    } catch (err: any) {
      console.error("Error loading report details:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/coordinator/report-management");
  };

  const handleImageClick = (imagePath: string) => {
    setSelectedImage(imagePath);
  };

  const closeImageModal = () => {
    setSelectedImage(null);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (timeStr: string) => {
    if (!timeStr) return "";
    const parts = timeStr.split(":");
    return `${parts[0]}:${parts[1]}`;
  };

  const parseEvidencePaths = (paths: string | null): string[] => {
    if (!paths) return [];
    try {
      return JSON.parse(paths);
    } catch {
      return paths.split(",").map((p) => p.trim()).filter((p) => p);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <Navbar />
        <div className="content-container">
          <div className="loading-message">Loading report details...</div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page-container">
        <Navbar />
        <div className="content-container">
          <div className="error-message">
            <p>Error: {error || "Failed to load report details"}</p>
            <button onClick={loadReportDetails} className="retry-button">
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Navbar />
      <div className="content-container">
        <div className="header-section">
          <button className="back-button" onClick={handleBack}>
            ← Back to Report Management
          </button>
          <h1 className="page-title">Report Management Details</h1>
        </div>

        <div className="transaction-info-card">
          <h2 className="card-title">Transaction Information</h2>
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Subject Code:</span>
              <span className="info-value">{data.transaction.subject_code}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Subject Name:</span>
              <span className="info-value">{data.transaction.subject_name}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Proctoring Assistant:</span>
              <span className="info-value">
                {data.transaction.proctoring_assistants.join(", ")}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Date:</span>
              <span className="info-value">
                {formatDate(data.transaction.exam_date)}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Room:</span>
              <span className="info-value">
                {data.transaction.room_number} ({data.transaction.campus})
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Time:</span>
              <span className="info-value">
                {formatTime(data.transaction.start_time)} -{" "}
                {formatTime(data.transaction.end_time)}
              </span>
            </div>
          </div>
        </div>

        <div className="reports-section">
          <h2 className="section-title">
            Student Reports ({data.reports.length})
          </h2>
          <div className="table-section">
            <table className="data-table">
              <thead>
                <tr>
                  <th>NIM</th>
                  <th>Student Name</th>
                  <th>Seat</th>
                  <th>Notes/Description</th>
                  <th>Evidence Photos</th>
                </tr>
              </thead>
              <tbody>
                {data.reports.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="no-data">
                      No reports found
                    </td>
                  </tr>
                ) : (
                  data.reports.map((report) => {
                    const evidencePaths = parseEvidencePaths(
                      report.evidence_paths
                    );
                    return (
                      <tr key={report.id}>
                        <td>{report.student_nim}</td>
                        <td>{report.student_name}</td>
                        <td>{report.seat_number}</td>
                        <td className="description-cell">
                          <div className="offense-type">{report.offense_type}</div>
                          <div className="description-text">{report.description}</div>
                        </td>
                        <td>
                          {evidencePaths.length > 0 ? (
                            <div className="evidence-thumbnails">
                              {evidencePaths.map((path, index) => (
                                <img
                                  key={index}
                                  src={convertFileSrc(path)}
                                  alt={`Evidence ${index + 1}`}
                                  className="evidence-thumbnail"
                                  onClick={() => handleImageClick(path)}
                                  title="Click to view larger"
                                />
                              ))}
                            </div>
                          ) : (
                            <span className="no-evidence">No evidence</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selectedImage && (
        <Modal isOpen={true} onClose={closeImageModal} title="Evidence Photo">
          <div className="image-modal-content">
            <img
              src={convertFileSrc(selectedImage)}
              alt="Evidence"
              className="evidence-large-image"
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
