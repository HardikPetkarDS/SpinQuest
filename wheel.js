// ================================
// VAYORA Spin Wheel - Fixed & Rewritten
// ================================
//
// Requires elsewhere in your app:
//   const prizes = [
//     { name: "Prize 1", color: "#...", image: "url1.png" },
//     { name: "Prize 2", color: "#...", image: "url2.png" },
//     ...
//   ];
//
// Requires in HTML:
//   <canvas id="wheelCanvas" width="700" height="700"></canvas>
//   <button id="spinBtn">Spin</button>
//   <div id="popup" class="hidden">
//     <span id="winnerText"></span>
//     <img id="winnerImage" />
//     <button id="closePopup">Close</button>
//   </div>
//
// The pointer is assumed to be fixed at the TOP of the wheel.

const canvas = document.getElementById("wheelCanvas");
const ctx = canvas.getContext("2d");

const spinBtn = document.getElementById("spinBtn");
const popup = document.getElementById("popup");
const winnerText = document.getElementById("winnerText");
const winnerImage = document.getElementById("winnerImage");
const closePopup = document.getElementById("closePopup");

const cx = canvas.width / 2;
const cy = canvas.height / 2;
const radius = Math.min(cx, cy) - 10; // stay inside canvas bounds

const slice = (Math.PI * 2) / prizes.length;

// Pointer is fixed at the top of the wheel (canvas "up" = -90deg / -PI/2)
const POINTER_ANGLE = -Math.PI / 2;

let rotation = 0;          // current visual rotation, used by drawWheel()
let currentRotation = 0;   // accumulated rotation across all spins
let spinning = false;
let loadedImages = 0;
let imagesFailed = 0;

let winnerIndex = 0;
let spinStartTime = null;
let spinStartRotation = 0;
let spinTargetRotation = 0;
const SPIN_DURATION_MS = 6000;
const EXTRA_FULL_SPINS = 6;

const prizeImages = [];

// ================================
// Setup / preload
// ================================

function preloadImages() {
    const total = prizes.length;

    if (total === 0) {
        drawWheel();
        return;
    }

    prizes.forEach((prize, index) => {
        const img = new Image();
        img.src = prize.image;

        const onDone = () => {
            loadedImages++;
            if (loadedImages + imagesFailed === total) {
                drawWheel();
            }
        };

        img.onload = onDone;
        img.onerror = () => {
            imagesFailed++;
            onDone();
        };

        prizeImages[index] = img;
    });
}

// ================================
// Drawing
// ================================

function drawWheel() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    for (let i = 0; i < prizes.length; i++) {
        const start = i * slice;
        const end = start + slice;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius, start, end);
        ctx.closePath();

        ctx.fillStyle = prizes[i].color;
        ctx.fill();
        ctx.shadowColor="rgba(0,0,0,.15)";
        ctx.shadowBlur=8;
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#D4AF37";
        ctx.stroke();

        drawText(start, prizes[i].name);
        drawImage(start, prizeImages[i]);
    }

    ctx.restore();

     // optional: draws a small marker at the pointer position for debugging/visual confirmation
}

function drawText(startAngle, text) {

    const angle = startAngle + slice / 2;

    ctx.save();

    ctx.rotate(angle);

    ctx.translate(radius * 0.72, 0);

    ctx.rotate(Math.PI / 2);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#09153F";
    ctx.font = "bold 18px Poppins";

    ctx.fillText(text, 0, 0);

    ctx.restore();

}

function drawImage(startAngle, img) {
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const angle = startAngle + slice / 2;
    const imgRadius = radius * 0.6;
    const size = 95;

    const x = Math.cos(angle) * imgRadius;
    const y = Math.sin(angle) * imgRadius;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);

    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.clip();

    ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.beginPath();
    ctx.arc(0,0,36,0,Math.PI*2);
    ctx.lineWidth=3;
    ctx.strokeStyle="#D4AF37";
    ctx.stroke();
    ctx.restore();
}


// ================================
// Spin logic
// ================================

function normalizeAngle(a) {
    const twoPi = Math.PI * 2;
    return ((a % twoPi) + twoPi) % twoPi;
}

function spinWheel() {
    if (spinning) return;
    if (!prizes.length) return;

    spinning = true;
    spinBtn.disabled = true;

    winnerIndex = Math.floor(Math.random() * prizes.length);

    // Angle (at rotation = 0) of the middle of the winning slice
    const sliceCenter = winnerIndex * slice + slice / 2;

    // We need: sliceCenter + finalRotation ≡ POINTER_ANGLE (mod 2π)
    const requiredOffset = normalizeAngle(POINTER_ANGLE - sliceCenter);

    // How much further we must rotate from the current position
    // to land exactly on requiredOffset (mod 2π), then add full spins.
    let deltaToOffset = normalizeAngle(requiredOffset - normalizeAngle(currentRotation));
    if (deltaToOffset === 0) deltaToOffset = Math.PI * 2; // avoid a "zero spin" edge case

    const totalDelta = EXTRA_FULL_SPINS * Math.PI * 2 + deltaToOffset;

    spinStartRotation = currentRotation;
    spinTargetRotation = currentRotation + totalDelta;
    spinStartTime = null;

    requestAnimationFrame(animateSpin);
}

function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}

function animateSpin(timestamp) {
    if (spinStartTime === null) spinStartTime = timestamp;

    const elapsed = timestamp - spinStartTime;
    const t = Math.min(elapsed / SPIN_DURATION_MS, 1);
    const eased = easeOutCubic(t);

    currentRotation = spinStartRotation + (spinTargetRotation - spinStartRotation) * eased;
    rotation = currentRotation;

    drawWheel();

    if (t < 1) {
        requestAnimationFrame(animateSpin);
    } else {
        spinning = false;
        spinBtn.disabled = false;
        showWinner();
    }
}

// ================================
// Winner popup
// ================================

function showWinner() {
    const prize = prizes[winnerIndex];
    winnerText.textContent = prize.name;
    winnerImage.src = prize.image;
    popup.classList.remove("hidden");
}

closePopup.addEventListener("click", () => {
    popup.classList.add("hidden");
});

spinBtn.addEventListener("click", () => {
    spinWheel();
});

window.addEventListener("resize", () => {
    // cx/cy/radius are derived from the canvas element's own width/height.
    // If you want the canvas to actually resize with the viewport, set
    // canvas.width/canvas.height via CSS breakpoints or a ResizeObserver
    // BEFORE calling drawWheel(), otherwise this is just a safe re-render.
    drawWheel();
});

preloadImages();
drawWheel();