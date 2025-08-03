const socket = io();

const GRID_SIZE = 50;
const COOLDOWN_SECONDS = 5;

let selectedColor;
let cooldownActive = false;
let pixels = {};
let username = null;

// Renk paleti
const colors = [
  "#fa5151ff",
  "#FFD93D",
  "#6A0572",
  "#1B9CFC",
  "#F72585",
  "#1f62ccff",
  "#ff790bff",
  "#000000"
];

const palette = document.getElementById("palette");
const grid = document.getElementById("grid");
const tooltip = document.getElementById("tooltip");
const cooldownDisplay = document.getElementById("cooldown");
const userCountDisplay = document.getElementById("userCountDisplay");

const usernameModal = document.getElementById("usernameModal");
const usernameInput = document.getElementById("usernameInput");
const startButton = document.getElementById("startButton");
const usernameDisplay = document.getElementById("usernameDisplay");
const currentUsernameSpan = document.getElementById("currentUsername");
const changeUsernameBtn = document.getElementById("changeUsernameBtn");

// Renk seçimi fonksiyonları
function updateSelectedColor(newColor) {
  selectedColor = newColor;
  document.querySelectorAll(".color-swatch").forEach(div => {
    div.classList.toggle("selected", div.style.backgroundColor === newColor);
  });
}

function createPalette() {
  palette.innerHTML = "";
  colors.forEach(color => {
    const colorDiv = document.createElement("div");
    colorDiv.style.backgroundColor = color;
    colorDiv.classList.add("color-swatch");
    palette.appendChild(colorDiv);

    colorDiv.addEventListener("click", () => {
      updateSelectedColor(color);
    });
  });
  updateSelectedColor(colors[0]);
}

// Grid oluşturma
function createGrid() {
  grid.style.gridTemplateColumns = `repeat(${GRID_SIZE}, 12px)`;
  grid.style.gridTemplateRows = `repeat(${GRID_SIZE}, 12px)`;
  grid.innerHTML = "";
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const pixel = document.createElement("div");
      pixel.classList.add("pixel");
      pixel.dataset.x = x;
      pixel.dataset.y = y;
      grid.appendChild(pixel);

      pixel.addEventListener("mouseenter", () => {
        const key = `${x}_${y}`;
        if (pixels[key]) {
          tooltip.style.display = "block";
          tooltip.textContent = pixels[key].user;
        }
      });
      pixel.addEventListener("mousemove", (e) => {
        tooltip.style.left = e.pageX + 10 + "px";
        tooltip.style.top = e.pageY + 10 + "px";
      });
      pixel.addEventListener("mouseleave", () => {
        tooltip.style.display = "none";
      });

      pixel.addEventListener("click", () => {
        if (!username) {
          alert("Önce kullanıcı adınızı girin.");
          return;
        }
        if (cooldownActive) {
          alert("Lütfen biraz bekleyin.");
          return;
        }
        paintPixel(x, y, selectedColor, username);
      });
    }
  }
}

// Piksel boyama işlemi
function paintPixel(x, y, color, user) {
  const key = `${x}_${y}`;
  pixels[key] = { color, user };
  socket.emit("paintPixel", { x, y, color, user });
  updatePixelOnGrid(x, y, color);
  startCooldown();
}

// Gridde piksel rengini güncelleme
function updatePixelOnGrid(x, y, color) {
  const pixel = grid.querySelector(`.pixel[data-x='${x}'][data-y='${y}']`);
  if (pixel) {
    pixel.style.backgroundColor = color;
  }
}

// Cooldown başlatma
function startCooldown() {
  cooldownActive = true;
  let timeLeft = COOLDOWN_SECONDS;
  cooldownDisplay.textContent = `Yeni piksel için bekleyin: ${timeLeft}s`;
  const interval = setInterval(() => {
    timeLeft--;
    if (timeLeft <= 0) {
      clearInterval(interval);
      cooldownActive = false;
      cooldownDisplay.textContent = "";
    } else {
      cooldownDisplay.textContent = `Yeni piksel için bekleyin: ${timeLeft}s`;
    }
  }, 1000);
}

// Kullanıcı adı ayarlama
function startApp() {
  username = usernameInput.value.trim() || "anonim";
  localStorage.setItem("username", username);
  currentUsernameSpan.textContent = username;
  usernameModal.style.display = "none";
  usernameDisplay.style.display = "block";
}

// Kullanıcı adı değiştirme
changeUsernameBtn.addEventListener("click", () => {
  usernameModal.style.display = "block";
  usernameDisplay.style.display = "none";
  usernameInput.value = username;
});

// Başla butonu
startButton.addEventListener("click", () => {
  startApp();
});

// Socket.io eventleri
socket.on("connect", () => {
  console.log("Socket bağlantısı kuruldu, id:", socket.id);
});

socket.on("initPixels", (data) => {
  pixels = data.pixels || {};
  createGrid();
  // Griddeki pikselleri renklendir
  for (const key in pixels) {
    const [x, y] = key.split("_").map(Number);
    updatePixelOnGrid(x, y, pixels[key].color);
  }
});

socket.on("updatePixel", (data) => {
  pixels[`${data.x}_${data.y}`] = { color: data.color, user: data.user };
  updatePixelOnGrid(data.x, data.y, data.color);
});

socket.on("userCount", (count) => {
  userCountDisplay.textContent = `Aktif kullanıcı: ${count}`;
});

// Sayfa yüklendiğinde
document.addEventListener("DOMContentLoaded", () => {
  createPalette();

  // LocalStorage'dan kullanıcı adı varsa göster
  const savedUsername = localStorage.getItem("username");
  if (savedUsername) {
    usernameInput.value = savedUsername;
    startApp();
  }
});
