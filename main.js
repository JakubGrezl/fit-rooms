// Access the environment variable
const API_URL = import.meta.env.VITE_API_URL;

async function fetchAndRenderData() {
    const timelineBody = document.getElementById('timeline-body');
    const dateDisplay = document.getElementById('date-display');

    try {
        const response = await fetch(API_URL);

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        let roomsData = await response.json();

        // --- NEW SORTING LOGIC ---
        // Sort the data: Seminars first, then alphabetical for the rest
        roomsData.sort((a, b) => {
            if (a.type === 'seminar' && b.type !== 'seminar') return -1;
            if (a.type !== 'seminar' && b.type === 'seminar') return 1;
            // If neither or both are seminars, sort them alphabetically
            return a.type.localeCompare(b.type);
        });
        // -------------------------

        // Update the date display based on the first available item
        if (roomsData.length > 0 && roomsData[0].availability.length > 0) {
            const firstDate = new Date(roomsData[0].availability[0].from);
            dateDisplay.textContent = firstDate.toLocaleDateString('en-US', {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            });
        }

        // Generate HTML
        let htmlContent = '';

        roomsData.forEach(room => {
            htmlContent += `
                <div class="timeline-row">
                    <div class="room-label">${room.room} <span class="room-type">${room.type}</span></div>
            `;

            room.availability.forEach(slot => {
                const startCol = timeToGridColumn(slot.from);
                const endCol = timeToGridColumn(slot.to);

                // Only render if the slot is valid and has a duration
                if (startCol && endCol && startCol !== endCol) {
                    const startTime = formatTime(slot.from);
                    const endTime = formatTime(slot.to);
                    htmlContent += `<div class="slot ${room.type}" style="grid-column: ${startCol} / ${endCol};" title="${startTime} - ${endTime}"></div>`;
                }
            });

            htmlContent += `</div>`;
        });

        timelineBody.innerHTML = htmlContent;

    } catch (error) {
        console.error("Failed to load timeline:", error);
        timelineBody.innerHTML = `<div style="padding: 20px; color: #ef4444;">Error loading data: ${error.message}</div>`;
    }
}

// Utility: Convert ISO time to CSS Grid Column
// 06:00 is column 2. Every 15 minutes is 1 column.
function timeToGridColumn(isoString) {
    const date = new Date(isoString);
    const hours = date.getHours();
    const minutes = date.getMinutes();

    const timelineStartHour = 6;

    // Ignore times outside our 06:00 - 22:00 grid
    if (hours < timelineStartHour || hours > 22) return null;

    const hoursDiff = hours - timelineStartHour;
    const minutesDiff = minutes / 15;

    // Col 1 is labels. Col 2 starts at 06:00.
    return 2 + (hoursDiff * 4) + minutesDiff;
}

// Utility: Format ISO string to HH:MM for tooltips
function formatTime(isoString) {
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Start the app
fetchAndRenderData();