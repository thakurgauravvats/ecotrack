

/* =========================================
   ECOTRACK - COMPLETE APPLICATION
   Forest Green + Cream + Lime UI
   Frontend Demo using LocalStorage
========================================= */

"use strict";

/* =========================================
   APP ELEMENTS & STORAGE
========================================= */

const screen = document.getElementById("app-screen");

const KEYS = {
    users: "ecotrack_users",
    reports: "ecotrack_reports",
    session: "ecotrack_session",
    profile: "ecotrack_profile"
};

const pages = [
    "login",
    "register",
    "home",
    "report",
    "success",
    "reports",
    "analytics",
    "rewards",
    "profile",
    "edit-profile",
    "notifications",
    "admin"
];

let currentScreen = "login";

if (!screen) {
    console.error("ECOTRACK Error: #app-screen element not found.");
}

/* =========================================
   LOCAL STORAGE HELPERS
========================================= */

function readData(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (error) {
        console.error("Storage read error:", error);
        return fallback;
    }
}

function saveData(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error("Storage save error:", error);
        alert("Storage is full or unavailable. Please try a smaller image.");
        return false;
    }
}

function getUsers() {
    return readData(KEYS.users, []);
}

function getReports() {
    return readData(KEYS.reports, []);
}

function getSession() {
    return readData(KEYS.session, null);
}

function getProfile() {
    const session = getSession();

    if (!session || session.role !== "user") {
        return {
            name: "Administrator",
            email: "admin@ecotrack.demo",
            photo: ""
        };
    }

    return getUsers().find(user => user.email === session.email) || {
        name: "User",
        email: session.email,
        photo: ""
    };
}

function updateProfile(profile) {
    const users = getUsers();

    const index = users.findIndex(
        user => user.email === profile.email
    );

    if (index >= 0) {
        users[index] = {
            ...users[index],
            ...profile
        };

        if (!saveData(KEYS.users, users)) return false;
    }

    saveData(KEYS.profile, profile);
    return true;
}

/* =========================================
   COMMON HELPERS
========================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function money(value) {
    return "₹" + Number(value || 0).toLocaleString("en-IN", {
        maximumFractionDigits: 0
    });
}

function getInitial(name) {
    return (name || "U").trim().charAt(0).toUpperCase();
}

function backButton(destination = "home") {
    return `
        <button class="back-button"
            onclick="navigateTo('${destination}')">
            ← Back
        </button>
    `;
}

function getUserReports() {
    const session = getSession();

    return getReports().filter(report =>
        session?.role === "admin" ||
        report.email === session?.email
    );
}

function getApprovedReports() {
    return getUserReports().filter(
        report => report.status === "Approved"
    );
}

function totalWeight(reports) {
    return reports.reduce(
        (sum, report) => sum + Number(report.weight || 0),
        0
    );
}

function totalPoints(reports) {
    return reports
        .filter(report => report.status === "Approved")
        .reduce(
            (sum, report) => sum + Number(report.points || 0),
            0
        );
}

/* =========================================
   NAVIGATION
========================================= */

function navigateTo(page, replace = false) {
    if (!pages.includes(page)) {
        page = "home";
    }

    const session = getSession();

    if (!session && !["login", "register"].includes(page)) {
        page = "login";
    }

    if (session?.role === "admin" &&
        !["admin", "login"].includes(page)) {
        page = "admin";
    }

    if (session?.role === "user" && page === "admin") {
        page = "home";
    }

    currentScreen = page;

    const state = { page };

    if (replace) {
        history.replaceState(state, "", "#" + page);
    } else {
        history.pushState(state, "", "#" + page);
    }

    renderScreen();
}

window.addEventListener("popstate", event => {
    const session = getSession();

    let page = event.state?.page ||
        location.hash.slice(1) ||
        "login";

    if (!pages.includes(page)) {
        page = "login";
    }

    if (!session) {
        page = "login";
    }

    if (session?.role === "admin") {
        page = "admin";
    }

    currentScreen = page;
    renderScreen();
});

/* =========================================
   HEADER & NAVIGATION UPDATE
========================================= */

function updateHeader() {
    const header = document.getElementById("app-header");
    const nav = document.getElementById("bottom-nav");
    const sidebar = document.querySelector(".sidebar");
    const topbar = document.querySelector(".desktop-topbar");

    const avatar = document.getElementById("header-avatar");
    const desktopAvatar = document.getElementById("desktop-avatar");

    const session = getSession();
    const isLoggedIn = Boolean(session);

    if (header) {
        header.hidden = !isLoggedIn;
    }

    if (nav) {
        nav.hidden = !isLoggedIn || session.role === "admin";
    }

    if (sidebar) {
        sidebar.hidden = !isLoggedIn;
    }

    if (topbar) {
        topbar.hidden = !isLoggedIn;
    }

    let initial = "U";

    if (session?.role === "user") {
        initial = getInitial(getProfile().name);
    } else if (session?.role === "admin") {
        initial = "A";
    }

    if (avatar) {
        avatar.textContent = initial;
    }

    if (desktopAvatar) {
        desktopAvatar.textContent = initial;
    }
}

