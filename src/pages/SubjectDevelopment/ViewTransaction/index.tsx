import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useNavigate } from "react-router-dom";
import Navbar from "../../../components/Navbar";
import "./ViewTransaction.css";

type TransactionView = {
  id: number;
  exam_date: string;
  room_number: string;
  campus: string;
  subject_code: string;
  subject_name: string;
  start_time: string;
  end_time: string;
  status: string;
  proctoring_assistants: string[];
  created_by_initial: string;
};

type TransactionFilter = {
  date_from: string | null;
  date_to: string | null;
  room_number: string | null;
  subject_code: string | null;
  subject_name: string | null;
  status: string | null;
  assistant_initial: string | null;
};

export default function SubjectDevelopmentViewTransaction() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<TransactionView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [roomFilter, setRoomFilter] = useState("");
  const [subjectCodeFilter, setSubjectCodeFilter] = useState("");
  const [subjectNameFilter, setSubjectNameFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [assistantFilter, setAssistantFilter] = useState("");

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      setError(null);

      const filter: TransactionFilter = {
        date_from: dateFrom || null,
        date_to: dateTo || null,
        room_number: roomFilter || null,
        subject_code: subjectCodeFilter || null,
        subject_name: subjectNameFilter || null,
        status: statusFilter || null,
        assistant_initial: assistantFilter || null,
      };

      const result = await invoke<TransactionView[]>("get_all_transactions", {
        filter,
      });

      setTransactions(result);
    } catch (err: any) {
      console.error("Error loading transactions:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilters = () => {
    loadTransactions();
  };

  const handleClearFilters = () => {
    setDateFrom("");
    setDateTo("");
    setRoomFilter("");
    setSubjectCodeFilter("");
    setSubjectNameFilter("");
    setStatusFilter("");
    setAssistantFilter("");
    
    setTimeout(() => {
      const filter: TransactionFilter = {
        date_from: null,
        date_to: null,
        room_number: null,
        subject_code: null,
        subject_name: null,
        status: null,
        assistant_initial: null,
      };

      invoke<TransactionView[]>("get_all_transactions", { filter })
        .then(setTransactions)
        .catch((err) => setError(err.toString()));
    }, 0);
  };

  const handleRowClick = (transactionId: number) => {
    navigate(`/subjectdevelopment/transaction-detail/${transactionId}`);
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

  const getStatusBadgeClass = (status: string) => {
    switch (status.toLowerCase()) {
      case "ongoing":
        return "status-badge status-ongoing";
      case "finished":
        return "status-badge status-finished";
      case "scheduled":
        return "status-badge status-scheduled";
      default:
        return "status-badge";
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="view-transaction-container">
          <div className="view-transaction-loading">Loading...</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="view-transaction-container">
        <div className="view-transaction-header">
          <h1>View All Transactions</h1>
          <p className="view-transaction-subtitle">
            View and filter all exam transactions
          </p>
        </div>

        {error && <div className="view-transaction-error">{error}</div>}

        <div className="filter-section">
          <h3>Filter Transactions</h3>
          <div className="filter-grid">
            <div className="filter-group">
              <label htmlFor="dateFrom">Date From</label>
              <input
                type="date"
                id="dateFrom"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="dateTo">Date To</label>
              <input
                type="date"
                id="dateTo"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="room">Room</label>
              <input
                type="text"
                id="room"
                placeholder="e.g., A101"
                value={roomFilter}
                onChange={(e) => setRoomFilter(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="subjectCode">Subject Code</label>
              <input
                type="text"
                id="subjectCode"
                placeholder="e.g., CS101"
                value={subjectCodeFilter}
                onChange={(e) => setSubjectCodeFilter(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="subjectName">Subject Name</label>
              <input
                type="text"
                id="subjectName"
                placeholder="e.g., Data Structures"
                value={subjectNameFilter}
                onChange={(e) => setSubjectNameFilter(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All</option>
                <option value="ongoing">Ongoing</option>
                <option value="finished">Finished</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="assistant">Proctoring Assistant</label>
              <input
                type="text"
                id="assistant"
                placeholder="e.g., JD"
                value={assistantFilter}
                onChange={(e) => setAssistantFilter(e.target.value)}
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
          </div>
        </div>

        <div className="results-section">
          <div className="results-header">
            <h3>
              Transactions ({transactions.length}{" "}
              {transactions.length === 1 ? "result" : "results"})
            </h3>
          </div>

          {transactions.length === 0 ? (
            <div className="no-transactions">
              <p>No transactions found matching the criteria.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="transactions-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Room</th>
                    <th>Subject Code</th>
                    <th>Subject Name</th>
                    <th>Time</th>
                    <th>Status</th>
                    <th>Proctoring Assistants</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      onClick={() => handleRowClick(transaction.id)}
                      className="transaction-row"
                    >
                      <td>{formatDate(transaction.exam_date)}</td>
                      <td>
                        {transaction.room_number}
                        <br />
                        <span className="campus-text">{transaction.campus}</span>
                      </td>
                      <td>{transaction.subject_code}</td>
                      <td>{transaction.subject_name}</td>
                      <td>
                        {formatTime(transaction.start_time)} -{" "}
                        {formatTime(transaction.end_time)}
                      </td>
                      <td>
                        <span className={getStatusBadgeClass(transaction.status)}>
                          {transaction.status}
                        </span>
                      </td>
                      <td>
                        {transaction.proctoring_assistants.length > 0 ? (
                          <div className="assistants-list">
                            {transaction.proctoring_assistants.map(
                              (assistant, idx) => (
                                <span key={idx} className="assistant-badge">
                                  {assistant}
                                </span>
                              )
                            )}
                          </div>
                        ) : (
                          <span className="no-assistants">No assistants</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
