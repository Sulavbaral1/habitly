const STORAGE_KEY = "habitly_habits";

const defaultHabits = [
    { id: 1, name: "Read a Book", emoji: "📚", completedDates: [] },
    { id: 2, name: "Drink Water", emoji: "💧", completedDates: [] },
    { id: 3, name: "Morning Exercise", emoji: "🏃", completedDates: [] },
    { id: 4, name: "Meditation", emoji: "🧘", completedDates: [] },
    { id: 5, name: "Daily Journaling", emoji: "✍️", completedDates: [] }
];

const fallbackQuotes = [
    {
        quote: "Great things are done by a series of small things brought together.",
        author: "Vincent van Gogh"
    },
    {
        quote: "It always seems impossible until it's done.",
        author: "Nelson Mandela"
    },
    {
        quote: "Success is the sum of small efforts repeated day in and day out.",
        author: "Robert Collier"
    }
];

let habits = loadHabits();
let selectedEmoji = "📚";
let selectedFilter = "all";


// 2. DATE HELPERS

// Returns a local date as YYYY-MM-DD.
// daysAgo = 0 means today, 1 means yesterday, and so on.
function getDateString(daysAgo = 0) {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getTodayDate() {
    return getDateString(0);
}

function getDayLabel(dateString) {
    // Use local noon to avoid timezone changes around midnight.
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day, 12);
    return date.toLocaleDateString("en-US", { weekday: "short" });
}

function updateDate() {
    const currentDate = document.getElementById("currentDate");

    if (currentDate) {
        currentDate.textContent = new Date().toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }
}


// 3. STREAK CALCULATION

// Count consecutive completed days from today.
// If today is not completed, begin counting from yesterday.
function calculateStreak(completedDates) {
    if (!Array.isArray(completedDates) || completedDates.length === 0) {
        return 0;
    }

    const completedSet = new Set(completedDates);
    let daysAgo = completedSet.has(getDateString(0)) ? 0 : 1;
    let streak = 0;

    while (completedSet.has(getDateString(daysAgo))) {
        streak++;
        daysAgo++;
    }

    return streak;
}


// 4. SAVE AND LOAD HABITS

function saveHabits() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
    } catch (error) {
        console.error("Could not save habits:", error);
        showMessage("Unable to save your habits on this browser.", "error");
    }
}

function loadHabits() {
    try {
        const savedHabits = localStorage.getItem(STORAGE_KEY);

        if (savedHabits !== null) {
            const parsedHabits = JSON.parse(savedHabits);

            const validHabits = Array.isArray(parsedHabits) &&
                parsedHabits.every(habit =>
                    habit &&
                    Number.isSafeInteger(habit.id) &&
                    typeof habit.name === "string" &&
                    typeof habit.emoji === "string" &&
                    Array.isArray(habit.completedDates) &&
                    habit.completedDates.every(date => typeof date === "string")
                );

            if (validHabits) {
                return parsedHabits;
            }

            console.warn("Invalid saved habits. Using defaults.");
        }
    } catch (error) {
        console.error("Could not load saved habits:", error);
    }

    return defaultHabits.map(habit => ({
        ...habit,
        completedDates: [...habit.completedDates]
    }));
}


// 5. ESCAPE HTML

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}


// 6. CREATE A HABIT CARD

function createHabitCard(habit) {
    const completedToday = habit.completedDates.includes(getTodayDate());
    const streak = calculateStreak(habit.completedDates);

    return `
        <article class="habit-card ${completedToday ? "completed" : ""}">
            <div class="habit-card-top">
                <div class="habit-emoji">${escapeHTML(habit.emoji)}</div>

                <button
                    type="button"
                    class="delete-btn"
                    data-action="delete"
                    data-id="${habit.id}"
                    aria-label="Delete ${escapeHTML(habit.name)}"
                    title="Delete habit"
                >
                    🗑️
                </button>
            </div>

            <h3>${escapeHTML(habit.name)}</h3>

            <p>Build consistency and make progress every day.</p>

            <div class="habit-streak">
                🔥 <strong>${streak}</strong>
                <span>${streak === 1 ? "day streak" : "day streak"}</span>
            </div>

            <button
                type="button"
                class="complete-btn ${completedToday ? "done" : ""}"
                data-action="complete"
                data-id="${habit.id}"
                aria-pressed="${completedToday}"
            >
                ${completedToday ? "✓ Completed" : "✓ Complete"}
            </button>
        </article>
    `;
}


// 7. FILTER HABITS