/* =========================================
   REPORT CARD
========================================= */

function reportCard(report) {
    const statusClass = String(report.status || "Pending").toLowerCase();

    return `
        <article class="activity-card">

            <div class="activity-icon">♻</div>

            <div class="activity-info">
                <strong>${escapeHTML(report.type)}</strong>

                <p>
                    ${escapeHTML(report.location)}
                    · ${escapeHTML(report.date)}
                </p>

                <span class="status ${statusClass}">
                    ${escapeHTML(report.status)}
                </span>
            </div>

            <div class="activity-value">
                <strong>
                    ${Number(report.weight).toFixed(1)} kg
                </strong>

                <small>
                    ${report.status === "Approved"
                        ? "+" + Number(report.points || 0) + " pts"
                        : "Awaiting approval"}
                </small>
            </div>

        </article>
    `;
}

/* =========================================
   LOGIN
========================================= */

function renderLogin() {
    screen.innerHTML = `
        <section class="app-page">

            <div class="auth-screen">

                <div class="auth-art">

                    <div class="auth-brand">
                        ECOTRACK<span>.</span>
                    </div>

                    <div class="auth-illustration">♻</div>

                    <p class="auth-eyebrow">
                        A BETTER WAY FORWARD
                    </p>

                    <h1>
                        Small actions.<br>
                        Lasting impact.
                    </h1>

                    <p>
                        Make responsible waste management
                        part of everyday life.
                    </p>

                </div>

                <div class="auth-panel">

                    <p class="eyebrow">WELCOME BACK</p>

                    <h2>User Login</h2>

                    <p class="muted">
                        Sign in to continue to your account.
                    </p>

                    <form id="loginForm">

                        <label>Email address</label>

                        <input
                            id="loginEmail"
                            type="email"
                            placeholder="you@example.com"
                            autocomplete="username"
                            required
                        >

                        <label>Password</label>

                        <input
                            id="loginPassword"
                            type="password"
                            placeholder="Enter password"
                            autocomplete="current-password"
                            required
                        >

                        <p id="loginMessage" class="form-message"></p>

                        <button
                            class="primary-btn full-btn"
                            type="submit">
                            Sign in →
                        </button>

                    </form>

                    <div class="auth-switch">
                        New to EcoTrack?
                        <button onclick="navigateTo('register')">
                            Create account
                        </button>
                    </div>

                    <div class="auth-switch">
                        <button onclick="adminDemoLogin()">
                            Open Admin Demo →
                        </button>
                    </div>

                </div>

            </div>

        </section>
    `;

    document.getElementById("loginForm")
        .addEventListener("submit", event => {

            event.preventDefault();

            const email = document.getElementById("loginEmail")
                .value.trim().toLowerCase();

            const password = document.getElementById("loginPassword")
                .value;

            const user = getUsers().find(item =>
                item.email === email &&
                item.password === password
            );

            const message = document.getElementById("loginMessage");

            if (!user) {
                message.textContent =
                    "Incorrect email or password. Please register first.";
                return;
            }

            const saved = saveData(KEYS.session, {
                role: "user",
                email: user.email
            });

            if (saved) {
                navigateTo("home", true);
            }
        });
}

/* =========================================
   REGISTRATION
========================================= */

function renderRegister() {
    screen.innerHTML = `
        <section class="app-page">

            ${backButton("login")}

            <div class="auth-screen">

                <div class="auth-art">

                    <div class="auth-brand">
                        ECOTRACK<span>.</span>
                    </div>

                    <div class="auth-illustration">✳</div>

                    <p class="auth-eyebrow">
                        START SOMETHING GOOD
                    </p>

                    <h1>
                        Your actions<br>
                        matter here.
                    </h1>

                    <p>
                        Create an account and start tracking
                        your contribution.
                    </p>

                </div>

                <div class="auth-panel">

                    <p class="eyebrow">GET STARTED</p>

                    <h2>Create Account</h2>

                    <form id="registerForm">

                        <label>Full name</label>

                        <input
                            id="registerName"
                            type="text"
                            maxlength="80"
                            placeholder="Your full name"
                            autocomplete="name"
                            required
                        >

                        <label>Email address</label>

                        <input
                            id="registerEmail"
                            type="email"
                            placeholder="you@example.com"
                            autocomplete="email"
                            required
                        >

                        <label>Password</label>

                        <input
                            id="registerPassword"
                            type="password"
                            minlength="8"
                            placeholder="Minimum 8 characters"
                            autocomplete="new-password"
                            required
                        >

                        <label>Confirm password</label>

                        <input
                            id="registerConfirm"
                            type="password"
                            placeholder="Enter password again"
                            autocomplete="new-password"
                            required
                        >

                        <p id="registerMessage" class="form-message"></p>

                        <button
                            class="primary-btn full-btn"
                            type="submit">
                            Create account →
                        </button>

                    </form>

                    <div class="auth-switch">
                        Already registered?
                        <button onclick="navigateTo('login')">
                            Sign in
                        </button>
                    </div>

                </div>

            </div>

        </section>
    `;

    document.getElementById("registerForm")
        .addEventListener("submit", event => {

            event.preventDefault();

            const name = document.getElementById("registerName")
                .value.trim();

            const email = document.getElementById("registerEmail")
                .value.trim().toLowerCase();

            const password = document.getElementById("registerPassword")
                .value;

            const confirm = document.getElementById("registerConfirm")
                .value;

            const message = document.getElementById("registerMessage");

            if (name.length < 2) {
                message.textContent = "Enter a valid full name.";
                return;
            }

            if (password.length < 8) {
                message.textContent =
                    "Password must contain at least 8 characters.";
                return;
            }

            if (password !== confirm) {
                message.textContent = "Passwords do not match.";
                return;
            }

            const users = getUsers();

            if (users.some(user => user.email === email)) {
                message.textContent =
                    "This email is already registered.";
                return;
            }

            users.push({
                name,
                email,
                password,
                photo: "",
                joinedAt: new Date().toISOString()
            });

            if (!saveData(KEYS.users, users)) {
                return;
            }

            message.className = "form-message success-message";
            message.textContent =
                "Account created successfully!";

            setTimeout(() => {
                navigateTo("login", true);
            }, 900);
        });
}

