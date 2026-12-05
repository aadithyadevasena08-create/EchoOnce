
// Automatically use relative API paths when running on Netlify / web host, or localhost:8000 if running Python backend directly
const isLocalPython = window.location.hostname === "localhost" && window.location.port === "8000";
const API = isLocalPython ? "http://localhost:8000" : "";

const $ = (id) => document.getElementById(id);

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || `HTTP error ${response.status}`);
    }

    return data;
}

function formatAmount(amount, currency = "INR") {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency
    }).format(Number(amount || 0) / 100);
}

function formatDate(timestamp) {
    if (!timestamp) return "N/A";

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) return "N/A";

    return date.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function createCell(text, className = "") {
    const td = document.createElement("td");
    td.textContent = text ?? "N/A";

    if (className) td.className = className;

    return td;
}

function createStatusBadge(status) {
    const badge = document.createElement("span");
    const safeStatus = String(status || "unknown").toLowerCase();

    badge.className = `status-badge status-${safeStatus}`;
    badge.textContent = safeStatus;

    return badge;
}

function showEmptyState(container, columns, message) {
    const row = document.createElement("tr");
    const cell = createCell(message, "empty-state");

    cell.colSpan = columns;
    row.appendChild(cell);
    container.replaceChildren(row);
}

/* DASHBOARD STATISTICS */

async function loadSummary() {
    const data = await apiRequest("/summary");
    const summary = data.summary;

    $("total-processed").textContent =
        summary.total_processed_events ?? 0;

    $("total-amount").textContent =
        formatAmount(summary.total_successful_amount);

    $("total-duplicates").textContent =
        summary.duplicate_attempts ?? 0;

    $("total-failed").textContent =
        summary.failed_attempts ?? 0;
}

/* PAYMENT EVENTS */

async function loadEvents() {
    const data = await apiRequest("/events");

    const events = Object.values(data.events || {});

    const recentBody = $("recent-events");
    const allBody = $("all-events");

    function renderEvents(container, eventList) {
        if (!eventList.length) {
            showEmptyState(container, 4, "No payment events found.");
            return;
        }

        const rows = eventList.map(event => {
            const row = document.createElement("tr");

            row.appendChild(
                createCell(event.event_id, "event-id")
            );

            row.appendChild(
                createCell(formatAmount(event.amount, event.currency))
            );

            row.appendChild(
                createCell(event.currency)
            );

            const statusCell = document.createElement("td");
            statusCell.appendChild(
                createStatusBadge(event.status)
            );

            row.appendChild(statusCell);

            return row;
        });

        container.replaceChildren(...rows);
    }

    renderEvents(recentBody, events.slice(-5).reverse());
    renderEvents(allBody, events.slice().reverse());
}

/* WEBHOOK ATTEMPTS */

async function loadAttempts() {
    const data = await apiRequest("/attempts");

    const attempts = data.attempts || [];
    const container = $("all-attempts");
    const activity = $("recent-activity");

    if (!attempts.length) {
        showEmptyState(container, 5, "No webhook attempts found.");

        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No recent activity.";

        activity.replaceChildren(empty);
        return;
    }

    const rows = attempts.slice().reverse().map(attempt => {
        const row = document.createElement("tr");

        row.appendChild(
            createCell(attempt.attempt_id, "event-id")
        );

        row.appendChild(
            createCell(attempt.event_id, "event-id")
        );

        const statusCell = document.createElement("td");
        statusCell.appendChild(
            createStatusBadge(attempt.status)
        );

        row.appendChild(statusCell);

        row.appendChild(
            createCell(attempt.http_status)
        );

        row.appendChild(
            createCell(formatDate(attempt.timestamp))
        );

        return row;
    });

    container.replaceChildren(...rows);

    const recentAttempts = attempts.slice(-5).reverse();

    const activityItems = recentAttempts.map(attempt => {
        const item = document.createElement("div");
        item.className = "activity-item";

        const icon = document.createElement("div");
        icon.className = "activity-icon";
        icon.textContent =
            attempt.status === "duplicate" ? "↻" :
            attempt.status === "processed" ? "✓" : "!";

        const content = document.createElement("div");
        content.className = "activity-content";

        const title = document.createElement("strong");
        title.textContent = attempt.event_id || "Unknown event";

        const description = document.createElement("p");
        const origin = attempt.source === "pos"
            ? ["POS", attempt.order_id, attempt.payment_method?.toUpperCase()]
                .filter(Boolean).join(" · ") + " — "
            : "";
        description.textContent = origin + (attempt.message || attempt.status);

        const time = document.createElement("small");
        time.textContent = formatDate(attempt.timestamp);

        content.append(title, description, time);
        item.append(icon, content);

        return item;
    });

    activity.replaceChildren(...activityItems);
}

