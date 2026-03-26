let map;

navigator.geolocation.getCurrentPosition(
    loadMap,
    locationError,
    {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
    }
);

function locationError(error) {
    alert("Please allow location access to use FestJourney Explorer");
}

function loadMap(position) {

    const userLat = position.coords.latitude;
    const userLon = position.coords.longitude;

    map = L.map("map").setView([userLat, userLon], 13);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors"
    }).addTo(map);

    
    const userMarker = L.marker([userLat, userLon])
        .addTo(map)
        .bindPopup("📍 You are here")
        .openPopup();

    const radius = 50000;

    const query = `
    [out:json];
    (
      node["tourism"="attraction"](around:${radius},${userLat},${userLon});
      node["historic"](around:${radius},${userLat},${userLon});
      node["amenity"="restaurant"](around:${radius},${userLat},${userLon});
      node["tourism"="hotel"](around:${radius},${userLat},${userLon});
      node["leisure"](around:${radius},${userLat},${userLon});
    );
    out;
    `;

    fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        body: query
    })
    .then(res => res.json())
    .then(data => {
        showPlaces(data.elements, userLat, userLon);
    });
}

function showPlaces(places, userLat, userLon) {

    const list = document.getElementById("placesList");
    list.innerHTML = "";

    places.forEach(place => {

        if (!place.lat || !place.lon) return;

        let category = "Other";
        let color = "#777";

        if (place.tags.historic) {
            category = "Historical";
            color = "#f4b400";
        }
        else if (place.tags.tourism === "attraction" || place.tags.leisure) {
            category = "Adventure";
            color = "#0f9d58";
        }
        else if (place.tags.amenity === "restaurant" || place.tags.tourism === "hotel") {
            category = "Restaurant / Lodge";
            color = "#db4437";
        }

        const distance = calculateDistance(
            userLat, userLon,
            place.lat, place.lon
        ).toFixed(2);

        const marker = L.circleMarker([place.lat, place.lon], {
            radius: 7,
            color: color,
            fillOpacity: 0.9
        })
        .addTo(map)
        .bindPopup(`
            <b>${place.tags.name || "Tourist Place"}</b><br>
            ${category}<br>
            📏 ${distance} km away<br><br>
            <button onclick="getDirections(${userLat},${userLon},${place.lat},${place.lon})">
                Get Directions
            </button>
        `);

        
        const card = document.createElement("div");
        card.className = "place-card";
        card.innerHTML = `
            <h4>${place.tags.name || "Unnamed Place"}</h4>
            <p>${category}</p>
            <p>📏 ${distance} km away</p>
            <button>View on Map</button>
        `;

        card.onclick = () => {
            map.setView([place.lat, place.lon], 15);
            marker.openPopup();
        };

        list.appendChild(card);
    });
}


function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function getDirections(lat1, lon1, lat2, lon2) {
    window.open(
        `https://www.google.com/maps/dir/${lat1},${lon1}/${lat2},${lon2}`,
        "_blank"
    );
}
