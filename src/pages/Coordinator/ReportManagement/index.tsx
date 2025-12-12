import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useNavigate } from "react-router-dom";
import Navbar from "../../../components/Navbar";
import "./ReportManagement.css";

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

type ReportFilter = {
  exam_date: string | null;
  room_number: string | null;
  assistant_initial: string | null;
  subject_name: string | null;
};

export default function CoordinatorReportManagement() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<ReportTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dateFilter, setDateFilter] = useState("");
  const [roomFilter, setRoomFilter] = useState("");
  const [assistantFilter, setAssistantFilter] = useState("");
  const [subjectNameFilter, setSubjectNameFilter] = useState("");

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      setError(null);

      const filter: ReportFilter = {
        exam_date: dateFilter || null,
        room_number: roomFilter || null,
        assistant_initial: assistantFilter || null,
        subject_name: subjectNameFilter || null,
      };

      const data = await invoke<ReportTransaction[]>(
        "get_transactions_with_reports",
        { filter }
      );
      setTransactions(data);
    } catch (err) {
      setError(err as string);
      console.error("Failed to load transactions:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilters = () => {
    loadTransactions();
  };

  const handleClearFilters = () => {
    setDateFilter("");
    setRoomFilter("");
    setAssistantFilter("");
    setSubjectNameFilter("");

    setTimeout(() => {
      const filter: ReportFilter = {
        exam_date: null,
        room_number: null,
        assistant_initial: null,
        subject_name: null,
      };

      invoke<ReportTransaction[]>("get_transactions_with_reports", { filter })
        .then((data) => setTransactions(data))
        .catch((err) => setError(err as string));
    }, 0);
  };

  const handleRowClick = (transactionId: number) => {
    navigate(`/coordinator/report-detail/${transactionId}`);
  }; 

  if (loading) {
    return (
      <div className="page-container">
        <Navbar />
        <div className="content-container">
          <div className="loading-message">Loading report data...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Navbar />
      <div className="content-container">
        <div className="header-section">
          <h1 className="page-title">Report Management</h1>
          <p className="page-description">
            View all incoming reports from proctoring assistants
          </p>
        </div>

        {error && (
          <div className="error-message">
            <p>Error: {error}</p>
            <button onClick={loadTransactions} className="retry-button">
              Retry
            </button>
          </div>
        )}

        <div className="filters-section">
          <div className="filters-grid">
            <div className="filter-group">
              <label>Date</label>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="filter-input"
              />
            </div>

            <div className="filter-group">
              <label>Room</label>
              <input
                type="text"
                value={roomFilter}
                onChange={(e) => setRoomFilter(e.target.value)}
                placeholder="Search by room..."
                className="filter-input"
              />
            </div>

            <div className="filter-group">
              <label>Proctoring Assistant</label>
              <input
                type="text"
                value={assistantFilter}
                onChange={(e) => setAssistantFilter(e.target.value)}
                placeholder="Search by assistant..."
                className="filter-input"
              />
            </div>

            <div className="filter-group">
              <label>Subject Name</label>
              <input
                type="text"
                value={subjectNameFilter}
                onChange={(e) => setSubjectNameFilter(e.target.value)}
                placeholder="Search by subject..."
                className="filter-input"
              />
            </div>
          </div>

          <div className="filter-actions">
            <button className="btn-apply" onClick={handleApplyFilters}>
              Apply Filters
            </button>
            <button className="btn-clear" onClick={handleClearFilters}>
              Clear Filters
            </button>
            <span className="results-count">
              Showing {transactions.length} transaction(s)
            </span>
          </div>
        </div>

        <div className="table-section">
          {transactions.length === 0 ? (
            <div className="no-data-message">
              No reports match the selected filters.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subject Code</th>
                  <th>Subject Name</th>
                  <th>Date</th>
                  <th>Room</th>
                  <th>Campus</th>
                  <th>Proctoring Assistants</th>
                  <th>Report Count</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => (
                  <tr
                    key={transaction.id}
                    onClick={() => handleRowClick(transaction.id)}
                    className="clickable-row"
                  >
                    <td>{transaction.subject_code}</td>
                    <td>{transaction.subject_name}</td>
                    <td>{new Date(transaction.exam_date).toLocaleDateString()}</td>
                    <td>{transaction.room_number}</td>
                    <td>{transaction.campus}</td>
                    <td>
                      <div className="assistant-list">
                        {transaction.proctoring_assistants.map((assistant, idx) => (
                          <span key={idx} className="assistant-badge">
                            {assistant}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <span className="report-count-badge">
                        {transaction.report_count}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
