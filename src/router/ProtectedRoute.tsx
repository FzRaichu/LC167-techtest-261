import {invoke} from "@tauri-apps/api/core";
import {Navigate} from "react-router-dom";
import { JSX, useEffect, useState } from "react";

export default function ProtectedRoute({children}: {children: JSX.Element}){
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        invoke("get_current_user")
        .then((u) => setUser(u))
        .finally(() => setLoading(false));
    }, []);

    if(loading){
        return <div>Loading...</div>;
    }
    if(!user){ return <Navigate to="/" />; }

    return children;
}