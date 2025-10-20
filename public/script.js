const API_BASE = "http://localhost:3000/api";

class BookingApp {
  constructor() {
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.loadInitialData();
    this.setupQuickBooking();
  }

  setupEventListeners() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        this.showSection(e.target.dataset.section);
      });
    });

    document.getElementById("bookingForm").addEventListener("submit", (e) => {
      this.handleBooking(e);
    });

    document
      .getElementById("searchBookingsBtn")
      .addEventListener("click", () => {
        this.searchBookings();
      });

    document.getElementById("clearSearchBtn").addEventListener("click", () => {
      this.clearSearch();
    });

    document.querySelectorAll(".btn-filter").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        this.filterBookings(e.target.dataset.filter);
      });
    });

    document.getElementById("createEventBtn").addEventListener("click", () => {
      this.showModal("createEvent");
    });

    document
      .getElementById("loadAllBookingsBtn")
      .addEventListener("click", () => {
        this.loadAllBookings();
      });

    document
      .getElementById("createEventForm")
      .addEventListener("submit", (e) => {
        this.createEvent(e);
      });

    document.getElementById("exportCsvBtn").addEventListener("click", () => {
      this.exportBookings("csv");
    });

    document.getElementById("exportJsonBtn").addEventListener("click", () => {
      this.exportBookings("json");
    });

    document.getElementById("sortEvents").addEventListener("change", () => {
      this.loadEvents();
    });

    document.getElementById("searchEvents").addEventListener("input", () => {
      this.loadEvents();
    });

    document.getElementById("closeModalBtn").addEventListener("click", () => {
      this.closeModal();
    });

    window.addEventListener("click", (e) => {
      if (e.target === document.getElementById("modal")) {
        this.closeModal();
      }
    });
  }

  async loadInitialData() {
    await this.loadEvents();
    await this.loadEventSelect();
    this.updateHeaderStats([]);
    this.checkServerStatus();

    setInterval(() => this.checkServerStatus(), 30000);
  }

  showSection(sectionName) {
    document.querySelectorAll(".content-section").forEach((section) => {
      section.classList.remove("active");
    });

    document.getElementById(`${sectionName}-section`).classList.add("active");

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.remove("active");
    });

    document
      .querySelector(`[data-section="${sectionName}"]`)
      .classList.add("active");

    switch (sectionName) {
      case "events":
        this.loadEvents();
        break;
      case "analytics":
        this.loadAnalytics();
        break;
      case "admin":
        this.loadAdminData();
        break;
    }
  }

  async loadEventSelect() {
    try {
      const events = await this.fetchEvents();
      const select = document.getElementById("eventSelect");
      select.innerHTML = '<option value="">Выберите мероприятие</option>';

      events.forEach((event) => {
        const option = document.createElement("option");
        option.value = event.id;
        option.textContent = `${event.name} (${event.available_seats} мест доступно)`;
        select.appendChild(option);
      });
    } catch (error) {
      console.error("Error loading events:", error);
    }
  }

  async loadEvents() {
    try {
      const events = await this.fetchEvents();
      this.displayEvents(events);
    } catch (error) {
      console.error("Error loading events:", error);
    }
  }

  async fetchEvents() {
    const events = [
      {
        id: 1,
        name: "Tech Conference 2024",
        total_seats: 100,
        available_seats: 98,
      },
      { id: 2, name: "Music Festival", total_seats: 500, available_seats: 450 },
      {
        id: 3,
        name: "Business Workshop",
        total_seats: 50,
        available_seats: 30,
      },
    ];
    for (let event of events) {
      try {
        const response = await fetch(`${API_BASE}/bookings/events/${event.id}`);
        if (response.ok) {
          const data = await response.json();
          event.available_seats = data.data.available_seats;
          event.booked_seats = data.data.booked_seats;
        }
      } catch (error) {
        console.error(`Error fetching event ${event.id}:`, error);
      }
    }

    return events;
  }

  displayEvents(events) {
    const container = document.getElementById("eventsList");
    container.innerHTML = "";

    events.forEach((event) => {
      const eventCard = document.createElement("div");
      eventCard.className = "event-card";

      eventCard.innerHTML = `
                <div class="event-header">
                    <div class="event-name">${event.name}</div>
                    <div class="event-seats">${event.total_seats} мест</div>
                </div>
                <div class="seats-info">
                    <span class="seats-available">${
                      event.available_seats
                    } доступно</span>
                    <span class="seats-booked"> | ${
                      event.booked_seats || 0
                    } забронировано</span>
                </div>
            `;

      container.appendChild(eventCard);
    });
  }
  async handleBooking(e) {
    e.preventDefault();

    const eventId = document.getElementById("eventSelect").value;
    const userId = document.getElementById("userId").value;
    const resultDiv = document.getElementById("bookingResult");

    if (!eventId || !userId) {
      this.showResult("Пожалуйста, заполните все поля", "error");
      return;
    }

    try {
      this.showLoading(true);

      const response = await fetch(`${API_BASE}/bookings/reserve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          event_id: parseInt(eventId),
          user_id: userId,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        this.showResult(
          `Успешно! Бронирование создано для пользователя ${userId}`,
          "success"
        );
        document.getElementById("bookingForm").reset();
        // Обновляем информацию о мероприятиях
        this.loadEvents();
        this.loadEventSelect();
      } else {
        this.showResult(`Ошибка: ${data.error}`, "error");
      }
    } catch (error) {
      this.showResult("Ошибка соединения с сервером", "error");
      console.error("Booking error:", error);
    } finally {
      this.showLoading(false);
    }
  }

  async searchBookings() {
    const userId = document.getElementById("searchUserId").value;
    const container = document.getElementById("userBookings");

    if (!userId) {
      container.innerHTML =
        '<div class="empty-state"><p>Введите ID пользователя для поиска</p></div>';
      return;
    }

    try {
      container.innerHTML = `
                <div class="booking-item">
                    <div class="booking-header">
                        <div class="booking-event">Tech Conference 2024</div>
                        <div class="booking-date">${new Date().toLocaleDateString()}</div>
                    </div>
                    <div class="booking-user">ID: ${userId}</div>
                </div>
                <p style="margin-top: 10px; color: #666;">Функция поиска бронирований в разработке</p>
            `;
    } catch (error) {
      container.innerHTML =
        '<div class="empty-state"><p>❌ Ошибка при поиске бронирований</p></div>';
      console.error("Search error:", error);
    }
  }

  setupQuickBooking() {
    const quickEvents = document.getElementById("quickEvents");
    const events = [
      { id: 1, name: "Tech Conference" },
      { id: 2, name: "Music Festival" },
      { id: 3, name: "Business Workshop" },
    ];

    quickEvents.innerHTML = events
      .map(
        (event) => `
            <div class="quick-event" data-event-id="${event.id}">
                <strong>${event.name}</strong>
                <div>Быстрое бронирование</div>
            </div>
        `
      )
      .join("");

    quickEvents.querySelectorAll(".quick-event").forEach((item) => {
      item.addEventListener("click", () => {
        const eventId = item.dataset.eventId;
        document.getElementById("eventSelect").value = eventId;
        document.getElementById("userId").focus();
      });
    });
  }

  async loadAnalytics() {
    try {
      const events = await this.fetchEvents();

      // Статистика мероприятий
      const eventsStats = document.getElementById("eventsStats");
      eventsStats.innerHTML = events
        .map(
          (event) => `
                <div class="stat-item">
                    <span>${event.name}</span>
                    <span>${event.booked_seats || 0}/${event.total_seats}</span>
                </div>
            `
        )
        .join("");
      this.updateHeaderStats(events);
    } catch (error) {
      console.error("Error loading analytics:", error);
    }
  }

  updateHeaderStats(events) {
    const totalEvents = events.length;
    const totalBookings = events.reduce(
      (sum, event) => sum + (event.booked_seats || 0),
      0
    );
    const availableSeats = events.reduce(
      (sum, event) => sum + event.available_seats,
      0
    );

    document.getElementById("totalEvents").textContent = totalEvents;
    document.getElementById("totalBookings").textContent = totalBookings;
    document.getElementById("availableSeats").textContent = availableSeats;
  }

  clearSearch() {
    document.getElementById("searchUserId").value = "";
    document.getElementById("userBookings").innerHTML =
      '<div class="empty-state"><p>Введите ID пользователя чтобы найти бронирования</p></div>';
  }

  filterBookings(filter) {
    document.querySelectorAll(".btn-filter").forEach((btn) => {
      btn.classList.remove("active");
    });
    document.querySelector(`[data-filter="${filter}"]`).classList.add("active");
    console.log("Filtering bookings by:", filter);
  }

  async loadAdminData() {
    console.log("Loading admin data...");
  }

  async loadAllBookings() {
    try {
      const mockBookings = [
        {
          id: 1,
          event_name: "Tech Conference 2024",
          user_id: "user123",
          created_at: new Date().toISOString(),
        },
      ];
      this.displayAllBookings(mockBookings);
    } catch (error) {
      console.error("Error loading all bookings:", error);
    }
  }

  displayAllBookings(bookings) {
    const container = document.getElementById("allBookings");
    if (!bookings || bookings.length === 0) {
      container.innerHTML = '<div class="empty-state">Нет бронирований</div>';
      return;
    }

    container.innerHTML = bookings
      .map(
        (booking) => `
            <div class="booking-admin-item">
                <div class="booking-admin-info">
                    <div><strong>Событие:</strong> ${booking.event_name}</div>
                    <div><strong>Пользователь:</strong> ${booking.user_id}</div>
                    <div><strong>Дата:</strong> ${new Date(
                      booking.created_at
                    ).toLocaleString()}</div>
                </div>
                <div class="booking-actions">
                    <button class="btn-danger" data-booking-id="${
                      booking.id
                    }">Отменить</button>
                </div>
            </div>
        `
      )
      .join("");

    // Добавляем обработчики для кнопок отмены
    container.querySelectorAll(".btn-danger").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        this.cancelBooking(e.target.dataset.bookingId);
      });
    });
  }

  async createEvent(e) {
    e.preventDefault();

    const name = document.getElementById("eventName").value;
    const seats = document.getElementById("eventSeats").value;
    const description = document.getElementById("eventDescription").value;

    try {
      const response = await fetch(`${API_BASE}/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          total_seats: parseInt(seats),
          description,
        }),
      });

      if (response.ok) {
        alert("Мероприятие успешно создано!");
        e.target.reset();
        this.loadEvents();
        this.loadEventSelect();
      } else {
        const data = await response.json();
        alert(`Ошибка: ${data.error}`);
      }
    } catch (error) {
      alert("Ошибка создания мероприятия");
      console.error("Create event error:", error);
    }
  }

  exportBookings(format) {
    const userId = document.getElementById("searchUserId").value;
    if (!userId) {
      alert("Введите ID пользователя для экспорта");
      return;
    }

    alert(
      `Экспорт бронирований пользователя ${userId} в формате ${format} (функция в разработке)`
    );
  }

  showModal(modalType) {
    const modal = document.getElementById("modal");
    const modalBody = document.getElementById("modalBody");

    switch (modalType) {
      case "createEvent":
        modalBody.innerHTML = `
                    <h2>Создание мероприятия</h2>
                    <form id="modalEventForm">
                        <div class="form-group">
                            <label>Название:</label>
                            <input type="text" id="modalEventName" required>
                        </div>
                        <div class="form-group">
                            <label>Количество мест:</label>
                            <input type="number" id="modalEventSeats" required min="1">
                        </div>
                        <button type="submit" class="btn-primary">Создать</button>
                    </form>
                `;
        document
          .getElementById("modalEventForm")
          .addEventListener("submit", (e) => {
            this.createEventFromModal(e);
          });
        break;
    }

    modal.style.display = "block";
  }

  closeModal() {
    document.getElementById("modal").style.display = "none";
  }

  createEventFromModal(e) {
    e.preventDefault();
    this.closeModal();
    alert("Мероприятие создано через модальное окно!");
  }

  cancelBooking(bookingId) {
    if (confirm("Вы уверены, что хотите отменить это бронирование?")) {
      console.log("Cancelling booking:", bookingId);
      alert(`Бронирование ${bookingId} отменено (функция в разработке)`);
    }
  }

  showResult(message, type) {
    const resultDiv = document.getElementById("bookingResult");
    resultDiv.textContent = message;
    resultDiv.className = `result-message result-${type}`;
    resultDiv.style.display = "block";

    if (type === "success") {
      setTimeout(() => {
        resultDiv.style.display = "none";
      }, 5000);
    }
  }

  showLoading(loading) {
    const button = document.querySelector("#bookingForm button");
    const btnText = button.querySelector(".btn-text");
    const btnLoading = button.querySelector(".btn-loading");

    if (loading) {
      btnText.style.display = "none";
      btnLoading.style.display = "block";
      button.disabled = true;
    } else {
      btnText.style.display = "block";
      btnLoading.style.display = "none";
      button.disabled = false;
    }
  }

  async checkServerStatus() {
    try {
      const response = await fetch(`${API_BASE}/health`);
      const statusElement = document.getElementById("serverStatus");

      if (response.ok) {
        statusElement.textContent = "Сервер онлайн";
        statusElement.className = "status-online";
      } else {
        statusElement.textContent = "Сервер оффлайн";
        statusElement.className = "status-offline";
      }
    } catch (error) {
      document.getElementById("serverStatus").textContent = "Сервер оффлайн";
      document.getElementById("serverStatus").className = "status-offline";
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new BookingApp();
});
