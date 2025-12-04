import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import Navbar from "../../../components/Navbar";
import "./AssistantScheduler.css";

type TransactionInfo = {
  id: number;
  subject_code: string;
  subject_name: string;
  class_codes: string[];
  exam_date: string;
  start_time: string;
  end_time: string;
  room_number: string;
  campus: string;
};

type AssistantInfo = {
  nim: string;
  name: string;
  initial: string;
  generation: string;
};

type AllocationResult = {
  transaction_id: number;
  subject_code: string;
  subject_name: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  assistant_nim: string;
  assistant_name: string;
  assistant_initial: string;
  workload_hours: number;
  current_total_workload: number;
};

type FailedAllocation = {
  transaction_id: number;
  subject_code: string;
  assistant_nim: string;
  assistant_name: string;
  reason: string;
};

type AllocationResponse = {
  successful: AllocationResult[];
  failed: FailedAllocation[];
};

export default function AssistantSchedulerPage() {
  const [transactions, setTransactions] = useState<TransactionInfo[]>([]);
  const [assistants, setAssistants] = useState<AssistantInfo[]>([]);
  const [generations, setGenerations] = useState<string[]>([]);

  const [selectedTransactions, setSelectedTransactions] = useState<number[]>([]);
  const [selectedAssistants, setSelectedAssistants] = useState<string[]>([]);
  const [selectedGeneration, setSelectedGeneration] = useState<string>("");

  const [allocationResult, setAllocationResult] = useState<AllocationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const txs = (await invoke("get_confirmed_transactions")) as TransactionInfo[];
      setTransactions(txs);

      const users = (await invoke("get_users_from_db")) as any[];
      const assistantList: AssistantInfo[] = users
        .filter((u) => u.role === "Assistant")
        .map((u) => ({
          nim: u.nim,
          name: u.name,
          initial: u.initial || "",
          generation: u.initial && u.initial.length >= 4 ? u.initial.substring(2) : "",
        }));

      setAssistants(assistantList);

      const uniqueGens = Array.from(new Set(assistantList.map((a) => a.generation))).sort();
      setGenerations(uniqueGens);
    } catch (err) {
      console.error("Error loading data:", err);
      setError("Failed to load transactions or assistants. Please try again.");
    }
  };

  const toggleTransaction = (id: number) => {
    setSelectedTransactions((prev) =>
      prev.includes(id) ? prev.filter((tid) => tid !== id) : [...prev, id]
    );
  };

  const toggleAssistant = (nim: string) => {
    setSelectedAssistants((prev) =>
      prev.includes(nim) ? prev.filter((n) => n !== nim) : [...prev, nim]
    );
  };

  const handleGenerationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const gen = e.target.value;
    setSelectedGeneration(gen);

    if (gen) {
      const assistantsInGen = assistants.filter((a) => a.generation === gen);
      setSelectedAssistants(assistantsInGen.map((a) => a.nim));
    } else {
      setSelectedAssistants([]);
    }
  };

  const handleRunAllocation = async () => {
    if (selectedTransactions.length === 0) {
      setError("Please select at least one transaction.");
      return;
    }

    if (selectedAssistants.length === 0) {
      setError("Please select at least one assistant.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const result = (await invoke("allocate_assistants_to_transactions", {
        transactionIds: selectedTransactions,
        assistantNims: selectedAssistants,
      })) as AllocationResponse;

      setAllocationResult(result);
    } catch (err: any) {
      console.error("Error running allocation:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAllocations = async () => {
    if (!allocationResult || allocationResult.successful.length === 0) {
      setError("No successful allocations to confirm.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const count = (await invoke("confirm_assistant_allocations", {
        allocations: allocationResult.successful,
      })) as number;

      alert(`Successfully assigned ${count} proctors to exams.`);
      
      setSelectedTransactions([]);
      setSelectedAssistants([]);
      setSelectedGeneration("");
      setAllocationResult(null);
      
      await loadData();
    } catch (err: any) {
      console.error("Error confirming allocations:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="exam-scheduler-container">
        <div className="exam-scheduler-header">
          <h1 className="exam-scheduler-title">Exam Scheduler for Assistant (Proctor Allocation)</h1>
        </div>
        <p className="exam-scheduler-subtitle">
          Select transactions and assistants to allocate proctors intelligently based on workload and constraints.
        </p>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

      <div className="selection-panels">
        <div className="selection-panel">
          <h3>Select Transactions (Exams)</h3>
          <div className="selection-list">
            {transactions.length === 0 && <p>No confirmed transactions available.</p>}
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className={`selection-item ${
                  selectedTransactions.includes(tx.id) ? "selected-transaction" : ""
                }`}
                onClick={() => toggleTransaction(tx.id)}
              >
                <input
                  type="checkbox"
                  checked={selectedTransactions.includes(tx.id)}
                  onChange={() => toggleTransaction(tx.id)}
                />
                <strong>
                  {tx.subject_code} - {tx.subject_name}
                </strong>
                <br />
                <small>
                  Classes: {tx.class_codes.join(", ")}
                  <br />
                  Date: {tx.exam_date} | Time: {tx.start_time} - {tx.end_time}
                  <br />
                  Room: {tx.room_number} ({tx.campus})
                </small>
              </div>
            ))}
          </div>
          <p className="selection-counter">
            Selected: <strong>{selectedTransactions.length}</strong> transaction(s)
          </p>
        </div>

        <div className="selection-panel">
          <h3>Select Assistants (Proctors)</h3>

          <div className="form-group">
            <label>Filter by Generation</label>
            <select
              value={selectedGeneration}
              onChange={handleGenerationChange}
            >
              <option value="">-- All Generations --</option>
              {generations.map((gen) => (
                <option key={gen} value={gen}>
                  Generation {gen}
                </option>
              ))}
            </select>
          </div>

          <div className="selection-list">
            {assistants.length === 0 && <p>No assistants available.</p>}
            {assistants
              .filter((a) => !selectedGeneration || a.generation === selectedGeneration)
              .map((assistant) => (
                <div
                  key={assistant.nim}
                  className={`selection-item ${
                    selectedAssistants.includes(assistant.nim) ? "selected-assistant" : ""
                  }`}
                  onClick={() => toggleAssistant(assistant.nim)}
                >
                  <input
                    type="checkbox"
                    checked={selectedAssistants.includes(assistant.nim)}
                    onChange={() => toggleAssistant(assistant.nim)}
                    style={{ marginRight: 8 }}
                  />
                  <strong>{assistant.name}</strong> ({assistant.initial})
                  <br />
                  <small>
                    NIM: {assistant.nim} | Gen: {assistant.generation}
                  </small>
                </div>
              ))}
          </div>
          <p style={{ marginTop: 8, fontSize: 14 }}>
            Selected: <strong>{selectedAssistants.length}</strong> assistant(s)
          </p>
        </div>
      </div>

      <button
        className="btn-primary"
        onClick={handleRunAllocation}
        disabled={loading || selectedTransactions.length === 0 || selectedAssistants.length === 0}
      >
        {loading ? "Running Algorithm..." : "Run Allocation Algorithm"}
      </button>

      {allocationResult && (
        <div className="exam-table-wrapper">
          <h2 className="exam-scheduler-title">Allocation Results</h2>

          {allocationResult.successful.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <h3 style={{ color: "#28a745", marginBottom: 16 }}>
                ✓ Successful Allocations ({allocationResult.successful.length})
              </h3>
              <table className="exam-table">
                <thead className="success">
                  <tr>
                    <th>Transaction ID</th>
                    <th>Subject</th>
                    <th>Date & Time</th>
                    <th>Assistant</th>
                    <th>Initial</th>
                    <th>Workload (+h)</th>
                    <th>Total Workload</th>
                  </tr>
                </thead>
                <tbody>
                  {allocationResult.successful.map((result, idx) => (
                    <tr key={idx}>
                      <td style={{ padding: 8, border: "1px solid #ccc", textAlign: "center" }}>
                        {result.transaction_id}
                      </td>
                      <td style={{ padding: 8, border: "1px solid #ccc" }}>
                        {result.subject_code} - {result.subject_name}
                      </td>
                      <td style={{ padding: 8, border: "1px solid #ccc" }}>
                        {result.exam_date}
                        <br />
                        {result.start_time} - {result.end_time}
                      </td>
                      <td>{result.assistant_name}<br /><small>({result.assistant_nim})</small></td>
                      <td>{result.assistant_initial}</td>
                      <td>+{result.workload_hours}h</td>
                      <td>{result.current_total_workload}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <button
                className="btn-success"
                onClick={handleConfirmAllocations}
                disabled={loading}
                style={{ marginTop: 16 }}
              >
                {loading ? "Saving..." : "Confirm & Save Allocations"}
              </button>
            </div>
          )}

          {allocationResult.failed.length > 0 && (
            <div>
              <h3 style={{ color: "#dc3545", marginBottom: 16 }}>
                ✗ Failed Allocations ({allocationResult.failed.length})
              </h3>
              <table className="exam-table">
                <thead className="failed">
                  <tr>
                    <th>Transaction ID</th>
                    <th>Subject</th>
                    <th>Assistant</th>
                    <th>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {allocationResult.failed.map((failed, idx) => (
                    <tr key={idx}>
                      <td>{failed.transaction_id}</td>
                      <td>{failed.subject_code}</td>
                      <td>{failed.assistant_name} ({failed.assistant_nim})</td>
                      <td>{failed.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
}
