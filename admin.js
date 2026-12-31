
import { db } from "../firebase.js";

import {
    getAuth,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
    collection,
    getDocs,
    query,
    orderBy
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const auth = getAuth();

const loginScreen = document.getElementById("loginScreen");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");

const ADMIN_EMAIL = "muhammadebaad460@gmail.com";

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginBtn.disabled = true;
    loginBtn.textContent = "Signing in...";
    loginMessage.textContent = "";

    try {
        if (email.toLowerCase() !== ADMIN_EMAIL) {
            throw new Error("This email is not authorized.");
        }

        await signInWithEmailAndPassword(auth, email, password);

    } catch (error) {
        loginMessage.textContent = "Login failed: " + error.message;
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = "Sign In →";
    }
});

onAuthStateChanged(auth, async (user) => {
    if (user && user.email?.toLowerCase() === ADMIN_EMAIL) {
        loginScreen.classList.add("hidden");
        dashboard.classList.remove("hidden");
        await loadDashboard();
    } else {
        if (user) await signOut(auth);

        dashboard.classList.add("hidden");
        loginScreen.classList.remove("hidden");
    }
});

logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
});

async function getCollectionData(collectionName) {
    const q = query(
        collection(db, collectionName),
        orderBy("createdAt", "desc")
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    }));
}

function formatDate(timestamp) {
    if (!timestamp || !timestamp.toDate) {
        return "Time not available";
    }

    return timestamp.toDate().toLocaleString();
}

function safeText(value) {
    const element = document.createElement("span");
    element.textContent = String(value ?? "");
    return element.innerHTML;
}

function responseCard(item) {
    const accepted = item.answer === "accepted";

    return `
        <div class="data-card">
            <div>
                <strong>Mahnoor</strong>
                <span class="status ${accepted ? "yes" : "no"}">
                    ${accepted ? "YES ❤️" : "NO"}
                </span>
            </div>
            <small>${formatDate(item.createdAt)}</small>
        </div>
    `;
}

function feelingCard(item) {
    return `
        <div class="feeling-card">
            <h3>💌 Mahnoor's Message</h3>
            <p>${safeText(item.message)}</p>
            <small>${formatDate(item.createdAt)}</small>
        </div>
    `;
}

function showError(elementId, error) {
    document.getElementById(elementId).textContent =
        "Could not load data: " + error.message;
}

async function loadDashboard() {
    try {
        const [responses, feelings] = await Promise.all([
            getCollectionData("responses"),
            getCollectionData("feelings")
        ]);

        const accepted = responses.filter(
            item => item.answer === "accepted"
        ).length;

        const rejected = responses.filter(
            item => item.answer === "rejected"
        ).length;

        document.getElementById("totalResponses").textContent =
            responses.length;

        document.getElementById("acceptedCount").textContent = accepted;
        document.getElementById("rejectedCount").textContent = rejected;

        document.getElementById("totalFeelings").textContent =
            feelings.length;

        document.getElementById("recentResponses").innerHTML =
            responses.length
                ? responses.slice(0, 5).map(responseCard).join("")
                : "No responses received yet.";

        document.getElementById("allResponses").innerHTML =
            responses.length
                ? responses.map(responseCard).join("")
                : "No responses received yet.";

        document.getElementById("recentFeelings").innerHTML =
            feelings.length
                ? feelings.slice(0, 3).map(feelingCard).join("")
                : "No feelings received yet.";

        document.getElementById("allFeelings").innerHTML =
            feelings.length
                ? feelings.map(feelingCard).join("")
                : "No feelings received yet.";

    } catch (error) {
        console.error(error);

        showError("recentResponses", error);
        showError("recentFeelings", error);
        showError("allResponses", error);
        showError("allFeelings", error);
    }
}

// Dashboard navigation
const sections = {
    overview: "overviewSection",
    responses: "responsesSection",
    feelings: "feelingsSection"
};

function showSection(name) {
    Object.entries(sections).forEach(([key, id]) => {
        document.getElementById(id).classList.toggle(
            "hidden",
            key !== name
        );
    });

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.section === name
        );
    });

    const titles = {
        overview: "Dashboard",
        responses: "Responses",
        feelings: "Feelings & Messages"
    };

    document.getElementById("pageTitle").textContent = titles[name];
}

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        showSection(button.dataset.section);
    });
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
        showSection(button.dataset.go);
    });
});
