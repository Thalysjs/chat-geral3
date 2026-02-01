const app = express();

app.use(express.static("public"));

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");
  
});

const socket = io();
const name = localStorage.getItem("chatName");

if (!name) window.location = "/";

const form = document.getElementById("form");
const input = document.getElementById("input");
const messages = document.getElementById("messages");
const fileInput = document.getElementById("file");

function addMessage(msg) {
  const li = document.createElement("li");

  const isMe = msg.name === name;
  li.className = isMe ? "me" : "other";

  let content = "";

  if (msg.type === "file") {
  const link = document.createElement("a");
  link.href = msg.filePath;
  link.target = "_blank";
  link.textContent = "📎 " + msg.fileName;

  // preview pdf / imagem
  if (msg.fileName.endsWith(".pdf")) {
    const iframe = document.createElement("iframe");
    iframe.src = msg.filePath;
    iframe.width = "200";
    iframe.height = "150";
    messageDiv.appendChild(iframe);
  } else if (msg.fileName.match(/\.(jpg|png|jpeg|gif)$/i)) {
    const img = document.createElement("img");
    img.src = msg.filePath;
    img.className = "preview";
    messageDiv.appendChild(img);
  }

  messageDiv.appendChild(link);
}}

fetch("/history")
  .then(res => res.json())
  .then(history => history.forEach(addMessage));

form.addEventListener("submit", async e => {
  e.preventDefault();

  if (fileInput.files.length > 0) {
    const data = new FormData();
    data.append("file", fileInput.files[0]);

    const res = await fetch("/upload", {
      method: "POST",
      body: data
    });

    const file = await res.json();

    const msg = {
      name,
      file: file.filePath,
      fileName: file.fileName
    };

    socket.emit("chat message", msg);
    fileInput.value = "";
  } else if (input.value) {
    const msg = { name, text: input.value };
    socket.emit("chat message", msg);
    input.value = "";
  }
});

socket.on("chat message", addMessage);

document.addEventListener("paste", async (e) => {
  const items = e.clipboardData.items;

  for (let item of items) {
    if (item.type.indexOf("image") !== -1) {
      const blob = item.getAsFile();

      const data = new FormData();
      data.append("file", blob, "pasted-image.png");

      const res = await fetch("/upload", {
        method: "POST",
        body: data
      });

      const file = await res.json();

      const msg = {
        name,
        file: file.filePath,
        fileName: file.fileName
      };

      socket.emit("chat message", msg);
    }
  }
});



