// Match state variables
let playerName = "";
let teamName = "";
let difficulty = "";

let totalKicks = 5;
let currentKick = 1;
let playerGoals = 0;
let cpuGoals = 0;

let selectedDir = "";
let matchRunning = false;
let isShooting = false;

let powerPos = 5;
let powerDir = 1;
let powerInterval = null;
let nextKickTimeout = null;

// Setup form validation
document.getElementById("setupForm").addEventListener("submit", function (e) {
    e.preventDefault();

    let pName = document.getElementById("playerName").value.trim();
    let tName = document.getElementById("teamName").value.trim();
    let diff = document.getElementById("difficulty").value;

    let pErr = document.getElementById("playerError");
    let tErr = document.getElementById("teamError");
    let dErr = document.getElementById("diffError");

    pErr.textContent = "";
    tErr.textContent = "";
    dErr.textContent = "";
    let valid = true;

    if (pName === "") {
        pErr.textContent = "Please enter your name.";
        valid = false;
    } else if (pName.length < 2 || pName.length > 18) {
        pErr.textContent = "Name must be between 2 and 18 characters.";
        valid = false;
    } else if (!/^[A-Za-z ]+$/.test(pName)) {
        pErr.textContent = "Player name should contain only letters and spaces.";
        valid = false;
    }

    if (tName === "") {
        tErr.textContent = "Please enter a team name.";
        valid = false;
    } else if (tName.length < 2 || tName.length > 16) {
        tErr.textContent = "Team name must be between 2 and 16 characters.";
        valid = false;
    } else if (!/^[A-Za-z0-9 ]+$/.test(tName)) {
        tErr.textContent = "Use only letters, numbers, and spaces for team name.";
        valid = false;
    }

    if (diff === "") {
        dErr.textContent = "Please select a difficulty level.";
        valid = false;
    }

    if (valid) {
        playerName = pName;
        teamName = tName;
        difficulty = diff;
        startMatch();
    }
});

// Start or restart match
function startMatch() {
    clearInterval(powerInterval);
    clearTimeout(nextKickTimeout);

    currentKick = 1;
    playerGoals = 0;
    cpuGoals = 0;
    selectedDir = "";
    matchRunning = true;
    isShooting = false;
    powerPos = 5;
    powerDir = 1;

    document.getElementById("displayTeam").textContent = teamName.toUpperCase();
    document.getElementById("displayPlayer").textContent = playerName;
    document.getElementById("playerScore").textContent = "0";
    document.getElementById("cpuScore").textContent = "0";
    document.getElementById("kickCounter").textContent = "1 / " + totalKicks;
    document.getElementById("commentaryLog").innerHTML = "";
    document.getElementById("shotError").textContent = "";

    // Reset 5 kick dots
    for (let i = 1; i <= totalKicks; i++) {
        let dot = document.getElementById("dot" + i);
        dot.className = "kick-dot";
    }

    resetPitchForKick();

    document.getElementById("setupScreen").classList.add("hidden");
    document.getElementById("resultScreen").classList.add("hidden");
    document.getElementById("gameScreen").classList.remove("hidden");

    addCommentary("Match started: " + teamName + " vs CPU United (" + difficulty.toUpperCase() + ").");

    // Set power bar speed by difficulty
    let speedDelay = 20;
    if (difficulty === "easy") {
        speedDelay = 28;
    } else if (difficulty === "medium") {
        speedDelay = 19;
    } else {
        speedDelay = 12;
    }

    powerInterval = setInterval(movePowerBar, speedDelay);
}

// Move the oscillating power marker
function movePowerBar() {
    if (!matchRunning || isShooting) return;

    powerPos += powerDir * 2;
    if (powerPos >= 96) {
        powerPos = 96;
        powerDir = -1;
    } else if (powerPos <= 0) {
        powerPos = 0;
        powerDir = 1;
    }

    document.getElementById("powerMarker").style.left = powerPos + "%";
}

// Select goal target direction
function selectDirection(dir) {
    if (!matchRunning || isShooting) return;

    selectedDir = dir;
    document.getElementById("shotError").textContent = "";
    document.getElementById("selectedDirText").textContent = "Target: " + dir.toUpperCase();

    let dirs = ["left", "center", "right"];
    for (let i = 0; i < dirs.length; i++) {
        let btn = document.getElementById("zone-" + dirs[i]);
        if (dirs[i] === dir) {
            btn.classList.add("selected");
        } else {
            btn.classList.remove("selected");
        }
    }

    let msg = document.getElementById("shotMessage");
    msg.className = "shot-msg";
    msg.textContent = "Target locked (" + dir.toUpperCase() + "). Press Shoot Ball or Spacebar!";
}

