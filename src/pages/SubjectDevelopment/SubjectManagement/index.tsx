import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import Navbar from "../../../components/Navbar";
import "./SubjectManagement.css";

type Subject = {
  subject_code: string;
  subject_name: string;
};

export default function SubjectDevelopmentSubjectManagement() {
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [filteredSubjects, setFilteredSubjects] = useState<Subject[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAllSubjects();
  }, []);

  useEffect(() => {
    filterSubjects();
  }, [searchQuery, allSubjects]);

  const loadAllSubjects = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await invoke<Subject[]>("gql_getge_all_subject");
      setAllSubjects(result);
      setFilteredSubjects(result);
    } catch (err: any) {
      console.error("Error loading subjects:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const filterSubjects = () => {
    if (!searchQuery.trim()) {
      setFilteredSubjects(allSubjects);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = allSubjects.filter(
      (subject) =>
        subject.subject_code.toLowerCase().includes(query) ||
        subject.subject_name.toLowerCase().includes(query)
    );
    setFilteredSubjects(filtered);
  };

  return (
    <div className="page-container">
      <Navbar />
      <div className="content-container">
        <div className="header-section">
          <h1 className="page-title">Subject Management</h1>
          <p className="page-description">
            View and manage all subjects in the system
          </p>
        </div>

        <div className="filters-section">
          <div className="filter-group">
            <label htmlFor="search">Search Subject</label>
            <input
              type="text"
              id="search"
              placeholder="Search by subject code or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {loading && <div className="loading">Loading subjects...</div>}
        {error && <div className="error-message">{error}</div>}

        {!loading && !error && (
          <div className="table-container">
            <div className="table-header">
              <h3>
                All Subjects ({filteredSubjects.length})
              </h3>
            </div>
            <table className="subject-table">
              <thead>
                <tr>
                  <th>Subject Code</th>
                  <th>Subject Name</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="no-data">
                      No subjects found
                    </td>
                  </tr>
                ) : (
                  filteredSubjects.map((subject) => (
                    <tr key={subject.subject_code} className="subject-row">
                      <td>{subject.subject_code}</td>
                      <td>{subject.subject_name}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
