

const Guardian = {
    stress: 0,
    state: "CALM",
    lastSpeak: 0,

    analyze(emotion) {
        if (emotion === "stressed") this.stress += 2;
        else if (emotion === "tired") this.stress += 1;
        else this.stress = Math.max(0, this.stress - 1);

        if (this.stress >= 6) this.state = "OVERSTRESSED";
        else if (this.stress >= 3) this.state = "TIRED";
        else if (emotion === "happy") this.state = "HAPPY";
        else this.state = "CALM";

        return this.state;
    },

    canSpeak() {
        const now = Date.now();
        if (now - this.lastSpeak > 30000) {
            this.lastSpeak = now;
            return true;
        }
        return false;
    }
};

function getContext() {
    const path = window.location.pathname;
    if (path.includes("explorer")) return "EXPLORING";
    if (path.includes("budget")) return "PLANNING";
    if (path.includes("location")) return "NAVIGATION";
    if (path.includes("health_emotion")) return "HEALTH";
    return "GENERAL";
}

function guardianSpeak(text, state) {
    if (!window.speechSynthesis) return;

    const msg = new SpeechSynthesisUtterance(text);
    msg.lang = "mr-IN";

    if (state === "OVERSTRESSED") msg.rate = 0.75;
    else if (state === "HAPPY") msg.rate = 1.05;
    else msg.rate = 0.9;

    speechSynthesis.cancel();
    speechSynthesis.speak(msg);
}

function showGuardianBox(message) {
    let box = document.getElementById("guardian-box");
    if (!box) {
        box = document.createElement("div");
        box.id = "guardian-box";
        document.body.appendChild(box);
    }
    box.innerText = message;
}

let emotions = ["happy", "neutral", "tired", "stressed"];
let index = 0;

setInterval(() => {

    if (localStorage.getItem("guardian_active") !== "true") return;

    const emotion = emotions[index % emotions.length];
    index++;

    const state = Guardian.analyze(emotion);
    if (!Guardian.canSpeak()) return;

    const context = getContext();

    fetch(`/api/health-emotion/?state=${state}&context=${context}`)
        .then(res => res.json())
        .then(data => {
            showGuardianBox(data.mr);
            guardianSpeak(data.mr, state);
        });

}, 12000);