/* =========================================
   ADMIN DEMO LOGIN
========================================= */

function adminDemoLogin() {
    const saved = saveData(KEYS.session, {
        role: "admin",
        email: "admin@ecotrack.demo"
    });

    if (saved) {
        navigateTo("admin", true);
    }
}

/* =========================================
   HOME DASHBOARD
========================================= */

function renderHome() {
    const profile = getProfile();
    const reports = getUserReports();
    const approved = getApprovedReports();

    const kg = totalWeight(approved);
    const points = totalPoints(reports);

    const firstName = escapeHTML(
        profile.name.split(" ")[0]
    );

    screen.innerHTML = `
        <section class="app-page">

            <div class="welcome-row">

                <div>
                    <p class="eyebrow">
                        YOUR PERSONAL ECO SPACE
                    </p>

                    <h1>
                        Hello, ${firstName} <span>✳</span>
                    </h1>

                    <p class="muted">
                        Small actions. A cleaner tomorrow.
                    </p>
                </div>

                <button
                    class="text-button"
                    onclick="navigateTo('analytics')">
                    Business insights ↗
                </button>

            </div>

            <div class="impact-card">

                <span class="light-label">
                    YOUR APPROVED CONTRIBUTION
                </span>

                <h2>
                    ${kg.toFixed(1)}
                    <small>kg</small>
                </h2>

                <p>Total approved plastic waste</p>

                <div class="impact-bottom">
                    <span>♻ ${approved.length} approved reports</span>
                    <span>✦ ${points} points</span>
                </div>

            </div>

            <div class="section-title">
                <div>
                    <h2>Take Action</h2>
                    <p class="muted">
                        Choose how you want to contribute.
                    </p>
                </div>
            </div>

            <div class="action-grid">

                <button class="action-card"
                    onclick="navigateTo('report')">

                    <span class="action-symbol">＋</span>
                    <strong>Report Waste</strong>
                    <small>Record plastic waste</small>
                    <span class="action-arrow">↗</span>

                </button>

                <button class="action-card"
                    onclick="navigateTo('reports')">

                    <span class="action-symbol">▤</span>
                    <strong>My Activity</strong>
                    <small>Track your submissions</small>
                    <span class="action-arrow">↗</span>

                </button>

                <button class="action-card"
                    onclick="navigateTo('analytics')">

                    <span class="action-symbol">▥</span>
                    <strong>Business Insights</strong>
                    <small>Waste and revenue analysis</small>
                    <span class="action-arrow">↗</span>

                </button>

                <button class="action-card"
                    onclick="navigateTo('rewards')">

                    <span class="action-symbol">✧</span>
                    <strong>Eco Rewards</strong>
                    <small>Check your earned points</small>
                    <span class="action-arrow">↗</span>

                </button>

            </div>

            <div class="section-title">

                <h2>Recent Activity</h2>

                <button class="text-button"
                    onclick="navigateTo('reports')">
                    View all →
                </button>

            </div>

            ${reports.length
                ? reports.slice(-3).reverse().map(reportCard).join("")
                : `
                    <div class="empty-card">
                        <span>♻</span>
                        <h3>Your impact starts here</h3>
                        <p>Submit your first plastic waste report.</p>

                        <button class="primary-btn"
                            onclick="navigateTo('report')">
                            Create report →
                        </button>
                    </div>
                `
            }

        </section>
    `;
}

/* =========================================
   WASTE REPORT
========================================= */

