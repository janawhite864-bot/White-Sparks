const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreLeftEl = document.getElementById("scoreLeft");
const scoreRightEl = document.getElementById("scoreRight");
const overlayEl = document.getElementById("overlay");
const paywallOverlayEl = document.getElementById("paywall-overlay");
const gameContainerEl = document.getElementById("game-container");
const unlockBtn = document.getElementById("unlock-btn");
const aiModeBtn = document.getElementById("aiMode");
const twoPlayerModeBtn = document.getElementById("twoPlayerMode");
const restartBtn = document.getElementById("restartBtn");

const gameWidth = canvas.width;
const gameHeight = canvas.height;
const paddleWidth = 14;
const paddleHeight = 88;
const ballSize = 10;
const paddleSpeed = 480;
const maxBallSpeed = 640;

let playerMode = "ai";
let leftScore = 0;
let rightScore = 0;
let leftY = gameHeight / 2 - paddleHeight / 2;
let rightY = gameHeight / 2 - paddleHeight / 2;
let ballX = gameWidth / 2;
let ballY = gameHeight / 2;
let ballVX = 0;
let ballVY = 0;
let animationFrameId = null;
let lastTime = 0;
let gameRunning = false;
let keys = {};
let roundResetTimer = 0;

function resetBall(direction = 1) {
  ballX = gameWidth / 2;
  ballY = gameHeight / 2;
  const speed = 320 + Math.random() * 60;
  const vertical = (Math.random() * 180 + 80) * (Math.random() > 0.5 ? 1 : -1);
  ballVX = speed * direction;
  ballVY = vertical;
}

function resetRound() {
  leftY = gameHeight / 2 - paddleHeight / 2;
  rightY = gameHeight / 2 - paddleHeight / 2;
  resetBall(Math.random() > 0.5 ? 1 : -1);
  roundResetTimer = 0;
}

function startGame(mode) {
  playerMode = mode;
  leftScore = 0;
  rightScore = 0;
  scoreLeftEl.textContent = leftScore;
  scoreRightEl.textContent = rightScore;
  overlayEl.classList.add("hidden");
  gameRunning = true;
  resetRound();
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
  }
  lastTime = 0;
  animationFrameId = requestAnimationFrame(loop);
}

function stopGame() {
  gameRunning = false;
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}

function unlockGame() {
  paywallOverlayEl.classList.add("hidden");
  gameContainerEl.classList.remove("hidden");
}

function updatePaddles(deltaTime) {
  const move = (keys["w"] ? -1 : 0) + (keys["s"] ? 1 : 0);
  if (move !== 0) {
    leftY = Math.max(0, Math.min(gameHeight - paddleHeight, leftY + move * paddleSpeed * deltaTime));
  }

  if (playerMode === "2p") {
    const rightMove = (keys["ArrowUp"] ? -1 : 0) + (keys["ArrowDown"] ? 1 : 0);
    if (rightMove !== 0) {
      rightY = Math.max(0, Math.min(gameHeight - paddleHeight, rightY + rightMove * paddleSpeed * deltaTime));
    }
  } else {
    const target = ballY - rightY - paddleHeight / 2;
    const aiStep = Math.sign(target) * Math.min(Math.abs(target), paddleSpeed * deltaTime * 0.9);
    rightY = Math.max(0, Math.min(gameHeight - paddleHeight, rightY + aiStep));
  }
}

function checkBallCollisions(deltaTime) {
  const prevBallX = ballX;
  const prevBallY = ballY;
  const nextBallX = ballX + ballVX * deltaTime;
  const nextBallY = ballY + ballVY * deltaTime;

  if (nextBallY <= 0 || nextBallY >= gameHeight) {
    ballVY *= -1;
    ballY = Math.max(0, Math.min(gameHeight, nextBallY));
  } else {
    ballY = nextBallY;
  }

  const leftPaddleRightEdge = 20 + paddleWidth;
  const rightPaddleLeftEdge = gameWidth - 20 - paddleWidth;

  if (
    prevBallX - ballSize <= leftPaddleRightEdge &&
    nextBallX + ballSize >= leftPaddleRightEdge &&
    ballY + ballSize >= leftY &&
    ballY - ballSize <= leftY + paddleHeight
  ) {
    ballX = leftPaddleRightEdge + ballSize + 1;
    ballVX = Math.abs(ballVX) + 30;
    const impact = ((ballY - (leftY + paddleHeight / 2)) / (paddleHeight / 2)) * 0.8;
    ballVY += impact * 220;
    const maxVY = 320;
    ballVY = Math.max(-maxVY, Math.min(maxVY, ballVY));
  } else if (
    prevBallX + ballSize >= rightPaddleLeftEdge &&
    nextBallX - ballSize <= rightPaddleLeftEdge &&
    ballY + ballSize >= rightY &&
    ballY - ballSize <= rightY + paddleHeight
  ) {
    ballX = rightPaddleLeftEdge - ballSize - 1;
    ballVX = -Math.abs(ballVX) - 30;
    const impact = ((ballY - (rightY + paddleHeight / 2)) / (paddleHeight / 2)) * 0.8;
    ballVY += impact * 220;
    const maxVY = 320;
    ballVY = Math.max(-maxVY, Math.min(maxVY, ballVY));
  } else {
    ballX = nextBallX;
  }

  if (ballX < 0) {
    rightScore += 1;
    scoreRightEl.textContent = rightScore;
    resetBall(1);
  } else if (ballX > gameWidth) {
    leftScore += 1;
    scoreLeftEl.textContent = leftScore;
    resetBall(-1);
  }
}

function draw() {
  ctx.clearRect(0, 0, gameWidth, gameHeight);
  ctx.fillStyle = "#071120";
  ctx.fillRect(0, 0, gameWidth, gameHeight);

  ctx.strokeStyle = "rgba(248, 250, 252, 0.35)";
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(gameWidth / 2, 0);
  ctx.lineTo(gameWidth / 2, gameHeight);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(20, leftY, paddleWidth, paddleHeight);
  ctx.fillRect(gameWidth - 20 - paddleWidth, rightY, paddleWidth, paddleHeight);

  ctx.beginPath();
  ctx.arc(ballX, ballY, ballSize, 0, Math.PI * 2);
  ctx.fillStyle = "#fbbf24";
  ctx.fill();

  ctx.fillStyle = "rgba(191, 219, 254, 0.15)";
  ctx.font = "bold 24px Segoe UI";
  ctx.fillText("Only $1 to play", 20, 36);
}

function loop(timestamp) {
  if (!lastTime) {
    lastTime = timestamp;
  }
  const deltaTime = Math.min((timestamp - lastTime) / 1000, 0.025);
  lastTime = timestamp;

  if (gameRunning) {
    updatePaddles(deltaTime);
    checkBallCollisions(deltaTime);
    draw();
  }

  animationFrameId = requestAnimationFrame(loop);
}

function handleKeyDown(event) {
  keys[event.key] = true;
  if (event.key === "Enter" && !gameRunning) {
    startGame(playerMode || "ai");
  }
}

function handleKeyUp(event) {
  keys[event.key] = false;
}

window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);
unlockBtn.addEventListener("click", unlockGame);
aiModeBtn.addEventListener("click", () => startGame("ai"));
twoPlayerModeBtn.addEventListener("click", () => startGame("2p"));
restartBtn.addEventListener("click", () => startGame(playerMode || "ai"));

resetRound();
draw();