// Take the penalty kick
function shootBall() {
    if (!matchRunning || isShooting) return;

    let shotErr = document.getElementById("shotError");
    shotErr.textContent = "";

    // In-game input validation: require target selection first
    if (selectedDir === "") {
        shotErr.textContent = "Please select a target direction (LEFT, CENTER, or RIGHT) first.";
        return;
    }

    isShooting = true;
    document.getElementById("shootBtn").disabled = true;

    let dirs = ["left", "center", "right"];
    let keeperDir = dirs[Math.floor(Math.random() * 3)];

    let ball = document.getElementById("ball");
    let keeper = document.getElementById("keeper");
    let msg = document.getElementById("shotMessage");
    let dot = document.getElementById("dot" + currentKick);

    let scored = false;
    let outcomeText = "";

    // Check power zone
    if (powerPos < 15 || powerPos > 85) {
        // Red zone: missed wide or over the crossbar
        ball.className = "ball shoot-over";
        keeper.className = "keeper pos-" + keeperDir;
        scored = false;
        outcomeText = "MISSED! Poor shot power sent the ball over the crossbar.";
    } else {
        // Yellow zone gives goalkeeper a better chance to read your shot
        if (powerPos < 35 || powerPos > 65) {
            if (Math.random() < 0.45) {
                keeperDir = selectedDir;
            }
        }

        ball.className = "ball shoot-" + selectedDir;
        keeper.className = "keeper pos-" + keeperDir;

        if (keeperDir === selectedDir) {
            scored = false;
            outcomeText = "SAVED! Goalkeeper dived " + keeperDir.toUpperCase() + " and stopped the kick.";
        } else {
            scored = true;
            playerGoals++;
            outcomeText = "GOAL! Great strike to the " + selectedDir.toUpperCase() + " corner.";
        }
    }

    if (scored) {
        dot.classList.add("goal");
        msg.className = "shot-msg goal-text";
    } else {
        dot.classList.add("miss");
        msg.className = "shot-msg miss-text";
    }

    // Simulate CPU kick for the same round
    let cpuChance = 0.6;
    if (difficulty === "easy") cpuChance = 0.5;
    if (difficulty === "hard") cpuChance = 0.72;

    let cpuScored = Math.random() < cpuChance;
    let cpuNote = "";
    if (cpuScored) {
        cpuGoals++;
        cpuNote = "CPU United scored their kick.";
    } else {
        cpuNote = "CPU United missed their kick.";
    }

    document.getElementById("playerScore").textContent = playerGoals;
    document.getElementById("cpuScore").textContent = cpuGoals;
    msg.textContent = outcomeText;

    addCommentary("Kick " + currentKick + ": " + outcomeText + " | " + cpuNote);

    // Move to next kick or finish match
    nextKickTimeout = setTimeout(function () {
        if (currentKick >= totalKicks) {
            endMatch();
        } else {
            currentKick++;
            document.getElementById("kickCounter").textContent = currentKick + " / " + totalKicks;
            resetPitchForKick();
        }
    }, 1400);
}

// Reset ball, keeper, and controls for next kick
function resetPitchForKick() {
    isShooting = false;
    selectedDir = "";

    document.getElementById("ball").className = "ball";
    document.getElementById("keeper").className = "keeper pos-center";
    document.getElementById("shootBtn").disabled = false;
    document.getElementById("selectedDirText").textContent = "Target: None";

    let dirs = ["left", "center", "right"];
    for (let i = 0; i < dirs.length; i++) {
        document.getElementById("zone-" + dirs[i]).classList.remove("selected");
    }

    let msg = document.getElementById("shotMessage");
    msg.className = "shot-msg";
    msg.textContent = "Step 1: Click LEFT, CENTER, or RIGHT inside the goal.";
}

function addCommentary(text) {
    let log = document.getElementById("commentaryLog");
    let li = document.createElement("li");
    li.textContent = text;
    log.prepend(li);
}

// Spacebar shortcut to shoot
document.addEventListener("keydown", function (e) {
    if (e.code === "Space" && matchRunning && !isShooting) {
        if (document.activeElement.tagName !== "INPUT") {
            e.preventDefault();
            shootBall();
        }
    }
});

// End match and display results
function endMatch() {
    matchRunning = false;
    clearInterval(powerInterval);
    clearTimeout(nextKickTimeout);

    let title = document.getElementById("resultTitle");
    let summary = document.getElementById("resultSummary");
    title.className = "";

    if (playerGoals > cpuGoals) {
        title.textContent = "VICTORY!";
        title.classList.add("win-heading");
        summary.textContent = teamName + " won the penalty shootout against CPU United.";
    } else if (playerGoals < cpuGoals) {
        title.textContent = "DEFEAT";
        title.classList.add("lose-heading");
        summary.textContent = "CPU United edged out " + teamName + " in the shootout.";
    } else {
        title.textContent = "MATCH DRAWN";
        title.classList.add("draw-heading");
        summary.textContent = "Both teams finished level after 5 penalty kicks.";
    }

    let accuracy = Math.round((playerGoals / totalKicks) * 100);
    document.getElementById("resPlayer").textContent = playerName;
    document.getElementById("resTeam").textContent = teamName;
    document.getElementById("resScore").textContent = teamName + " " + playerGoals + " - " + cpuGoals + " CPU United";
    document.getElementById("resAccuracy").textContent = playerGoals + " / " + totalKicks + " (" + accuracy + "%)";
    document.getElementById("resDiff").textContent = difficulty.toUpperCase();

    document.getElementById("gameScreen").classList.add("hidden");
    document.getElementById("resultScreen").classList.remove("hidden");
}

function goToSetup() {
    matchRunning = false;
    clearInterval(powerInterval);
    clearTimeout(nextKickTimeout);

    document.getElementById("resultScreen").classList.add("hidden");
    document.getElementById("gameScreen").classList.add("hidden");
    document.getElementById("setupScreen").classList.remove("hidden");
}
