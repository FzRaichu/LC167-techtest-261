use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct User {
    pub bn_number: String,
    pub name: String,
    pub major: String,
    pub initial: Option<String>,
    pub nim: String,
    pub role: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Enrollment {
    pub nim: String,
    pub subject_code: String,
    pub class_code: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Room {
    pub room_number: String,
    pub campus: String,
    pub room_capacity: i32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Subject {
    pub subject_code: String,
    pub subject_name: String,
}

#[derive(Debug, Deserialize)]
pub struct AllUserResponse {
    #[serde(rename = "getAllUser")]
    pub get_all_user: Vec<User>,
}

#[derive(Debug, Deserialize)]
pub struct UserData {
    #[serde(rename = "getUserByNIM")]
    pub get_user_by_nim: Option<User>,
    #[serde(rename = "getUserByInitial")]
    pub get_user_by_initial: Option<User>,
}

#[derive(Debug, Deserialize)]
pub struct PasswordNIM {
    #[serde(rename = "getPasswordByNIM")]
    pub get_password_by_nim: String,
}

#[derive(Debug, Deserialize)]
pub struct PasswordInitial {
    #[serde(rename = "getPasswordByInitial")]
    pub get_password_by_initial: String,
}

#[derive(Debug, Deserialize)]
pub struct RoleInitial {
    #[serde(rename = "getRoleByInitial")]
    pub get_role_by_initial: String,
}

#[derive(Debug, Deserialize)]
pub struct RoleNIM {
    #[serde(rename = "getRoleByNIM")]
    pub get_role_by_nim: String,
}

#[derive(Debug, Deserialize)]
pub struct UserWithRoleResponse {
    #[serde(rename = "getUserWithRole")]
    pub get_user_with_role: Vec<User>,
}

#[derive(Debug, Deserialize)]
pub struct AllEnrollmentResponse {
    #[serde(rename = "getAllEnrollment")]
    pub get_all_enrollment: Vec<Enrollment>,
}

#[derive(Debug, Deserialize)]
pub struct EnrollmentByNIMResponse {
    #[serde(rename = "getEnrollmentByNIM")]
    pub get_enrollment_by_nim: Vec<Enrollment>,
}

#[derive(Debug, Deserialize)]
pub struct ClassCodeResponse {
    #[serde(rename = "getEnrollmentClassCodeBySubjectCode")]
    pub get_enrollment_class_code_by_subject_code: Vec<String>,
}

#[derive(Debug, Deserialize)]
pub struct StudentsByClassResponse {
    #[serde(rename = "getStudentsByClassAndSubjectCode")]
    pub get_students_by_class_and_subject_code: Vec<String>,
}

#[derive(Debug, Deserialize)]
pub struct AllRoomResponse {
    #[serde(rename = "getAllRoom")]
    pub get_all_room: Vec<Room>,
}

#[derive(Debug, Deserialize)]
pub struct RoomByNumberResponse {
    #[serde(rename = "getRoomByNumber")]
    pub get_room_by_number: Room,
}

#[derive(Debug, Deserialize)]
pub struct RoomByCampusResponse {
    #[serde(rename = "getRoomByCampus")]
    pub get_room_by_campus: Vec<Room>,
}

#[derive(Debug, Deserialize)]
pub struct RoomByCapacityResponse {
    #[serde(rename = "getRoomByCapacity")]
    pub get_room_by_capacity: Vec<Room>,
}

#[derive(Debug, Deserialize)]
pub struct AllSubjectResponse {
    #[serde(rename = "getAllSubject")]
    pub get_all_subject: Vec<Subject>,
}

#[derive(Debug, Deserialize)]
pub struct SubjectByCodeResponse {
    #[serde(rename = "getSubjectByCode")]
    pub get_subject_by_code: Vec<Subject>,
}

#[derive(Debug, Deserialize)]
pub struct SubjectByNameResponse {
    #[serde(rename = "getSubjectByName")]
    pub get_subject_by_name: Vec<Subject>,
}