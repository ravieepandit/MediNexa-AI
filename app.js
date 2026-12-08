const pageTitles = {
    dashboard: "Dashboard",
    services: "Health Services",
    assistant: "AI Assistant",
    reports: "Report Analyzer",
    reminders: "Medicine Reminder",
    records: "Health Records",
    tracker: "Health Tracker",
    insights: "Health Insights"
};

const STORAGE_KEYS = {
    chat: "medinexa_chat_history",
    reminders: "medinexa_reminders",
    records: "medinexa_health_records",
    tracker: "medinexa_tracker_history",
    reports: "medinexa_report_history"
};

function readHistory(key) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : [];
    } catch (error) {
        return [];
    }
}

function saveHistory(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function escapeHtml(value) {
    const element = document.createElement("div");
    element.textContent = value;
    return element.innerHTML;
}

function renderChatHistory() {
    const result = document.getElementById("chat-result");
    const history = readHistory(STORAGE_KEYS.chat);

    if (!history.length) {
        result.textContent = "Your AI response will appear here.";
        return;
    }

    result.innerHTML = history.map((entry) => `
        <div class="history-item">
            <p><strong>You:</strong> ${escapeHtml(entry.question)}</p>
            <p><strong>MediNexa AI:</strong> ${escapeHtml(entry.answer)}</p>
        </div>
    `).join("");
}

function renderReminders() {
    const list = document.getElementById("reminder-list");
    const history = readHistory(STORAGE_KEYS.reminders);
    list.innerHTML = history.map((entry, index) => `
        <p>${escapeHtml(entry.name)} - ${escapeHtml(entry.time)}
        <button type="button" class="history-delete" data-history="reminder" data-index="${index}">Remove</button></p>
    `).join("");
}

function renderRecords() {
    const list = document.getElementById("record-list");
    const history = readHistory(STORAGE_KEYS.records);
    list.innerHTML = history.map((entry, index) => `
        <p>${escapeHtml(entry.name)} - ${escapeHtml(entry.date)}
        <button type="button" class="history-delete" data-history="record" data-index="${index}">Remove</button></p>
    `).join("");
}

function renderTrackerHistory() {
    const result = document.getElementById("tracker-result");
    const history = readHistory(STORAGE_KEYS.tracker);
    result.innerHTML = history.length
        ? history.map((entry) => `
            <p><strong>${escapeHtml(entry.date)}:</strong>
            ${escapeHtml(entry.water)} glasses of water,
            ${escapeHtml(entry.sleep)} hours of sleep,
            ${escapeHtml(entry.steps)} steps.</p>
        `).join("")
        : "Your daily health data will appear here.";
}

function renderReportHistory() {
    const result = document.getElementById("report-result");
    const history = readHistory(STORAGE_KEYS.reports);
    if (!history.length) {
        result.textContent = "Your report analysis will appear here.";
        return;
    }

    result.innerHTML = history.map((entry) => `
        <div class="history-item">
            <p><strong>${escapeHtml(entry.fileName)}</strong> - ${escapeHtml(entry.date)}</p>
            <p>${escapeHtml(entry.analysis)}</p>
        </div>
    `).join("");
}

function showPage(pageName) {
    const page = document.getElementById(`page-${pageName}`);
    if (!page) {
        return;
    }

    document.querySelectorAll(".page").forEach((item) => {
        item.classList.remove("active-page");
    });

    document.querySelectorAll(".nav-link").forEach((link) => {
        link.classList.toggle("active", link.dataset.page === pageName);
    });

    page.classList.add("active-page");
    document.getElementById("page-title").textContent =
        pageTitles[pageName] || pageName;
}

async function askAI() {
    const questionInput = document.getElementById("question");
    const result = document.getElementById("chat-result");
    const question = questionInput.value.trim();

    if (!question) {
        result.textContent = "Please enter a health question.";
        return;
    }

    result.textContent = "MediNexa AI is thinking...";

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question })
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to get an AI response.");
        }

        result.textContent = data.answer;
    } catch (error) {
        result.textContent = `Error: ${error.message}`;
    }
}

async function analyzeReport() {
    const fileInput = document.getElementById("report-file");
    const result = document.getElementById("report-result");

    if (!fileInput.files.length) {
        result.textContent = "Please select a PDF, JPG or PNG report.";
        return;
    }

    const formData = new FormData();
    formData.append("report", fileInput.files[0]);
    result.textContent = "Analyzing your medical report...";

    try {
        const response = await fetch("/api/analyze-report", {
            method: "POST",
            body: formData
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to analyze the report.");
        }

        result.textContent = data.analysis;
    } catch (error) {
        result.textContent = `Error: ${error.message}`;
    }
}

document.querySelectorAll("[data-page]").forEach((button) => {
    button.addEventListener("click", () => showPage(button.dataset.page));
});

document.getElementById("ask-ai-button").addEventListener("click", askAI);
document.getElementById("analyze-report-button").addEventListener("click", analyzeReport);

document.getElementById("reminder-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("medicine-name").value.trim();
    const time = document.getElementById("medicine-time").value;

    if (name && time) {
        const item = document.createElement("p");
        item.textContent = `${name} - ${time}`;
        document.getElementById("reminder-list").appendChild(item);
        event.target.reset();
    }
});

document.getElementById("record-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("record-name").value.trim();
    const date = document.getElementById("record-date").value;

    if (name && date) {
        const item = document.createElement("p");
        item.textContent = `${name} - ${date}`;
        document.getElementById("record-list").appendChild(item);
        event.target.reset();
    }
});

document.getElementById("tracker-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const water = document.getElementById("water").value;
    const sleep = document.getElementById("sleep").value;
    const steps = document.getElementById("steps").value;
    document.getElementById("tracker-result").textContent =
        `Today's progress: ${water} glasses of water, ${sleep} hours of sleep, ${steps} steps.`;
    event.target.reset();
});