function renderReport() {
    screen.innerHTML = `
        <section class="app-page">

            ${backButton()}

            <p class="eyebrow">MAKE AN IMPACT</p>

            <h1>Report Plastic Waste</h1>

            <p class="muted page-intro">
                Submit details of the plastic waste you have collected.
            </p>

            <form id="wasteForm" class="app-form">

                <label>Plastic category</label>

                <select id="wasteType" required>
                    <option value="">Choose category</option>
                    <option>Plastic bottles</option>
                    <option>Plastic bags</option>
                    <option>Food packaging</option>
                    <option>Mixed plastic</option>
                    <option>Other plastic waste</option>
                </select>

                <label>Collection location</label>

                <input
                    id="wasteLocation"
                    maxlength="120"
                    placeholder="Enter location"
                    required
                >

                <label>Waste weight (KG)</label>

                <input
                    id="wasteWeight"
                    type="number"
                    min="0.1"
                    max="10000"
                    step="0.1"
                    placeholder="Example: 5.5"
                    required
                >

                <label>Additional details</label>

                <textarea
                    id="wasteDescription"
                    maxlength="500"
                    placeholder="Describe the collected waste">
                </textarea>

                <label>Upload photo (optional)</label>

                <input
                    id="wastePhoto"
                    type="file"
                    accept="image/*"
                >

                <div id="photoPreview" class="photo-preview"></div>

                <p id="reportMessage" class="form-message"></p>

                <button class="primary-btn full-btn" type="submit">
                    Submit Waste Report →
                </button>

            </form>

        </section>
    `;

    let photo = "";

    document.getElementById("wastePhoto")
        .addEventListener("change", event => {

            const file = event.target.files[0];

            const message = document.getElementById("reportMessage");
            const preview = document.getElementById("photoPreview");

            preview.replaceChildren();
            message.textContent = "";
            photo = "";

            if (!file) return;

            if (!file.type.startsWith("image/") ||
                file.size > 700 * 1024) {

                message.textContent =
                    "Choose an image smaller than 700 KB.";

                event.target.value = "";
                return;
            }

            const reader = new FileReader();

            reader.onload = () => {
                photo = reader.result;

                const image = document.createElement("img");
                image.src = photo;
                image.alt = "Waste photo";

                preview.appendChild(image);
            };

            reader.readAsDataURL(file);
        });

    document.getElementById("wasteForm")
        .addEventListener("submit", event => {

            event.preventDefault();

            const weight = Number(
                document.getElementById("wasteWeight").value
            );

            const message = document.getElementById("reportMessage");

            if (!Number.isFinite(weight) ||
                weight <= 0 ||
                weight > 10000) {

                message.textContent =
                    "Enter a valid waste weight.";

                return;
            }

            const reports = getReports();
            const session = getSession();

            reports.push({
                id: Date.now().toString() +
                    Math.random().toString(16).slice(2),

                email: session.email,

                type: document.getElementById("wasteType").value,

                location: document.getElementById("wasteLocation")
                    .value.trim(),

                weight,

                description: document.getElementById("wasteDescription")
                    .value.trim(),

                photo,

                points: Math.round(weight * 10),

                status: "Pending",

                date: new Date().toLocaleDateString("en-IN"),

                createdAt: new Date().toISOString()
            });

            if (saveData(KEYS.reports, reports)) {
                navigateTo("success");
            }
        });
}

/* =========================================
   SUCCESS PAGE
========================================= */

function renderSuccess() {
    screen.innerHTML = `
        <section class="app-page success-screen">

            <div class="success-symbol">✓</div>

            <p class="eyebrow">
                THANK YOU FOR TAKING ACTION
            </p>

            <h1>Report Submitted!</h1>

            <p class="muted">
                Your waste report has been submitted successfully.
                It will count towards approved collection
                after admin verification.
            </p>

            <button
                class="primary-btn full-btn"
                onclick="navigateTo('reports')">
                View My Activity →
            </button>

            <button
                class="text-button"
                onclick="navigateTo('home')">
                Back to Home
            </button>

        </section>
    `;
}

/* =========================================
   MY ACTIVITY
========================================= */

function renderReports() {
    const reports = getUserReports().slice().reverse();

    const approved = reports.filter(
        report => report.status === "Approved"
    );

    screen.innerHTML = `
        <section class="app-page">

            ${backButton()}

            <p class="eyebrow">YOUR CONTRIBUTION</p>

            <h1>My Activity</h1>

            <p class="muted page-intro">
                Review your waste reports and approval status.
            </p>

            <div class="mini-summary">

                <div>
                    <strong>${reports.length}</strong>
                    <span>Total Reports</span>
                </div>

                <div>
                    <strong>${totalWeight(approved).toFixed(1)} kg</strong>
                    <span>Approved Waste</span>
                </div>

            </div>

            ${reports.length
                ? reports.map(reportCard).join("")
                : `
                    <div class="empty-card">
                        <span>▤</span>
                        <h3>No Activity Yet</h3>
                        <p>Your submitted reports will appear here.</p>

                        <button class="primary-btn"
                            onclick="navigateTo('report')">
                            Report Plastic Waste →
                        </button>
                    </div>
                `
            }

        </section>
    `;
}

