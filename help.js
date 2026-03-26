let userLat, userLng;

navigator.geolocation.getCurrentPosition(pos => {
    userLat = pos.coords.latitude;
    userLng = pos.coords.longitude;
});

async function findHelp(type) {

    let helpline = {
        police: "100",
        hospital: "108",
        fuel: "1033"
    };

    document.getElementById("callBtn").onclick = () => {
        window.location.href = `tel:${helpline[type]}`
    };

    showAITips(type);

    let url = `https://overpass-api.de/api/interpreter?data=
    [out:json];
    node
    [amenity=${type}]
    (around:30000,${userLat},${userLng});
    out;`;

    let res = await fetch(url);
    let data = await res.json();

    let places = data.elements.slice(0,3);

    let html = "";

    places.forEach(place => {

        let dist = calcDistance(userLat,userLng,place.lat,place.lon);
        let time = (dist/40*60).toFixed(0);

        html += `
        <div class="result-card">
            <h4>${place.tags.name || "Nearby Help"}</h4>
            <p>Distance: ${dist.toFixed(1)} km</p>
            <p>Time: ${time} min</p>
            <button onclick="navigate(${place.lat},${place.lon})">
            🧭 Get Direction
            </button>
        </div>
        `;
    });

    document.getElementById("results").innerHTML = html;
}

function navigate(lat, lon){
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`)
}

function calcDistance(lat1, lon1, lat2, lon2){
    let R = 6371;
    let dLat = (lat2-lat1)*Math.PI/180;
    let dLon = (lon2-lon1)*Math.PI/180;
    let a = Math.sin(dLat/2)**2 +
            Math.cos(lat1*Math.PI/180) *
            Math.cos(lat2*Math.PI/180) *
            Math.sin(dLon/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}

function showAITips(type){

    let tips = {
        police: "Stay calm. Avoid isolated areas. Share your live location.",
        hospital: "Provide first aid if safe. Stay hydrated.",
        fuel: "Switch off engine. Avoid sparks."
    };

    document.getElementById("aiBox").innerText = tips[type];
}
