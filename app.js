// =====================
//  AUTENTICACIÓN
// =====================
auth.onAuthStateChanged(user => {
  if (!user) {
    location.href = "login.html";
  } else {
    document.getElementById("userEmail").textContent = user.email;
    loadPayments(user.uid);
  }
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
  auth.signOut().then(() => location.href = "login.html");
});

// =====================
//  AGREGAR PAGO
// =====================
const formAdd = document.getElementById("formAdd");

formAdd.addEventListener("submit", async (e) => {
  e.preventDefault();

  const user = auth.currentUser;
  if (!user) return alert("No hay usuario.");

  const name = document.getElementById("name").value;
  const amount = Number(document.getElementById("amount").value || 0);
  const dueDate = document.getElementById("dueDate").value;
  const city = document.getElementById("city").value;
  const note = document.getElementById("note").value;
  const fileInput = document.getElementById("fileInput");

  let imageUrl = null;

  // SUBIR ARCHIVO SI EXISTE
  if (fileInput.files.length > 0) {
    const file = fileInput.files[0];
    const path = `receipts/${user.uid}/${Date.now()}_${file.name}`;
    const ref = storage.ref().child(path);

    await ref.put(file);
    imageUrl = await ref.getDownloadURL();
  }

  // GUARDAR EN FIRESTORE
  await db.collection("payments").add({
    userId: user.uid,
    name,
    amount,
    dueDate,
    city,
    note,
    imageUrl,
    paid: false,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });

  loadWeather(city); // actualizar clima
  formAdd.reset();
});

// =====================
//  CARGAR PAGOS EN TIEMPO REAL
// =====================
function loadPayments(uid) {
  const paymentsList = document.getElementById("paymentsList");

  db.collection("payments")
    .where("userId", "==", uid)
    .orderBy("dueDate")
    .onSnapshot((snapshot) => {
      paymentsList.innerHTML = "";

      snapshot.forEach((doc) => {
        const data = doc.data();
        const id = doc.id;

        const li = document.createElement("li");
        li.className = "payment-item";

        // MARCAR IMPORTANTE SI ESTÁ CERCA
        const today = new Date();
        const due = new Date(data.dueDate);
        const daysLeft = (due - today) / 86400000;

        if (daysLeft <= 2 && !data.paid) {
          li.classList.add("urgent");
        }
        if (data.paid) {
          li.classList.add("paid");
        }

        // FOTO
        let imgHtml = "";
        if (data.imageUrl) {
          imgHtml = `<img src="${data.imageUrl}" alt="img">`;
        }

        li.innerHTML = `
          ${imgHtml}
          <div>
            <strong>${data.name}</strong><br>
            Fecha límite: ${data.dueDate}<br>
            Monto: $${data.amount}<br>
            Nota: ${data.note || "(sin nota)"}
          </div>

          <div style="margin-left:auto; display:flex; flex-direction:column; gap:6px;">
            <button class="paidBtn" data-id="${id}">
              ${data.paid ? "Desmarcar" : "Pagado"}
            </button>

            <button class="deleteBtn" data-id="${id}" style="background:#d32f2f">
              Borrar
            </button>
          </div>
        `;

        paymentsList.appendChild(li);
      });

      activatePaymentButtons();
    });
}

// ==========================
//  ACTIVAR BOTONES (PAGADO Y BORRAR)
// ==========================
function activatePaymentButtons() {
  const paidBtns = document.querySelectorAll(".paidBtn");
  const deleteBtns = document.querySelectorAll(".deleteBtn");

  paidBtns.forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      const ref = db.collection("payments").doc(id);
      const snap = await ref.get();
      const paid = snap.data().paid;

      await ref.update({ paid: !paid });
    };
  });

  deleteBtns.forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      const ok = confirm("¿Seguro de borrar?");
      if (!ok) return;
      await db.collection("payments").doc(id).delete();
    };
  });
}

// ==========================
//  CLIMA (API OpenWeather)
// ==========================
async function loadWeather(city) {
  const weatherBox = document.getElementById("weatherInfo");

  if (!city || city.trim() === "") {
    weatherBox.innerHTML = "Sin ciudad.";
    return;
  }

  const apiKey = "a03f094794567c0798f81391856cfe77";

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=metric&appid=${apiKey}`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.cod !== 200) {
      weatherBox.innerHTML = "No se encontró clima para: " + city;
      return;
    }

    weatherBox.innerHTML = `
      <strong>${data.name}</strong><br>
      ${data.weather[0].description}<br>
      🌡 ${data.main.temp} °C<br>
      💨 Viento: ${data.wind.speed} m/s
    `;
  } 
  catch (err) {
    weatherBox.innerHTML = "Error cargando clima.";
  }
}
