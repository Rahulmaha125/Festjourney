

let currentLat, currentLng;
let map, routeControl;


navigator.geolocation.getCurrentPosition(
    (pos) => {
        currentLat = pos.coords.latitude;
        currentLng = pos.coords.longitude;

        map = L.map("map").setView([currentLat, currentLng], 7);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "© OpenStreetMap"
        }).addTo(map);

        L.marker([currentLat, currentLng])
            .addTo(map)
            .bindPopup("📍 Your Location")
            .openPopup();
    },
    () => {
        alert("GPS access denied. Please enable location.");
    }
);


async function generatePlan() {
    const destination = document.getElementById("destination").value;
    const days = parseInt(document.getElementById("days").value);
    const mode = document.getElementById("travelMode").value;
    const userType = document.getElementById("userType").value;

    if (!destination || !days) {
        alert("Please fill all details");
        return;
    }

    document.getElementById("distance").innerHTML =
        `<div class="card">⏳ Calculating route...</div>`;

    
    const geoRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${destination}`
    );
    const geoData = await geoRes.json();

    if (geoData.length === 0) {
        alert("Destination not found");
        return;
    }

    const dLat = geoData[0].lat;
    const dLng = geoData[0].lon;

    
    if (routeControl) {
        map.removeControl(routeControl);
    }

    routeControl = L.Routing.control({
        waypoints: [
            L.latLng(currentLat, currentLng),
            L.latLng(dLat, dLng)
        ],
        addWaypoints: false,
        draggableWaypoints: false,
        show: false,
        lineOptions: {
            styles: [{ weight: 5 }]
        }
    }).addTo(map);

    routeControl.on("routesfound", function (e) {
        const km = (e.routes[0].summary.totalDistance / 1000).toFixed(1);

        document.getElementById("distance").innerHTML = `
            <div class="card">
                <h3>🛣 Distance</h3>
                <p><b>${km} KM</b></p>
            </div>
        `;

        calculateBudget(km, days, mode, userType);
        loadTouristSpots(dLat, dLng, days);
        loadEmergency(dLat, dLng);
    });
}


function calculateBudget(km, days, mode, userType) {
    const travelRate = {
        car: 12,
        bike: 5,
        bus: 3,
        train: 2
    };

    const travel = Math.round(km * travelRate[mode]);
    const stay = days * (userType === "indian" ? 1200 : 3000);
    const food = days * (userType === "indian" ? 500 : 1200);
    const misc = days * 300;

    const total = travel + stay + food + misc;

    document.getElementById("budgetCards").innerHTML = `
        <div class="card">🚗 Travel<br><b>₹${travel}</b></div>
        <div class="card">🏨 Stay<br><b>₹${stay}</b></div>
        <div class="card">🍽 Food<br><b>₹${food}</b></div>
        <div class="card">📦 Misc<br><b>₹${misc}</b></div>
        <div class="card">
            <h3>Total Budget</h3>
            <h2>₹${total}</h2>
            <small>≈ ₹${Math.round(total / days)} / day</small>
        </div>
    `;
     
}


async function loadTouristSpots(lat, lng, days) {
    document.getElementById("dayWisePlan").innerHTML =
        `<div class="card">⏳ Loading tourist spots...</div>`;

    const query = `
    [out:json];
    node(around:100000,${lat},${lng})["tourism"];
    out 40;
    `;

    const res = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        body: query
    });
    const data = await res.json();

    if (!data.elements || data.elements.length === 0) {
        document.getElementById("dayWisePlan").innerHTML =
            `<div class="card">No tourist spots found</div>`;
        return;
    }

    const spotsPerDay = Math.max(3, Math.floor(data.elements.length / days));
    let html = `<h2>📅 Day-wise Plan</h2>`;

    for (let d = 1; d <= days; d++) {
        html += `<div class="day-card">
                    <h3>Day ${d}</h3>
                    <ul>`;
        data.elements
            .slice((d - 1) * spotsPerDay, d * spotsPerDay)
            .forEach((spot) => {
                html += `<li>📍 ${spot.tags.name || "Tourist Spot"}</li>`;
            });
        html += `</ul></div>`;
    }

    document.getElementById("dayWisePlan").innerHTML = html;
}


async function loadEmergency(lat, lng) {

    document.getElementById("emergency").innerHTML =
        `<div class="card">⏳ Loading emergency services...</div>`;

    const query = `
    [out:json];
    (
      node(around:5000,${lat},${lng})["amenity"="hospital"];
      node(around:5000,${lat},${lng})["amenity"="police"];
      node(around:5000,${lat},${lng})["amenity"="atm"];
    );
    out 20;
    `;

    const res = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        body: query
    });
    const data = await res.json();

    let hospitals = "";
    let police = "";
    let atms = "";

    data.elements.forEach(e => {
        const name = e.tags.name || "Nearby Service";

        if (e.tags.amenity === "hospital") {
            hospitals += `<li>🏥 ${name}</li>`;
        }
        if (e.tags.amenity === "police") {
            police += `<li>🚓 ${name}</li>`;
        }
        if (e.tags.amenity === "atm") {
            atms += `<li>🏧 ${name}</li>`;
        }
    });

    let html = `
        <h2>🚨 Emergency & Help</h2>

        <div class="grid">
            <div class="card emergency">
                <h3>🏥 Hospitals</h3>
                <ul>${hospitals || "<li>No hospitals found</li>"}</ul>
            </div>

            <div class="card emergency">
                <h3>🚓 Police Stations</h3>
                <ul>${police || "<li>No police stations found</li>"}</ul>
                <p><b>📞 Police Helpline:</b> 112</p>
            </div>

            <div class="card emergency">
                <h3>🏧 ATMs</h3>
                <ul>${atms || "<li>No ATMs found</li>"}</ul>
            </div>
        </div>

        <div class="card emergency">
            <h3>📞 Important Helpline Numbers (India)</h3>
            <ul>
                <li>🚨 All Emergency: <b>112</b></li>
                <li>🚓 Police: <b>100</b></li>
                <li>🚑 Ambulance: <b>108</b></li>
                <li>🚒 Fire: <b>101</b></li>
                <li>👩 Women Helpline: <b>181</b></li>
                <li>🧒 Child Helpline: <b>1098</b></li>
                <li>🧠 Mental Health: <b>14416</b></li>
            </ul>
        </div>
    `;

    document.getElementById("emergency").innerHTML = html;
}


function goBack() {
    window.history.back();
}





async function saveAndDownloadPDF() {

   
    const distanceElement = document.querySelector("#distance b");
    if (!distanceElement) {
        alert("Please generate the trip plan first.");
        return;
    }

    
    const destination = document.getElementById("destination").value;
    const days = parseInt(document.getElementById("days").value);
    const mode = document.getElementById("travelMode").value;
    const userType = document.getElementById("userType").value;

    const distance = distanceElement.innerText;

    
    const budgetCards = document.querySelectorAll("#budgetCards .card b");

    const budget = {
        travel: budgetCards[0]?.innerText.replace("₹","") || "0",
        stay: budgetCards[1]?.innerText.replace("₹","") || "0",
        food: budgetCards[2]?.innerText.replace("₹","") || "0",
        misc: budgetCards[3]?.innerText.replace("₹","") || "0",
        total: document.querySelector("#budgetCards h2")?.innerText.replace("₹","") || "0"
    };

   
    const spots = [];
    document.querySelectorAll("#dayWisePlan li").forEach(li => {
        spots.push(li.innerText);
    });

    
    const emergencies = { hospitals: [], police: [], atms: [] };

    document.querySelectorAll("#emergency .emergency").forEach(card => {

        const title = card.querySelector("h3").innerText.toLowerCase();

        card.querySelectorAll("li").forEach(li => {

            if (title.includes("hospital")) {
                emergencies.hospitals.push(li.innerText);
            }
            else if (title.includes("police")) {
                emergencies.police.push(li.innerText);
            }
            else if (title.includes("atm")) {
                emergencies.atms.push(li.innerText);
            }

        });

    });

    
    try {

       const response = await fetch("/api/save_trip/", {
    method: "POST",
    headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": getCookie("csrftoken")
    },
            body: JSON.stringify({
                destination,
                days,
                mode,
                userType,
                distance,
                budget
            })
        });

        if (response.ok) {
            alert("✅ Trip data saved successfully in database.");
        } else {
            alert("⚠ Failed to save trip in database.");
        }

    } catch (error) {
        alert("❌ Database error occurred.");
        console.error(error);
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.setFont("helvetica", "normal");

    doc.setFontSize(16);
    doc.text("FestJourney Trip Plan Report", 10, 20);

    doc.setFontSize(12);
    doc.text(`Destination: ${destination}`, 10, 35);
    doc.text(`Number of Days: ${days}`, 10, 42);
    doc.text(`Travel Mode: ${mode}`, 10, 49);
    doc.text(`User Type: ${userType}`, 10, 56);
    doc.text(`Total Distance: ${distance}`, 10, 63);

    doc.text("Budget Details:", 10, 75);

    let y = 82;

    for (const [key, val] of Object.entries(budget)) {

    if (y > 270) {
        doc.addPage();
        y = 20;
    }

    doc.text(`${key.toUpperCase()} : Rs ${val}`, 10, y);
    y += 7;

    }

    doc.text("Tourist Spots:", 10, y);
    y += 7;

    spots.forEach(s => {

    let cleanSpot = s;

   
    cleanSpot = cleanSpot.replace(/[^\w\s.,-]/g, "");

    
    cleanSpot = cleanSpot.replace(/\b(\w)\s+(?=\w\b)/g, "$1");

    
    cleanSpot = cleanSpot.replace(/\s+/g, " ").trim();

    const lines = doc.splitTextToSize("- " + cleanSpot, 180);

    if (y > 270) {
    doc.addPage();
    y = 20;
}

doc.text(lines, 10, y);
y += lines.length * 6;

});

    doc.text("Emergency Services:", 10, y);
    y += 7;

    for (const [key, arr] of Object.entries(emergencies)) {
        const text = `${key.toUpperCase()} : ${arr.join(", ")}`;

const lines = doc.splitTextToSize(text, 180);

if (y > 270) {
    doc.addPage();
    y = 20;
}

doc.text(lines, 10, y);
y += lines.length * 6;
    }

    doc.text("Generated by FestJourney Smart Planner", 10, y + 10);

   
    doc.save(`TripPlan_${destination}.pdf`);

    alert("📄 PDF downloaded successfully.");
}

function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== "") {
        const cookies = document.cookie.split(";");
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + "=")) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}