use crate::supabase::client::SupabaseClient;
use crate::supabase::types::Transaction;
use crate::graphql::client::GraphQLClient;

#[derive(serde::Serialize, serde::Deserialize, Debug, Clone)]
pub struct RoomTransactionView {
    pub transaction_id: i64,
    pub room_number: String,
    pub room_capacity: i32,
    pub subject_code: String,
    pub subject_name: String,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub campus: String,
    pub status: String,
}

#[tauri::command]
pub async fn get_room_transactions_by_date(
    exam_date: String,
    room_number: Option<String>,
) -> Result<Vec<RoomTransactionView>, String> {
    let supabase_client = SupabaseClient::new();
    let graphql_client = GraphQLClient::new();

    let filter = format!("exam_date=eq.{}", exam_date);
    
    let transactions: Vec<Transaction> = supabase_client
        .get("transactions", Some(&filter))
        .await?;

    let filtered_transactions = if let Some(ref room) = room_number {
        if !room.is_empty() {
            transactions
                .into_iter()
                .filter(|t| t.room_number == *room)
                .collect()
        } else {
            transactions
        }
    } else {
        transactions
    };
    let mut result = Vec::new();
    
    for tx in filtered_transactions {
        let room_number = tx.room_number.clone();
        let room_data = graphql_client.get_room_by_number(&room_number).await;
        
        let room_capacity = match room_data {
            Ok(room) => room.room_capacity,
            Err(_) => 0,
        };

        result.push(RoomTransactionView {
            transaction_id: tx.id.unwrap_or(0),
            room_number: tx.room_number,
            room_capacity,
            subject_code: tx.subject_code,
            subject_name: tx.subject_name,
            exam_date: tx.exam_date,
            start_time: tx.start_time,
            end_time: tx.end_time,
            campus: tx.campus,
            status: tx.status,
        });
    }

    Ok(result)
}

#[tauri::command]
pub async fn get_all_room_numbers() -> Result<Vec<String>, String> {
    let graphql_client = GraphQLClient::new();
    
    let rooms = graphql_client.get_all_rooms().await?;
    
    let room_numbers: Vec<String> = rooms
        .into_iter()
        .map(|r| r.room_number)
        .collect();
    
    Ok(room_numbers)
}
