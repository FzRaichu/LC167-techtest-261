use serde::de::DeserializeOwned;
use serde_json::json;
use super::types::*;
use super::queries::*;

// const GRAPHQL_URL: &str = "https://srexam.testing.slc.net/query";
const GRAPHQL_URL: &str = "https://academic-slc.apps.binus.ac.id/Technical-Test-241/query";

#[allow(dead_code)]
#[derive(Debug, serde::Deserialize)]
struct GraphQlError {
    message: String,
}

#[derive(Debug, serde::Deserialize)]
struct GraphQlResponse<T> {
    data: Option<T>,
    errors: Option<Vec<GraphQlError>>,
}

pub struct GraphQLClient {
    client: reqwest::Client,
}

impl GraphQLClient {
    pub fn new() -> Self {
        Self {
            client: reqwest::Client::new(),
        }
    }

    async fn execute<T>(&self, query: &str, variables: serde_json::Value) -> Result<T, String>
    where
        T: DeserializeOwned,
    {
        let body = json!({
            "query": query,
            "variables": variables
        });

        let resp = self.client
            .post(GRAPHQL_URL)
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("Network error: {e}"))?;

        let text = resp
            .text()
            .await
            .map_err(|e| format!("Error reading body: {e}"))?;

        let json: GraphQlResponse<T> =
            serde_json::from_str(&text)
                .map_err(|e| format!("JSON decode error: {e}, BODY was: {}", text))?;

        if let Some(errors) = json.errors {
            return Err(format!("GraphQL returned errors: {:?}", errors));
        }

        json.data.ok_or_else(|| "GraphQL returned no data".to_string())
    }

    // ========== User Queries ==========
    
    pub async fn get_all_users(&self) -> Result<Vec<User>, String> {
        let response: AllUserResponse = self.execute(GET_ALL_USER, json!({})).await?;
        Ok(response.get_all_user)
    }

    pub async fn get_user_by_nim(&self, nim: &str) -> Result<Option<User>, String> {
        let response: UserData = self.execute(GET_USER_BY_NIM, json!({ "nim": nim })).await?;
        Ok(response.get_user_by_nim)
    }

    pub async fn get_password_by_nim(&self, nim: &str) -> Result<String, String> {
        let response: PasswordNIM = self.execute(GET_PASSWORD_BY_NIM, json!({ "nim": nim })).await?;
        Ok(response.get_password_by_nim)
    }

    pub async fn get_user_by_initial(&self, initial: &str) -> Result<Option<User>, String> {
        let response: UserData = self.execute(GET_USER_BY_INITIAL, json!({ "initial": initial })).await?;
        Ok(response.get_user_by_initial)
    }

    pub async fn get_password_by_initial(&self, initial: &str) -> Result<String, String> {
        let response: PasswordInitial = self.execute(GET_PASSWORD_BY_INITIAL, json!({ "initial": initial })).await?;
        Ok(response.get_password_by_initial)
    }

    pub async fn get_role_by_initial(&self, initial: &str) -> Result<String, String> {
        let response: RoleInitial = self.execute(GET_ROLE_BY_INITIAL, json!({ "initial": initial })).await?;
        Ok(response.get_role_by_initial)
    }

    pub async fn get_role_by_nim(&self, nim: &str) -> Result<String, String> {
        let response: RoleNIM = self.execute(GET_ROLE_BY_NIM, json!({ "nim": nim })).await?;
        Ok(response.get_role_by_nim)
    }

    pub async fn get_users_with_role(&self, role: &str) -> Result<Vec<User>, String> {
        let response: UserWithRoleResponse = self.execute(GET_USER_WITH_ROLE, json!({ "role": role })).await?;
        Ok(response.get_user_with_role)
    }

    // ========== Enrollment Queries ==========

    pub async fn get_all_enrollments(&self) -> Result<Vec<Enrollment>, String> {
        let response: AllEnrollmentResponse = self.execute(GET_ALL_ENROLLMENT, json!({})).await?;
        Ok(response.get_all_enrollment)
    }

    pub async fn get_class_codes_by_subject(&self, subject_code: &str) -> Result<Vec<String>, String> {
        let response: ClassCodeResponse = self.execute(GET_CLASS_BY_SUBJECT, json!({ "subject_code": subject_code })).await?;
        Ok(response.get_enrollment_class_code_by_subject_code)
    }

    pub async fn get_students_by_class_and_subject(&self, class_code: &str, subject_code: &str) -> Result<Vec<String>, String> {
        let response: StudentsByClassResponse = self.execute(
            GET_STUDENTS_BY_CLASS_AND_SUBJECT,
            json!({ "class_code": class_code, "subject_code": subject_code })
        ).await?;
        Ok(response.get_students_by_class_and_subject_code)
    }

    pub async fn get_enrollment_by_nim(&self, nim: &str) -> Result<Vec<Enrollment>, String> {
        let response: EnrollmentByNIMResponse = self.execute(GET_ENROLLMENT_BY_NIM, json!({ "nim": nim })).await?;
        Ok(response.get_enrollment_by_nim)
    }

    // ========== Room Queries ==========

    pub async fn get_all_rooms(&self) -> Result<Vec<Room>, String> {
        let response: AllRoomResponse = self.execute(GET_ALL_ROOM, json!({})).await?;
        Ok(response.get_all_room)
    }

    pub async fn get_room_by_number(&self, room_number: &str) -> Result<Room, String> {
        let response: RoomByNumberResponse = self.execute(GET_ROOM_BY_NUMBER, json!({ "room_number": room_number })).await?;
        Ok(response.get_room_by_number)
    }

    pub async fn get_rooms_by_campus(&self, campus: &str) -> Result<Vec<Room>, String> {
        let response: RoomByCampusResponse = self.execute(GET_ROOM_BY_CAMPUS, json!({ "campus": campus })).await?;
        Ok(response.get_room_by_campus)
    }

    pub async fn get_rooms_by_capacity(&self, capacity: i32) -> Result<Vec<Room>, String> {
        let response: RoomByCapacityResponse = self.execute(GET_ROOM_BY_CAPACITY, json!({ "capacity": capacity })).await?;
        Ok(response.get_room_by_capacity)
    }

    // ========== Subject Queries ==========

    pub async fn get_all_subjects(&self) -> Result<Vec<Subject>, String> {
        let response: AllSubjectResponse = self.execute(GET_ALL_SUBJECT, json!({})).await?;
        Ok(response.get_all_subject)
    }

    pub async fn get_subject_by_code(&self, subject_code: &str) -> Result<Vec<Subject>, String> {
        let response: SubjectByCodeResponse = self.execute(GET_SUBJECT_BY_CODE, json!({ "subject_code": subject_code })).await?;
        Ok(response.get_subject_by_code)
    }

    pub async fn get_subject_by_name(&self, subject_name: &str) -> Result<Vec<Subject>, String> {
        let response: SubjectByNameResponse = self.execute(GET_SUBJECT_BY_NAME, json!({ "subject_name": subject_name })).await?;
        Ok(response.get_subject_by_name)
    }
}

pub async fn graphql_post<T>(
    query: &str,
    variables: serde_json::Value,
) -> Result<T, String>
where
    T: DeserializeOwned,
{
    let client = GraphQLClient::new();
    client.execute(query, variables).await
}