/* =========================================
   BUSINESS ANALYTICS
========================================= */

function renderAnalytics() {
    const reports = getReports();

    const approved = reports.filter(
        report => report.status === "Approved"
    );

    const pending = reports.filter(
        report => report.status === "Pending"
    );

    const rejected = reports.filter(
        report => report.status === "Rejected"
    );

    const collectedKg = totalWeight(approved);
    const pendingKg = totalWeight(pending);

    const rates = {
        "Plastic bottles": 30,
        "Plastic bags": 12,
        "Food packaging": 18,
        "Mixed plastic": 15,
        "Other plastic waste": 10
    };

    const revenue = approved.reduce((sum, report) =>
        sum + (
            Number(report.weight) *
            (rates[report.type] || 10)
        ), 0);

    const expenses = collectedKg * 8;
    const profit = revenue - expenses;
    const totalUsers = getUsers().length;

    const categories = {};

    approved.forEach(report => {
        categories[report.type] =
            (categories[report.type] || 0) +
            Number(report.weight);
    });

    const categoryRows = Object.entries(categories);

    const categoryHTML = categoryRows.length
        ? categoryRows.map(([name, kg]) => {

            const percentage = collectedKg
                ? (kg / collectedKg) * 100
                : 0;

            return `
                <div class="analytics-filter">
                    <strong>${escapeHTML(name)}</strong>
                    <strong>${kg.toFixed(1)} kg</strong>
                </div>

                <div class="analytics-progress">
                    <span style="width:${percentage}%"></span>
                </div>
            `;
        }).join("")
        : `<p class="muted">No approved collection data yet.</p>`;

    /* MONTHLY COLLECTION */

    const months = [];

    for (let i = 5; i >= 0; i--) {
        const date = new Date();

        date.setDate(1);
        date.setMonth(date.getMonth() - i);

        months.push({
            label: date.toLocaleString("en-IN", {
                month: "short"
            }),

            month: date.getMonth(),
            year: date.getFullYear(),
            kg: 0,
            revenue: 0
        });
    }

    approved.forEach(report => {
        const date = new Date(
            report.createdAt || report.date
        );

        if (Number.isNaN(date.getTime())) return;

        const month = months.find(item =>
            item.month === date.getMonth() &&
            item.year === date.getFullYear()
        );

        if (month) {
            const kg = Number(report.weight || 0);

            month.kg += kg;
            month.revenue +=
                kg * (rates[report.type] || 10);
        }
    });

    const maxKg = Math.max(
        ...months.map(month => month.kg),
        1
    );

    const chartHTML = months.map(month => {
        const height = (month.kg / maxKg) * 100;

        return `
            <div class="chart-column">

                <strong>${month.kg.toFixed(1)}</strong>

                <div class="chart-bar"
                    style="height:${Math.max(height, 3)}%">
                </div>

                <small>${month.label}</small>

            </div>
        `;
    }).join("");

    /* REVENUE CHART */

    const maxRevenue = Math.max(
        ...months.map(month => month.revenue),
        1
    );

    const revenueChart = months.map(month => `
        <div class="chart-column">

            <strong>${Math.round(month.revenue)}</strong>

            <div class="chart-bar"
                style="height:${Math.max(
                    (month.revenue / maxRevenue) * 100,
                    3
                )}%">
            </div>

            <small>${month.label}</small>

        </div>
    `).join("");

    /* TOP LOCATIONS */

    const locations = {};

    approved.forEach(report => {
        const name = report.location || "Unknown";

        locations[name] =
            (locations[name] || 0) +
            Number(report.weight);
    });

    const locationHTML = Object.entries(locations)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, kg], index) => `
            <tr>
                <td>${index + 1}. ${escapeHTML(name)}</td>
                <td>${kg.toFixed(1)} kg</td>
            </tr>
        `).join("");

    screen.innerHTML = `
        <section class="app-page">

            <p class="eyebrow">
                ECOTRACK BUSINESS INTELLIGENCE
            </p>

            <div class="welcome-row">

                <div>
                    <h1>Business Insights <span>↗</span></h1>

                    <p class="muted">
                        Collection and financial performance overview.
                    </p>
                </div>

            </div>

            <div class="analytics-grid">

                <div class="analytics-card">
                    <div class="analytics-icon">♻</div>
                    <p>Total Waste Collected</p>
                    <h3>${collectedKg.toFixed(1)} kg</h3>
                    <span class="analytics-growth">
                        Approved collection
                    </span>
                </div>

                <div class="analytics-card">
                    <div class="analytics-icon">₹</div>
                    <p>Estimated Revenue</p>
                    <h3>${money(revenue)}</h3>
                    <span class="analytics-growth">
                        Based on material rates
                    </span>
                </div>

                <div class="analytics-card">
                    <div class="analytics-icon">↗</div>
                    <p>Operational Expenses</p>
                    <h3>${money(expenses)}</h3>
                    <span class="analytics-growth">
                        Demo cost assumption
                    </span>
                </div>

                <div class="analytics-card">
                    <div class="analytics-icon">◈</div>
                    <p>Estimated Net Profit</p>
                    <h3 class="${profit >= 0
                        ? "profit-positive"
                        : "profit-negative"}">
                        ${money(profit)}
                    </h3>
                    <span class="analytics-growth">
                        Revenue minus expenses
                    </span>
                </div>

                <div class="analytics-card">
                    <div class="analytics-icon">♙</div>
                    <p>Registered Users</p>
                    <h3>${totalUsers}</h3>
                    <span class="analytics-growth">
                        Total accounts
                    </span>
                </div>

                <div class="analytics-card">
                    <div class="analytics-icon">▤</div>
                    <p>Pending Waste</p>
                    <h3>${pendingKg.toFixed(1)} kg</h3>
                    <span class="analytics-growth">
                        Awaiting approval
                    </span>
                </div>

            </div>

            <div class="analytics-section">

                <h2>Collection Overview</h2>

                <p class="muted">
                    Current report approval status.
                </p>

                <div class="mini-summary">

                    <div>
                        <strong>${approved.length}</strong>
                        <span>Approved Reports</span>
                    </div>

                    <div>
                        <strong>${pending.length}</strong>
                        <span>Pending Reports</span>
                    </div>

                    <div>
                        <strong>${rejected.length}</strong>
                        <span>Rejected Reports</span>
                    </div>

                    <div>
                        <strong>${reports.length}</strong>
                        <span>Total Reports</span>
                    </div>

                </div>

            </div>

            <div class="analytics-section">

                <h2>Monthly Waste Collection</h2>

                <p class="muted">
                    Approved plastic collection over the last six months (KG).
                </p>

                <div class="analytics-chart">
                    ${chartHTML}
                </div>

            </div>

            <div class="analytics-section">

                <h2>Monthly Revenue</h2>

                <p class="muted">
                    Estimated material value in rupees.
                </p>

                <div class="analytics-chart">
                    ${revenueChart}
                </div>

            </div>

            <div class="analytics-section">

                <h2>Plastic Category Analysis</h2>

                <p class="muted">
                    Category-wise approved waste.
                </p>

                ${categoryHTML}

            </div>

            <div class="analytics-section">

                <h2>Top Collection Locations</h2>

                <p class="muted">
                    Locations ranked by approved waste weight.
                </p>

                <div class="business-table-wrap">

                    <table class="business-table">

                        <thead>
                            <tr>
                                <th>Location</th>
                                <th>Collection</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${locationHTML ||
                                `<tr>
                                    <td colspan="2">
                                        No approved collection yet.
                                    </td>
                                </tr>`
                            }
                        </tbody>

                    </table>

                </div>

            </div>

            <p class="muted">
                Financial values are illustrative estimates, not actual sales,
                verified expenses or accounting profit.
            </p>

        </section>
    `;
}

