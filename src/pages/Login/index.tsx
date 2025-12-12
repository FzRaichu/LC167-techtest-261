import "./Login.css";
import { invoke } from "@tauri-apps/api/core";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../../assets/SR-Logo Transparant.png";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

//  const seedUsers = async () => {
//   try {
//     const result = await invoke('seed_users_from_graphql');
//     console.log('Seeding result:', result);
//   } catch (error) {
//     console.error('Seeding failed:', error);
//   }
// };

  const handleLogin = async () => {
    setError("");
    if(!username.trim() || !password.trim()){
      setError("Username and Password fields can't be empty");
      return;
    } 
    
    try {
      const user: any = await invoke("login", { username, password });
      if(user){
        if(user.role === "Student") navigate("/student/home");
        else if(user.role === "Exam Coordinator") navigate("/coordinator/home");
        else if(user.role === "Assistant") navigate("/assistant/home");
        else if(user.role === "Subject Development") navigate("/SubjectDevelopment/home");
      }

    } catch (err: any) {
      console.error(err);
      setError(err.toString());
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <img src={logo} alt="SR Exam Logo" className="login-logo" />
          <h1 className="login-title">LC167 - SR Exam</h1>
          <p className="login-subtitle">Sign in to continue</p>
        </div>

        <div className="login-field">
          <label>Username</label>
          <input
            type="text"
            value={username}
            placeholder="Enter your username"
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>

        <div className="login-field">
          <label>Password</label>
          <input
            type="password"
            value={password}
            placeholder="Enter your password"
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && <div className="login-error">{error}</div>}

        <button className="login-button" onClick={handleLogin}>Login</button>
        {/* <button className="login-button" onClick={seedUsers}>Seed Users from GraphQL</button> */}
      </div>
    </div>
  );
}