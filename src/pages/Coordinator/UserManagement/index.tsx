import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import Navbar from "../../../components/Navbar";
import "./UserManagement.css";

type User = {
  id?: number;
  bn_number: string;
  name: string;
  major: string;
  initial?: string;
  nim: string;
  role: string;
  hashed_password: string;
  created_at?: string;
  updated_at?: string;
};

const VALID_ROLES = [
  "Exam Coordinator",
  "Subject Development",
  "Assistant",
  "Student",
];

export default function CoordinatorUserManagement() {
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [editingRole, setEditingRole] = useState("");
  const [roleError, setRoleError] = useState<string | null>(null);
  const [updateLoading, setUpdateLoading] = useState(false);

  useEffect(() => {
    loadAllUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [searchQuery, roleFilter, allUsers]);

  const loadAllUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await invoke<User[]>("get_users_from_db");
      setAllUsers(result);
      setFilteredUsers(result);
    } catch (err: any) {
      console.error("Error loading users:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = [...allUsers];

    if (roleFilter !== "all") {
      filtered = filtered.filter((user) => user.role === roleFilter);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (user) =>
          user.name.toLowerCase().includes(query) ||
          (user.initial?.toLowerCase().includes(query)) ||
          user.nim.toLowerCase().includes(query)
      );
    }

    setFilteredUsers(filtered);
  };

  const handleEditClick = (user: User) => {
    setEditingUserId(user.id || null);
    setEditingRole(user.role);
    setRoleError(null);
  };

  const handleCancelEdit = () => {
    setEditingUserId(null);
    setEditingRole("");
    setRoleError(null);
  };

  const handleSaveRole = async (user: User) => {
    if (!editingRole.trim()) {
      setRoleError("Role cannot be empty");
      return;
    }

    if (!VALID_ROLES.includes(editingRole)) {
      setRoleError(`Role must be one of: ${VALID_ROLES.join(", ")}`);
      return;
    }

    try {
      setUpdateLoading(true);
      setRoleError(null);
      await invoke("update_user_role", {
        nim: user.nim,
        newRole: editingRole,
      });

      setAllUsers((prevUsers) =>
        prevUsers.map((u) =>
          u.nim === user.nim ? { ...u, role: editingRole } : u
        )
      );

      setEditingUserId(null);
      setEditingRole("");
    } catch (err: any) {
      console.error("Error updating role:", err);
      setRoleError(err.toString());
    } finally {
      setUpdateLoading(false);
    }
  };

  return (
    <div className="page-container">
      <Navbar />
      <div className="content-container">
        <div className="header-section">
          <h1 className="page-title">User Management</h1>
          <p className="page-description">
            View and manage all users in the system
          </p>
        </div>

        <div className="filters-section">
          <div className="filter-group">
            <label htmlFor="search">Search User</label>
            <input
              type="text"
              id="search"
              placeholder="Search by name, initial, or NIM..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label htmlFor="roleFilter">Filter by Role</label>
            <select
              id="roleFilter"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">All Roles</option>
              {VALID_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading && <div className="loading">Loading users...</div>}
        {error && <div className="error-message">{error}</div>}

        {!loading && !error && (
          <div className="table-container">
            <div className="table-header">
              <h3>All Users ({filteredUsers.length})</h3>
            </div>
            <table className="user-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Initial/NIM</th>
                  <th>BN Number</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="no-data">
                      No users found
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.nim} className="user-row">
                      <td>{user.name}</td>
                      <td>
                        {editingUserId === user.id ? (
                          <div className="role-edit-container">
                            <input
                              type="text"
                              value={editingRole}
                              onChange={(e) => setEditingRole(e.target.value)}
                              className="role-input"
                              disabled={updateLoading}
                              placeholder="Enter role..."
                            />
                            {roleError && (
                              <span className="role-error">{roleError}</span>
                            )}
                          </div>
                        ) : (
                          <span className="role-badge">{user.role}</span>
                        )}
                      </td>
                      <td>{user.initial || user.nim}</td>
                      <td>{user.bn_number}</td>
                      <td>
                        {editingUserId === user.id ? (
                          <div className="action-buttons">
                            <button
                              className="btn-save"
                              onClick={() => handleSaveRole(user)}
                              disabled={updateLoading}
                            >
                              {updateLoading ? "Saving..." : "Save"}
                            </button>
                            <button
                              className="btn-cancel"
                              onClick={handleCancelEdit}
                              disabled={updateLoading}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            className="btn-edit"
                            onClick={() => handleEditClick(user)}
                          >
                            Edit Role
                          </button>
                        )}
                      </td>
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