/* =========================================
   ECO REWARDS
========================================= */

function renderRewards() {
    const reports = getUserReports();
    const points = totalPoints(reports);

    const approvedKg = totalWeight(
        reports.filter(report => report.status === "Approved")
    );

    screen.innerHTML = `
        <section class="app-page">

            ${backButton()}

            <p class="eyebrow">EVERY ACTION COUNTS</p>

            <h1>Eco Rewards</h1>

            <p class="muted page-intro">
                Your points are awarded after reports are approved.
            </p>

            <div class="rewards-hero">

                <span>YOUR ECO BALANCE</span>

                <h2>✧ ${points}</h2>

                <p>
                    Approved waste contribution:
                    ${approvedKg.toFixed(1)} kg
                </p>

                <div class="reward-rule">
                    10 points per approved kg
                </div>

            </div>

            <div class="section-title">
                <h2>Your Progress</h2>
            </div>

            <div class="detail-card">

                <span>01</span>

                <div>
                    <strong>First approved report</strong>

                    <p>
                        ${points > 0
                            ? "Congratulations! Your contribution has been verified."
                            : "Get your first report approved."}
                    </p>
                </div>

            </div>

            <div class="detail-card">

                <span>02</span>

                <div>
                    <strong>Collection milestone</strong>

                    <p>
                        ${Math.min(approvedKg, 10).toFixed(1)}
                        / 10 kg towards your next milestone.
                    </p>
                </div>

            </div>

        </section>
    `;
}

/* =========================================
   PROFILE
========================================= */

