use axum::{Json, Router, extract::{Query, State}, routing::{get,post}, http::StatusCode};
use chrono::{NaiveDate, Utc};
use std::{fs, sync::Arc};
use serde::{Deserialize, Serialize};
use tower_http::services::{self, ServeDir};

async fn health() -> &'static str {
    "ok"
}

#[derive(Deserialize)]
struct DailyShots {
    date: Option<String>,
}


#[derive(Deserialize, Clone)]
struct Question {
    question_id: String,
    category: String,
    question: String,
    choices: Vec<String>,
    answer_index: usize,
    explanation: Option<String>, 
}

#[derive(Serialize)]
struct PublicQuestion {
    question_id: String,
    category: String,
    question: String,
    choices: Vec<String>,
}

#[derive(Deserialize)]
struct AnswerRequest {
    question_id: String,
    choice_index: usize
}

#[derive(Serialize)]
struct AnswerResponse {
    correct: bool,
    answer_index: usize,
    explanation: Option<String>
}

async fn get_daily(State(questions): State<Arc<Vec<Question>>>,
                    Query(params): Query<DailyShots>) 
                    -> Result<Json<Vec<PublicQuestion>>, StatusCode> {

    let target_date = match params.date {
        Some(date_str) => {
            match NaiveDate::parse_from_str(&date_str, "%Y-%m-%d") {
                Ok(parsed_date) => parsed_date,
                Err(_) => return Err(StatusCode::BAD_REQUEST),
                
            }
        }

        None => Utc::now().date_naive(),
    };

    let epoch = NaiveDate::from_ymd_opt(2026, 1, 1).unwrap();
    let day_index = (target_date - epoch).num_days().max(0) as usize;
    let start = (day_index * 6) % questions.len();

    let mut public_questions: Vec<PublicQuestion> = Vec::new();

    for i in 0..6 {
        let q = &questions[(start + i) % questions.len()];

        let item = PublicQuestion {
            question_id: q.question_id.clone(),
            category: q.category.clone(),
            question: q.question.clone(),
            choices: q.choices.clone()
        };

        public_questions.push(item);
    }

    Ok(Json(public_questions))
} 

//TODO: change the for loop to hashmap instead
async fn submit_answer(State(questions): State<Arc<Vec<Question>>>, 
                        Json(payload): Json<AnswerRequest>) 
                        -> Result<Json<AnswerResponse>, StatusCode> {

    for q in questions.iter() {

        if q.question_id == payload.question_id {
            
            if payload.choice_index < q.choices.len() {
                let response = AnswerResponse {
                    correct: payload.choice_index == q.answer_index,
                    answer_index: q.answer_index,
                    explanation: q.explanation.clone()
                };

                return Ok(Json(response));
            } else {
            return Err(StatusCode::BAD_REQUEST);
            }
        }
    }

    Err(StatusCode::NOT_FOUND)

}


#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {

    println!("Running from: {:?}", std::env::current_dir().unwrap());
    let data = fs::read_to_string("../../data/questions.json")
        .expect("Unable to find json file");
    let questions: Vec<Question> = serde_json::from_str(&data)?;

    if questions.is_empty() {
        panic!("the questions.json file is empty.")
    }

    println!("Loaded {}/6 questions.", questions.len());





    let app = Router::new()
                        .route("/api/health", get(health))
                        .route("/api/daily", get(get_daily))
                        .route("/api/answer", post(submit_answer))
                        .fallback_service(ServeDir::new("../../client"))
                        .with_state(Arc::new(questions));
                        
    
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
                                    .await
                                    .expect("Failed to bind to port 3000");

    println!("The Server is running on http://127.0.0.1:3000");
    axum::serve(listener, app)
        .await
        .expect("Server Error");
    Ok(())

}