function getFilteredHabits() {
    const today = getTodayDate();

    if (selectedFilter === "done") {
        return habits.filter(habit => habit.completedDates.includes(today));
    }

    if (selectedFilter === "pending") {
        return habits.filter(habit => !habit.completedDates.includes(today));
    }

    return habits;
}

function setupFilters() {
    const filterButtons = document.querySelectorAll(".filter-btn");

    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            selectedFilter = button.dataset.filter;

            filterButtons.forEach(filterButton => {
                const isActive = filterButton.dataset.filter === selectedFilter;
                filterButton.classList.toggle("active", isActive);
                filterButton.setAttribute("aria-pressed", String(isActive));
            });

            renderHabits();
        });
    });
}


// 8. UPDATE SUMMARY STATISTICS

function updateSummary() {
    const today = getTodayDate();

    const doneToday = habits.filter(habit =>
        habit.completedDates.includes(today)
    ).length;

    const bestStreak = habits.reduce((highest, habit) => {
        return Math.max(highest, calculateStreak(habit.completedDates));
    }, 0);

    const weeklyTotal = habits.length * 7;

    let weeklyCompleted = 0;

    if (weeklyTotal > 0) {
        for (let daysAgo = 0; daysAgo < 7; daysAgo++) {
            const date = getDateString(daysAgo);

            weeklyCompleted += habits.filter(habit =>
                habit.completedDates.includes(date)
            ).length;
        }
    }

    const weeklyRate = weeklyTotal === 0
        ? 0
        : Math.round((weeklyCompleted / weeklyTotal) * 100);

    const doneTodayElement = document.getElementById("doneTodayStat");
    const bestStreakElement = document.getElementById("bestStreakStat");
    const thisWeekElement = document.getElementById("thisWeekStat");

    if (doneTodayElement) {
        doneTodayElement.textContent = `${doneToday}/${habits.length}`;
    }

    if (bestStreakElement) {
        bestStreakElement.innerHTML =
            `${bestStreak} <span class="stat-unit">days</span>`;
    }

    if (thisWeekElement) {
        thisWeekElement.innerHTML =
            `${weeklyRate}<span class="stat-unit">%</span>`;
    }
}


// 9. GENERATE WEEKLY CHART

function updateWeeklyChart() {
    const chart = document.getElementById("weeklyChart");

    if (!chart) return;

    if (habits.length === 0) {
        chart.innerHTML = `
            <p class="chart-empty">Add habits to see your weekly progress.</p>
        `;
        return;
    }

    const days = [];

    // Oldest day first, today last.
    for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
        const date = getDateString(daysAgo);
        const completedCount = habits.filter(habit =>
            habit.completedDates.includes(date)
        ).length;

        const percentage = Math.round(
            (completedCount / habits.length) * 100
        );

        days.push({
            date,
            label: getDayLabel(date),
            percentage,
            isToday: daysAgo === 0
        });
    }

    chart.innerHTML = days.map(day => `
        <div class="chart-day ${day.isToday ? "today" : ""}"
             title="${day.date}: ${day.percentage}% completed">
            <span class="chart-percentage">${day.percentage}%</span>

            <div class="chart-bar-track">
                <div
                    class="chart-bar-fill"
                    style="height: ${day.percentage}%"
                ></div>
            </div>

            <span class="chart-day-label">${day.label}</span>
        </div>
    `).join("");
}


// 10. RENDER HABITS

function renderHabits() {
    const habitsGrid = document.getElementById("habitsGrid");
    const habitCount = document.getElementById("habitCount");

    if (!habitsGrid) return;

    if (habitCount) {
        habitCount.textContent =
            `${habits.length} ${habits.length === 1 ? "Habit" : "Habits"}`;
    }

    if (habits.length === 0) {
        habitsGrid.innerHTML = `
            <div class="empty-state">
                <div style="font-size: 40px;">🌱</div>
                <h3>No habits yet!</h3>
                <p>Add your first habit and start building a better routine.</p>
            </div>
        `;
    } else {
        const filteredHabits = getFilteredHabits();

        if (filteredHabits.length === 0) {
            const message = selectedFilter === "done"
                ? "No habits completed today yet."
                : "All habits are completed today. Great work! 🎉";

            habitsGrid.innerHTML = `
                <div class="empty-state">
                    <div style="font-size: 40px;">🌟</div>
                    <h3>Nothing to show</h3>
                    <p>${message}</p>
                </div>
            `;
        } else {
            habitsGrid.innerHTML = filteredHabits
                .map(createHabitCard)
                .join("");
        }
    }

    updateSummary();
    updateWeeklyChart();
}


// 11. FORM MESSAGES