function renderProfile() {
    const profile = getProfile();
    const reports = getUserReports();
    const points = totalPoints(reports);

    screen.innerHTML = `
        <section class="app-page">

            <p class="eyebrow">YOUR ECO SPACE</p>

            <h1>My Profile</h1>

            <div class="profile-card">

                <div class="profile-avatar">

                    ${profile.photo
                        ? `<img src="${escapeHTML(profile.photo)}" alt="Profile">`
                        : escapeHTML(getInitial(profile.name))
                    }

                </div>

                <h2>${escapeHTML(profile.name)}</h2>

                <p>${escapeHTML(profile.email)}</p>

                <button
                    class="text-button"
                    onclick="navigateTo('edit-profile')">
                    Edit Profile →
                </button>

            </div>

            <div class="mini-summary">

                <div>
                    <strong>${reports.length}</strong>
                    <span>Total Reports</span>
                </div>

                <div>
                    <strong>${points}</strong>
                    <span>Eco Points</span>
                </div>

            </div>

            <div class="section-title">
                <h2>Account Settings</h2>
            </div>

            <button class="settings-row"
                onclick="navigateTo('edit-profile')">
                Edit Profile <span>→</span>
            </button>

            <button class="settings-row"
                onclick="navigateTo('reports')">
                My Activity <span>→</span>
            </button>

            <button class="settings-row"
                onclick="navigateTo('analytics')">
                Business Insights <span>→</span>
            </button>

            <button class="settings-row"
                onclick="navigateTo('rewards')">
                Eco Rewards <span>→</span>
            </button>

            <button class="settings-row"
                onclick="navigateTo('notifications')">
                Notifications <span>→</span>
            </button>

            <button class="settings-row logout-row"
                onclick="logout()">
                Sign Out <span>↗</span>
            </button>

        </section>
    `;
}

/* =========================================
   EDIT PROFILE
========================================= */

function renderEditProfile() {
    const profile = getProfile();

    screen.innerHTML = `
        <section class="app-page">

            ${backButton("profile")}

            <p class="eyebrow">ACCOUNT SETTINGS</p>

            <h1>Edit Profile</h1>

            <form class="app-form" id="profileForm">

                <label>Full name</label>

                <input
                    id="profileName"
                    maxlength="80"
                    value="${escapeHTML(profile.name)}"
                    required
                >

                <label>Profile photo</label>

                <input
                    id="profilePhoto"
                    type="file"
                    accept="image/*"
                >

                <div id="profilePreview" class="photo-preview"></div>

                <p id="profileMessage" class="form-message"></p>

                <button class="primary-btn full-btn" type="submit">
                    Save Changes →
                </button>

            </form>

        </section>
    `;

    let photo = profile.photo || "";

    document.getElementById("profilePhoto")
        .addEventListener("change", event => {

            const file = event.target.files[0];

            const preview = document.getElementById("profilePreview");
            const message = document.getElementById("profileMessage");

            preview.replaceChildren();
            message.textContent = "";

            if (!file) return;

            if (!file.type.startsWith("image/") ||
                file.size > 700 * 1024) {

                message.textContent =
                    "Choose an image smaller than 700 KB.";

                event.target.value = "";
                return;
            }

            const reader = new FileReader();

            reader.onload = () => {
                photo = reader.result;

                const image = document.createElement("img");
                image.src = photo;
                image.alt = "Profile preview";

                preview.appendChild(image);
            };

            reader.readAsDataURL(file);
        });

    document.getElementById("profileForm")
        .addEventListener("submit", event => {

            event.preventDefault();

            const name = document.getElementById("profileName")
                .value.trim();

            const message = document.getElementById("profileMessage");

            if (name.length < 2) {
                message.textContent = "Enter a valid name.";
                return;
            }

            const updated = updateProfile({
                ...profile,
                name,
                photo
            });

            if (updated) {
                renderScreen();
            }
        });
}

/* =========================================
   ADMIN DASHBOARD
========================================= */

