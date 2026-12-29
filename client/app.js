'use strict';

let questions = [];
let currentIndex = 0;
let shotsLoaded = 0;
let timeLeft = 30;
let timerId = null;

const elements = {
    cylinder: document.querySelector('#cylinder'),
    questionCounter: document.querySelector('#question-counter'),
    timer: document.querySelector('#timer'),
    category: document.querySelector('#category'),
    questionText: document.querySelector('#question-text'),
    choices: document.querySelector('#choices'),
    explanation: document.querySelector('#explanation'),
}


async function fetchDailyQuestions() {
    try {
        const response = await fetch('/api/daily');
        if (!response.ok) {
            throw new Error(`HTTP Error. Status: ${response.status}`)
        }

        questions = await response.json();

        if (questions.length > 0) {
            startGame();
        }
    } catch (error) {
        console.error("Failed to load daily questions:", error);
        elements.questionText.textContent = "Failed to load today's questions. Please try again later.";
    }

}


// Timer
function startTimer() {
    stopTimer();
    timeLeft = 30;
    elements.timer.textContent = timeLeft;

    timerId = setInterval(() => {
        timeLeft--;
        elements.timer.textContent = timeLeft;

        if (timeLeft <= 0) {
            stopTimer();
            handleTimeOut();
        }
    }, 1000);
}


function stopTimer() {
    if(timerId !== null) {
        clearInterval(timerId);
        timerId = null;
    }
}


// Game Flow

function startGame() {
    currentIndex = 0;
    shotsLoaded = 0;
    updateHeaderUI();
    renderQuestion();
}


function updateHeaderUI() {
    const total = questions.length;
    elements.cylinder.textContent = `Shots Loaded ${shotsLoaded}/${total}`;
    elements.questionCounter.textContent = `Question ${currentIndex + 1}/${total}`;
}

function renderQuestion() {
    const currentQuestion = questions[currentIndex];
    if (!currentQuestion) return;

    // resetting question states
    elements.explanation.innerHTML = '';
    elements.choices.innerHTML = '';

    // populate question details
    elements.category.textContent = currentQuestion.category || '';
    elements.questionText.textContent = currentQuestion.question || '';

    // bullet questions
    (currentQuestion.choices || []).forEach((choiceText, index) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bullet-choice';
        btn.textContent = choiceText;
        btn.addEventListener('click', () => handleAnswer(index, btn));
        elements.choices.appendChild(btn);
    });

    updateHeaderUI();
    startTimer();
}

async function handleAnswer(selectedIndex, selectedBtn) {
    stopTimer();
    disableChoices();
    const currentQuestion = questions[currentIndex];
    try {
        const response = await fetch('/api/answer',{
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                question_id: currentQuestion.question_id,
                choice_index: selectedIndex
            })
        });
            
        if (!response.ok) {
            throw new Error(`HTTP Error. Status ${response.status}`);
        }

        const result = await response.json();

        const isCorrect = result.correct;

        if (isCorrect) {
            shotsLoaded++;
            selectedBtn.classList.add('correct');
            updateHeaderUI();
        } else {
            selectedBtn.classList.add('incorrect');
        }

        showExplanation(result.explanation, currentQuestion.choices[result.answer_index]);

    } catch (error) {
        console.error("Failed to submit answer:", error);
    }
}

function handleTimeOut() {

    const firstBtn = elements.choices.querySelector('button');
    handleAnswer(0, firstBtn);
}

function disableChoices() {
    const buttons = elements.choices.querySelectorAll('button');
    buttons.forEach((btn) => {
        btn.disabled = true;
    });
}

function showExplanation(explanationText, correctAnswer) {
    elements.explanation.innerHTML = '';
    const text = document.createElement('p');
    text.style.whiteSpace = 'pre-line';

    const explanation = explanationText ? `\n${explanationText}` : '';
    text.textContent = `The Correct Answer is: ${correctAnswer}${explanation}`;
    
    elements.explanation.appendChild(text);
    
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.textContent = currentIndex + 1 < questions.length ? 'Next Question' : 'See Results';
    nextBtn.addEventListener('click', nextQuestion);
    elements.explanation.appendChild(nextBtn);

}

function nextQuestion() {
    currentIndex++;
    if (currentIndex < questions.length) {
        renderQuestion();
    } else {
        endGame();
    }
}

function endGame() {
    stopTimer();
    elements.category.textContent = "You're up!";
    elements.questionText.textContent = `You loaded ${shotsLoaded} out of ${questions.length} shots.`
    elements.choices.innerHTML = '';
    elements.explanation.innerHTML = '';
}

document.addEventListener('DOMContentLoaded', fetchDailyQuestions);