function showMessage(message, type = "success") {
    const formMessage = document.getElementById("formMessage");

    if (!formMessage) return;

    formMessage.textContent = message;
    formMessage.className = `form-message ${type}`;
}


// 12. ADD A NEW HABIT

function addHabit(name) {
    const cleanName = name.trim();

    if (!cleanName) {
        showMessage("Please enter a habit name.", "error");
        return;
    }

    const duplicate = habits.some(habit =>
        habit.name.toLowerCase() === cleanName.toLowerCase()
    );

    if (duplicate) {
        showMessage("This habit already exists. Try another name.", "error");
        return;
    }

    let newId = Date.now();

    while (habits.some(habit => habit.id === newId)) {
        newId++;
    }

    const newHabit = {
        id: newId,
        name: cleanName,
        emoji: selectedEmoji,
        completedDates: []
    };

    habits.push(newHabit);

    saveHabits();
    renderHabits();

    const habitInput = document.getElementById("habitInput");

    if (habitInput) {
        habitInput.value = "";
    }

    showMessage("Your new habit has been added! 🎉", "success");
}


// 13. COMPLETE OR UNDO A HABIT

function toggleComplete(id) {
    const habit = habits.find(item => item.id === id);

    if (!habit) return;

    const today = getTodayDate();

    if (habit.completedDates.includes(today)) {
        habit.completedDates = habit.completedDates.filter(
            date => date !== today
        );
    } else {
        habit.completedDates.push(today);
    }

    saveHabits();
    renderHabits();
}


// 14. DELETE A HABIT

function deleteHabit(id) {
    const habit = habits.find(item => item.id === id);

    if (!habit) return;

    const confirmed = confirm(
        `Are you sure you want to delete "${habit.name}"?`
    );

    if (!confirmed) return;

    habits = habits.filter(item => item.id !== id);

    saveHabits();
    renderHabits();

    showMessage("Habit deleted successfully.", "success");
}


// 15. EMOJI PICKER

function setupEmojiPicker() {
    const emojiButtons = document.querySelectorAll(".emoji-option");

    emojiButtons.forEach(button => {
        button.addEventListener("click", () => {
            selectedEmoji = button.dataset.emoji;

            emojiButtons.forEach(item => {
                item.classList.remove("selected");
                item.setAttribute("aria-pressed", "false");
            });

            button.classList.add("selected");
            button.setAttribute("aria-pressed", "true");
        });
    });
}


// 16. FORM SUBMISSION

function setupHabitForm() {
    const habitForm = document.getElementById("habitForm");

    if (!habitForm) return;

    habitForm.addEventListener("submit", event => {
        event.preventDefault();

        const habitInput = document.getElementById("habitInput");

        if (habitInput) {
            addHabit(habitInput.value);
        }
    });
}


// 17. HABIT CARD BUTTON EVENTS

function setupHabitEvents() {
    const habitsGrid = document.getElementById("habitsGrid");

    if (!habitsGrid) return;

    habitsGrid.addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");

        if (!button || !habitsGrid.contains(button)) return;

        const id = Number(button.dataset.id);

        if (!Number.isSafeInteger(id)) return;

        if (button.dataset.action === "complete") {
            toggleComplete(id);
        }

        if (button.dataset.action === "delete") {
            deleteHabit(id);
        }
    });
}




async function loadDailyQuote() {
    const quoteText = document.getElementById("quoteText");
    const quoteAuthor = document.getElementById("quoteAuthor");

    if (!quoteText || !quoteAuthor) return;

    quoteText.textContent = "Loading...";
    quoteAuthor.textContent = "";

    try {
        const response = await fetch("https://dummyjson.com/quotes/random");

        if (!response.ok) {
            throw new Error("Quote request failed");
        }

        const data = await response.json();

        if (
            typeof data.quote !== "string" ||
            typeof data.author !== "string"
        ) {
            throw new Error("Invalid quote response");
        }

        quoteText.textContent = `"${data.quote}"`;
        quoteAuthor.textContent = `— ${data.author}`;
    } catch (error) {
        console.error("Could not fetch quote:", error);

        const randomIndex = Math.floor(
            Math.random() * fallbackQuotes.length
        );

        const quote = fallbackQuotes[randomIndex];

        quoteText.textContent = `"${quote.quote}"`;
        quoteAuthor.textContent = `— ${quote.author}`;
    }
}


function initHabitly() {
    updateDate();
    setupHabitForm();
    setupEmojiPicker();
    setupHabitEvents();
    setupFilters();

    renderHabits();
    loadDailyQuote();
}

document.addEventListener("DOMContentLoaded", initHabitly);