function renderAdmin() {
    const reports = getReports();

    const pending = reports.filter(
        report => report.status === "Pending"
    );

    const approved = reports.filter(
        report => report.status === "Approved"
    );

    const kg = totalWeight(approved);

    const rates = {
        "Plastic bottles": 30,
        "Plastic bags": 12,
        "Food packaging": 18,
        "Mixed plastic": 15,
        "Other plastic waste": 10
    };

    const revenue = approved.reduce((sum, report) =>
        sum +
        Number(report.weight) *
        (rates[report.type] || 10),
        0
    );

    const reportHTML = reports.slice().reverse().map(report => `
        <article class="activity-card">

            <div class="activity-icon">♻</div>

            <div class="activity-info">

                <strong>${escapeHTML(report.type)}</strong>

                <p>
                    ${escapeHTML(report.location)}
                    · ${escapeHTML(report.email)}
                </p>

                <p>
                    ${Number(report.weight).toFixed(1)} kg
                    · ${escapeHTML(report.date)}
                </p>

                <span class="status ${String(report.status).toLowerCase()}">
                    ${escapeHTML(report.status)}
                </span>

            </div>

            <div class="admin-actions">

                ${report.status === "Pending" ? `

                    <button class="small-btn"
                        onclick="updateReportStatus('${escapeHTML(report.id)}','Approved')">
                        Approve
                    </button>

                    <button class="small-btn danger-btn"
                        onclick="updateReportStatus('${escapeHTML(report.id)}','Rejected')">
                        Reject
                    </button>

                ` : ""}

            </div>

        </article>
    `).join("");

    screen.innerHTML = `
        <section class="app-page">

            <p class="eyebrow">ECOTRACK ADMINISTRATION</p>

            <div class="welcome-row">

                <div>
                    <h1>Admin Dashboard</h1>

                    <p class="muted">
                        Manage collection and business performance.
                    </p>
                </div>

                <button class="text-button" onclick="logout()">
                    Sign Out ↗
                </button>

            </div>

            <div class="analytics-grid">

                <div class="analytics-card">
                    <div class="analytics-icon">♻</div>
                    <p>Approved Collection</p>
                    <h3>${kg.toFixed(1)} kg</h3>
                </div>

                <div class="analytics-card">
                    <div class="analytics-icon">₹</div>
                    <p>Estimated Revenue</p>
                    <h3>${money(revenue)}</h3>
                </div>

                <div class="analytics-card">
                    <div class="analytics-icon">▤</div>
                    <p>Pending Reports</p>
                    <h3>${pending.length}</h3>
                </div>

                <div class="analytics-card">
                    <div class="analytics-icon">♙</div>
                    <p>Registered Users</p>
                    <h3>${getUsers().length}</h3>
                </div>

            </div>

            <div class="section-title">

                <h2>Report Management</h2>

                <span class="status pending">
                    ${pending.length} pending
                </span>

            </div>

            ${reports.length
                ? reportHTML
                : `
                    <div class="empty-card">
                        <span>▤</span>
                        <h3>No Reports Available</h3>
                        <p>New user submissions will appear here.</p>
                    </div>
                `
            }

            <p class="muted">
                Admin demo mode: changes are stored only in this browser.
            </p>

        </section>
    `;
}

/* =========================================
   UPDATE REPORT STATUS
========================================= */

function updateReportStatus(id, status) {
    if (!["Approved", "Rejected"].includes(status)) {
        return;
    }

    const reports = getReports();

    const index = reports.findIndex(
        report => report.id === id
    );

    if (index < 0) return;

    if (reports[index].status !== "Pending") {
        return;
    }

    reports[index].status = status;

    if (saveData(KEYS.reports, reports)) {
        renderScreen();
    }
}

/* =========================================
   NOTIFICATIONS
========================================= */

function renderNotifications() {
    const reports = getUserReports();

    const recent = reports.slice().reverse().slice(0, 10);

    screen.innerHTML = `
        <section class="app-page">

            ${backButton()}

            <p class="eyebrow">UPDATES</p>

            <h1>Notifications</h1>

            ${recent.length
                ? recent.map(report => `
                    <div class="detail-card">

                        <span>♻</span>

                        <div>

                            <strong>
                                ${escapeHTML(report.type)}
                                report ${escapeHTML(report.status)}
                            </strong>

                            <p>
                                ${escapeHTML(report.location)}
                                · ${escapeHTML(report.date)}
                            </p>

                        </div>

                    </div>
                `).join("")
                : `
                    <div class="empty-card">
                        <span>♧</span>
                        <h3>No Notifications</h3>
                        <p>Your report updates will appear here.</p>
                    </div>
                `
            }

        </section>
    `;
}

/* =========================================
   LOGOUT
========================================= */

function logout() {
    localStorage.removeItem(KEYS.session);
    navigateTo("login", true);
}

/* =========================================
   MAIN SCREEN RENDERER
========================================= */

function renderScreen() {
    if (!screen) return;

    const views = {
        login: renderLogin,
        register: renderRegister,
        home: renderHome,
        report: renderReport,
        success: renderSuccess,
        reports: renderReports,
        analytics: renderAnalytics,
        rewards: renderRewards,
        profile: renderProfile,
        "edit-profile": renderEditProfile,
        notifications: renderNotifications,
        admin: renderAdmin
    };

    updateHeader();

    document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.toggle(
            "active",
            item.dataset.screen === currentScreen
        );
    });

    const selectedView = views[currentScreen] || renderLogin;

    selectedView();

    window.scrollTo({
        top: 0,
        behavior: "auto"
    });
}

/* =========================================
   APPLICATION START
========================================= */

function startApplication() {
    const session = getSession();
    const hash = location.hash.slice(1);

    if (session?.role === "admin") {
        currentScreen = "admin";

    } else if (session?.role === "user") {

        currentScreen =
            pages.includes(hash) &&
            !["login", "register", "admin"].includes(hash)
                ? hash
                : "home";

    } else {
        currentScreen = "login";
    }

    history.replaceState(
        { page: currentScreen },
        "",
        "#" + currentScreen
    );

    renderScreen();
}

startApplication();
