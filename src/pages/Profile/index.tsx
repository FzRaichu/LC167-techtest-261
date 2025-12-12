import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import { logout } from "../../utils/logout";
import "./Profile.css";

type User = {
  id?: number;
  bn_number: string;
  name: string;
  major: string;
  initial?: string;
  nim: string;
  role: string;
  created_at?: string;
  updated_at?: string;
};

type SessionUser = {
  bn_number: string;
  name: string;
  major: string;
  initial?: string;
  nim: string;
  role: string;
};

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      setError(null);

      const sessionUser = await invoke<SessionUser>("get_current_user");
      
      if (!sessionUser) {
        setError("No user session found");
        return;
      }

      const profile = await invoke<User>("get_user_profile", {
        nim: sessionUser.nim,
      });

      setUser(profile);
    } catch (err: any) {
      console.error("Error loading profile:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);
    if (!oldPassword || !newPassword || !confirmPassword) {
      setPasswordError("All fields must be filled out");
      return;
    }

    if (newPassword === oldPassword) {
      setPasswordError("New password must be different from old password");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirm password do not match");
      return;
    }

    try {
      setChangingPassword(true);

      const isValidOldPassword = await invoke<boolean>("verify_user_password_local", {
        nim: user?.nim,
        password: oldPassword,
      });

      if (!isValidOldPassword) {
        setPasswordError("Old password is incorrect");
        return;
      }

      await invoke("update_user_password", {
        nim: user?.nim,
        newPassword: newPassword,
      });

      setPasswordSuccess("Password updated successfully!");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      console.error("Error changing password:", err);
      setPasswordError(err.toString());
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = async () => {
        await logout();
        navigate("/", { replace: true });
    };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    try {
      return new Date(dateString).toLocaleString();
    } catch {
      return dateString;
    }
  };

  return (
    <div className="page-container">
      <Navbar />
      <div className="content-container">
        <div className="header-section">
          <h1 className="page-title">My Profile</h1>
          <p className="page-description">View and manage your account information</p>
        </div>

        {loading && <div className="loading">Loading profile...</div>}
        {error && <div className="error-message">{error}</div>}

        {!loading && !error && user && (
          <>
            <div className="profile-section">
              <h2 className="section-title">Personal Information</h2>
              <div className="info-grid">
                <div className="info-item">
                  <label className="info-label">Full Name</label>
                  <div className="info-value">{user.name}</div>
                </div>

                <div className="info-item">
                  <label className="info-label">NIM</label>
                  <div className="info-value">{user.nim}</div>
                </div>

                <div className="info-item">
                  <label className="info-label">BN Number</label>
                  <div className="info-value">{user.bn_number}</div>
                </div>

                <div className="info-item">
                  <label className="info-label">Role</label>
                  <div className="info-value">
                    <span className="role-badge">{user.role}</span>
                  </div>
                </div>

                <div className="info-item">
                  <label className="info-label">Major</label>
                  <div className="info-value">{user.major}</div>
                </div>

                {user.initial && (
                  <div className="info-item">
                    <label className="info-label">Initial</label>
                    <div className="info-value">{user.initial}</div>
                  </div>
                )}

                <div className="info-item">
                  <label className="info-label">Account Created</label>
                  <div className="info-value">{formatDate(user.created_at)}</div>
                </div>

                <div className="info-item">
                  <label className="info-label">Last Updated</label>
                  <div className="info-value">{formatDate(user.updated_at)}</div>
                </div>
              </div>
            </div>

            <div className="profile-section">
              <h2 className="section-title">Change Password</h2>
              <form onSubmit={handlePasswordChange} className="password-form">
                {passwordError && (
                  <div className="error-message">{passwordError}</div>
                )}
                {passwordSuccess && (
                  <div className="success-message">{passwordSuccess}</div>
                )}

                <div className="form-group">
                  <label htmlFor="oldPassword">Old Password</label>
                  <input
                    type="password"
                    id="oldPassword"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder="Enter your current password"
                    disabled={changingPassword}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="newPassword">New Password</label>
                  <input
                    type="password"
                    id="newPassword"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter your new password"
                    disabled={changingPassword}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="confirmPassword">Confirm New Password</label>
                  <input
                    type="password"
                    id="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your new password"
                    disabled={changingPassword}
                  />
                </div>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={changingPassword}
                >
                  {changingPassword ? "Changing Password..." : "Change Password"}
                </button>
              </form>
            </div>

            <div className="profile-section logout-section">
              <h2 className="section-title">Session Management</h2>
              <p className="logout-description">
                Log out of your account to end your current session.
              </p>
              <button onClick={handleLogout} className="btn-logout">
                Log Out
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