/* SERVER HEALTH */

async function loadHealth() {
    try {
        await apiRequest("/health");

        $("connection-text").textContent = "Backend connected";
        $("sidebar-status").textContent = "Server operational";
        $("health-status").textContent = "Operational";

        const apiAddr = $("api-address");
        if (apiAddr) {
            apiAddr.textContent = API ? "localhost:8000" : (window.location.host || "Netlify Serverless");
        }

        $("connection-dot").style.background = "#35c991";
        $("sidebar-status-dot").style.background = "#35c991";
    } catch (error) {
        $("connection-text").textContent = "Backend disconnected";
        $("sidebar-status").textContent = "Server offline";
        $("health-status").textContent = "Unavailable";

        $("connection-dot").style.background = "#f16c79";
        $("sidebar-status-dot").style.background = "#f16c79";

        throw error;
    }
}

/* LOAD ALL DASHBOARD DATA */

async function loadDashboard() {
    const results = await Promise.allSettled([
        loadSummary(),
        loadEvents(),
        loadAttempts(),
        loadHealth()
    ]);

    const failed = results.some(
        result => result.status === "rejected"
    );

    if (failed) {
        console.error("Some dashboard data could not be loaded:", results);
    }
}

/* PAGE NAVIGATION */

function navigateTo(page) {
    const pages = [
        "overview",
        "events",
        "attempts",
        "simulator",
        "system"
    ];

    if (!pages.includes(page)) return;

    pages.forEach(name => {
        $(`${name}-page`).classList.toggle(
            "hidden",
            name !== page
        );
    });

    document.querySelectorAll(".nav-item").forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.page === page
        );
    });

    const titles = {
        overview: "Overview",
        events: "Payment Events",
        attempts: "Webhook Attempts",
        simulator: "Event Simulator",
        system: "System Health"
    };

    $("page-title").textContent = titles[page];
    $("breadcrumb-page").textContent = titles[page];
}

document.querySelectorAll("[data-page]").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        navigateTo(link.dataset.page);
    });
});

document.querySelectorAll("[data-navigate]").forEach(button => {
    button.addEventListener("click", () => {
        navigateTo(button.dataset.navigate);
    });
});

/* WEBHOOK EVENT SIMULATOR */

$("event-form").addEventListener("submit", async event => {
    event.preventDefault();

    const button = $("send-event-btn");
    const result = $("simulator-result");

    const payload = {
        id: $("event-id").value.trim(),
        amount: Number($("event-amount").value),
        currency: $("event-currency").value.trim().toUpperCase()
    };

    if (!payload.id || !Number.isSafeInteger(payload.amount) ||
        payload.amount <= 0 || !/^[A-Z]{3}$/.test(payload.currency)) {
        result.textContent = "Please enter a valid event ID, positive amount and three-letter currency code.";
        result.classList.remove("hidden");
        return;
    }

    button.disabled = true;
    button.textContent = "Sending event...";

    result.classList.remove("hidden");
    result.textContent = "Sending webhook to backend...";

    try {
        const response = await apiRequest("/webhook", {
            method: "POST",
            body: JSON.stringify(payload)
        });

        result.textContent = JSON.stringify(response, null, 2);

        await loadDashboard();

    } catch (error) {
        result.textContent = `Request failed: ${error.message}`;
    } finally {
        button.disabled = false;
        button.textContent = "Send webhook event →";
    }
});

/* MANUAL REFRESH */

$("refresh-btn").addEventListener("click", async () => {
    const button = $("refresh-btn");

    button.disabled = true;
    button.textContent = "Refreshing...";

    try {
        await loadDashboard();
    } finally {
        button.disabled = false;
        button.textContent = "↻ Refresh";
    }
});

/* INITIALIZATION */

loadDashboard();

setInterval(loadDashboard, 10000);