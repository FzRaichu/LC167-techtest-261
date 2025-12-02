import {invoke} from "@tauri-apps/api/core";

export async function logout() {
    await invoke("logout");
}