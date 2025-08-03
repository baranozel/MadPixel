const express = require("express");
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http);

const PORT = 3000;

let userCount = 0;
const GRID_SIZE = 50;
let pixels = {}; // { "x_y": {color, user} }

// Public klasörünü statik yap
app.use(express.static("public"));

// Socket.io bağlantısı
io.on("connection", (socket) => {
  userCount++;
  console.log(`Yeni kullanıcı bağlandı: ${socket.id}, aktif kullanıcı: ${userCount}`);

  // Kullanıcılara şu anki piksel verisini gönder
  socket.emit("initPixels", { pixels, gridSize: GRID_SIZE });

  io.emit("userCount", userCount);

  socket.on("paintPixel", (data) => {
    const { x, y, color, user } = data;
    const key = `${x}_${y}`;
    pixels[key] = { color, user };

    // Yeni piksel bilgisini tüm kullanıcılara gönder
    io.emit("updatePixel", data);
  });

  socket.on("disconnect", () => {
    userCount--;
    console.log(`Kullanıcı ayrıldı: ${socket.id}, aktif kullanıcı: ${userCount}`);
    io.emit("userCount", userCount);
  });
});

// Sunucu başlat
http.listen(PORT, () => {
  console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
});
