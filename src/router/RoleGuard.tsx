import {invoke} from "@tauri-apps/api/core";
import {Navigate} from "react-router-dom";
import { JSX, useEffect, useState } from "react";

export default function RoleGuard({children, allowedRoles}: {children: JSX.Element, allowedRoles: string[]}){
    const [role, setRole] = useState<string | null>(null);

    useEffect(() => {
        invoke("get_current_user")
        .then((u: any) => {
            if(u && u.role){
                setRole(u.role);
            } else {
                setRole(null);
            }
        });
    }, []);

    if(role === null) return <div>Loading...</div>;
    if(!allowedRoles.includes(role)){
        return <Navigate to="/" replace />;
    }

    return children;
}