import "./Navbar.css";
import { useNavigate } from "react-router-dom";
import { logout } from "../../utils/logout";
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Link } from "react-router-dom";

export default function Navbar() {
    const navigate = useNavigate();
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        invoke("get_current_user").then((u) => {
            setUser(u);
        });
    }, []);

    const studentMenu = [
        { to: "/student/home", label: "Dashboard" },
        // { to: "/student/schedule", label: "Exam Schedule" },
        // { to: "/student/history", label: "History" },
    ];

    const assistantMenu = [
        { to: "/assistant/home", label: "Dashboard" },
        // { to: "/assistant/proctor", label: "Proctor Tasks" },
        // { to: "/assistant/reports", label: "Reports" },
    ];

    const coordinatorMenu = [
        { to: "/coordinator/home", label: "Dashboard" },
        { to: "/coordinator/studentscheduler", label: "Student Scheduler" },
        { to: "/coordinator/assistantscheduler", label: "Assistant Scheduler" },
        { to: "/coordinator/view-transaction", label: "View Transactions" },
        { to: "/coordinator/view-schedule", label: "View Schedule" },
        { to: "/coordinator/subject-management", label: "Subject Management" },
        { to: "/coordinator/user-management", label: "User Management" },
        { to: "/coordinator/room-management", label: "Room Management" },
        // { to: "/coordinator/statistics", label: "Statistics" },
    ];

    const subdevMenu = [
        { to: "/subjectdevelopment/home", label: "Dashboard" },
        { to: "/subjectdevelopment/view-transaction", label: "View Transactions" },
        { to: "/subjectdevelopment/subject-management", label: "Subject Management" },
    ];

    const getMenuByRole = () => {
        if (!user) return [];
        switch (user.role) {
            case "Student":
                return studentMenu;
            case "Assistant":
                return assistantMenu;
            case "Exam Coordinator":
                return coordinatorMenu;
            case "Subject Development":
                return subdevMenu;
            default:
                return [];
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate("/", { replace: true });
    };

    const getDisplayId = () => {
        if (!user) return "";
        return user.initial || user.nim || user.bn_number;
    };

    return (
        <nav className="navbar">   

            <div className="navbar-left">
                <div className="navbar-logo">LC167 - SR Exam</div>
                <div className="navbar-tabs">
                    {getMenuByRole().map((item, index) => (
                        <Link key={index} to={item.to} className="navbar-tab">
                            {item.label}
                        </Link>
                    ))}
                </div>
            </div>

            <div className="navbar-right">
                {user && (
                    <div className="navbar-profile">
                        <div className="profile-icon">
                            {user.name?.charAt(0).toUpperCase()}
                        </div>
                        <div className="profile-info">
                            <span className="profile-id">{getDisplayId()}</span>
                            <span className="profile-name">{user.name}</span>
                        </div>
                    </div>
                )}
                <button className="navbar-logout" onClick={handleLogout}>
                    Logout
                </button>
            </div>
        </nav>
    );
}