import { invoke } from "@tauri-apps/api/core";

export async function apiGetSubjects(search?: string) {
  return await invoke("get_subjects", { search });
}