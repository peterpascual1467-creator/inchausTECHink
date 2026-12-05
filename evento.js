(function () {
  "use strict";

  var DB_NAME = "inchaustechink-event-mode";
  var STORE_NAME = "event-data";
  var defaults = {
    id: "current",
    name: "",
    entry: 0,
    transport: 0,
    food: 0,
    clothes: 0,
    other: 0,
    savingsGoal: 1000,
    weeklySaving: 50,
    monthRemaining: 300,
    choice: "",
    cap: "",
    plan: "Noche de juegos o películas en casa",
    pauseUntil: 0,
    lessonUntil: 0,
    pauseComplete: false,
    decision: null
  };
  var state = Object.assign({}, defaults);
  var database;
  var saveTimer;
  var timer;
  var currency = new Intl.NumberFormat("es", { style: "currency", currency: "USD" });
  var fields = {
    name: "event-name",
    entry: "event-entry",
    transport: "event-transport",
    food: "event-food",
    clothes: "event-clothes",
    other: "event-other",
    savingsGoal: "savings-goal",
    weeklySaving: "weekly-saving",
    monthRemaining: "month-remaining"
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function openDatabase() {
    return new Promise(function (resolve, reject) {
      var request = window.indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = function () {
        request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error || new Error("No se pudo abrir IndexedDB.")); };
    });
  }

  function readSavedState() {
    return new Promise(function (resolve, reject) {
      var transaction = database.transaction(STORE_NAME, "readonly");
      var request = transaction.objectStore(STORE_NAME).get("current");
      request.onsuccess = function () { resolve(request.result || {}); };
      request.onerror = function () { reject(request.error || new Error("No se pudieron leer los datos guardados.")); };
    });
  }

  function writeSavedState() {
    if (!database) {
      return Promise.reject(new Error("El almacenamiento local todavía no está disponible."));
    }
    return new Promise(function (resolve, reject) {
      var transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(state);
      transaction.oncomplete = function () { resolve(); };
      transaction.onerror = function () { reject(transaction.error || new Error("No se pudieron guardar los cambios.")); };
      transaction.onabort = function () { reject(transaction.error || new Error("Se canceló el guardado local.")); };
    });
  }

  function saveSoon() {
    window.clearTimeout(saveTimer);
    byId("save-status").textContent = "Guardando en este dispositivo…";
    saveTimer = window.setTimeout(function () {
      writeSavedState().then(function () {
        byId("save-status").textContent = "Guardado en este dispositivo.";
      }).catch(function (error) {
        byId("save-status").textContent = "No se pudo guardar: " + error.message;
      });
    }, 180);
  }

  function numberValue(id) {
    var value = Number(byId(id).value);
    return Number.isFinite(value) ? value : 0;
  }

  function eventCost() {
    return ["event-entry", "event-transport", "event-food", "event-clothes", "event-other"]
      .reduce(function (total, id) { return total + Math.max(0, numberValue(id)); }, 0);
  }

  function formatMoney(value) {
    return currency.format(value);
  }

  function renderImpact() {
    var total = eventCost();
    var goal = Math.max(0, numberValue("savings-goal"));
    var weekly = Math.max(0, numberValue("weekly-saving"));
    var remaining = numberValue("month-remaining") - total;
    byId("event-total").textContent = formatMoney(total);
    byId("impact-total").textContent = formatMoney(total);
    byId("impact-percent").textContent = goal > 0 ? Math.round(total / goal * 100) + "%" : "Define tu meta";
    byId("impact-weeks").textContent = weekly > 0 ? (total === 0 ? "0 semanas" : Math.ceil(total / weekly) + (total / weekly > 1 ? " semanas" : " semana")) : "Define tu ritmo";
    byId("impact-remaining").textContent = formatMoney(Math.abs(remaining));
    byId("remaining-caption").textContent = remaining >= 0 ? "Quedarían este mes" : "Faltarían para cubrirlo";
    if (byId("spending-cap") && !byId("spending-cap").value) {
      byId("spending-cap").value = total.toFixed(2);
    }
  }

  function syncFields() {
    Object.keys(fields).forEach(function (key) {
      var field = byId(fields[key]);
      if (field) {
        state[key] = field.type === "number" ? Math.max(0, Number(field.value) || 0) : field.value.trim();
      }
    });
    state.monthRemaining = numberValue("month-remaining");
  }

  function updatePauseStatus() {
    var now = Date.now();
    if (state.pauseUntil && now >= state.pauseUntil) {
      state.pauseComplete = true;
      state.pauseUntil = 0;
      saveSoon();
    }
    if (state.lessonUntil && now >= state.lessonUntil) {
      state.pauseComplete = true;
      state.lessonUntil = 0;
      byId("fomo-lesson").hidden = false;
      byId("lesson-countdown").textContent = "0";
      saveSoon();
    }

    var status = byId("pause-status");
    if (state.pauseComplete) {
      status.textContent = "Pausa completada. Ya puedes confirmar cuando quieras.";
    } else if (state.lessonUntil) {
      var lessonSeconds = Math.ceil((state.lessonUntil - now) / 1000);
      byId("fomo-lesson").hidden = false;
      byId("lesson-countdown").textContent = String(Math.max(0, lessonSeconds));
      status.textContent = "Lee la micro-lección con calma; podrás continuar en " + lessonSeconds + " s.";
    } else if (state.pauseUntil) {
      var minutes = Math.ceil((state.pauseUntil - now) / 60000);
      status.textContent = "Pausa iniciada. Puedes confirmar en " + minutes + " min.";
    } else {
      status.textContent = "Elige una pausa para habilitar la confirmación.";
    }
    byId("confirm-decision").disabled = !state.pauseComplete;
  }

  function showChoice(choice) {
    if (state.choice !== choice) {
      state.decision = null;
    }
    state.choice = choice;
    document.querySelectorAll(".decision-option").forEach(function (button) {
      button.classList.toggle("is-selected", button.getAttribute("data-choice") === choice);
    });
    document.querySelectorAll("[data-detail]").forEach(function (detail) {
      detail.hidden = detail.getAttribute("data-detail") !== choice;
    });
    byId("choice-detail").hidden = false;
    byId("done-message").hidden = true;
    byId("decision-status").textContent = "Tu decisión se mantiene en pausa hasta que estés listo.";
    byId("confirm-decision").disabled = !state.pauseComplete;
    if (choice === "cap" && !byId("spending-cap").value) {
      byId("spending-cap").value = eventCost().toFixed(2);
    }
    saveSoon();
  }

  function fillFields() {
    Object.keys(fields).forEach(function (key) {
      var field = byId(fields[key]);
      if (field) {
        field.value = state[key] === undefined ? defaults[key] : state[key];
      }
    });
    byId("spending-cap").value = state.cap;
    byId("plan-choice").value = state.plan;
  }

  function displaySavedDecision() {
    if (!state.choice) {
      return;
    }
    showChoice(state.choice);
    if (state.decision) {
      byId("done-message").hidden = false;
      byId("done-message").textContent = state.decision.message;
      byId("decision-status").textContent = "Tu decisión está guardada solo en este dispositivo.";
    }
  }

  function confirmDecision() {
    if (!state.pauseComplete || !state.choice) {
      return;
    }
    var message;
    if (state.choice === "cap") {
      var cap = Number(byId("spending-cap").value);
      if (!Number.isFinite(cap) || cap < 0 || byId("spending-cap").value === "") {
        byId("spending-cap").setCustomValidity("Elige un tope de cero o más.");
        byId("spending-cap").reportValidity();
        return;
      }
      byId("spending-cap").setCustomValidity("");
      state.cap = cap;
      message = "Tu tope de " + formatMoney(cap) + " quedó guardado como compromiso personal.";
    } else if (state.choice === "plan") {
      state.plan = byId("plan-choice").value;
      message = "Tu Plan B elegido: " + state.plan + ". ¡Que sea un buen plan para todos!";
    } else {
      message = "Tu decisión quedó guardada. Esta vez me toca guardar, la próxima voy.";
    }
    state.decision = { message: message, date: new Date().toISOString() };
    byId("done-message").textContent = message;
    byId("done-message").hidden = false;
    byId("decision-status").textContent = "Decisión guardada localmente.";
    saveSoon();
  }

  function copyMessage() {
    var text = byId("decline-message").textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        byId("decision-status").textContent = "Mensaje copiado.";
      }).catch(function () {
        byId("decision-status").textContent = "No se pudo copiar. Puedes seleccionar el mensaje y copiarlo.";
      });
      return;
    }
    var selection = document.createElement("textarea");
    selection.value = text;
    selection.setAttribute("readonly", "");
    selection.style.position = "fixed";
    selection.style.opacity = "0";
    document.body.appendChild(selection);
    selection.select();
    var copied = document.execCommand("copy");
    document.body.removeChild(selection);
    byId("decision-status").textContent = copied ? "Mensaje copiado." : "No se pudo copiar. Puedes seleccionar el mensaje y copiarlo.";
  }

  function startPause() {
    state.pauseUntil = Date.now() + 30 * 60 * 1000;
    state.lessonUntil = 0;
    state.pauseComplete = false;
    byId("fomo-lesson").hidden = true;
    updatePauseStatus();
    saveSoon();
  }

  function startLesson() {
    state.pauseUntil = 0;
    state.lessonUntil = Date.now() + 60 * 1000;
    state.pauseComplete = false;
    byId("fomo-lesson").hidden = false;
    updatePauseStatus();
    saveSoon();
  }

  Object.keys(fields).forEach(function (key) {
    byId(fields[key]).addEventListener("input", function () {
      state.decision = null;
      syncFields();
      renderImpact();
      if (byId("done-message")) {
        byId("done-message").hidden = true;
      }
      saveSoon();
    });
  });
  document.querySelectorAll(".decision-option").forEach(function (button) {
    button.addEventListener("click", function () { showChoice(button.getAttribute("data-choice")); });
  });
  byId("spending-cap").addEventListener("input", function () {
    byId("spending-cap").setCustomValidity("");
    state.cap = byId("spending-cap").value;
    saveSoon();
  });
  byId("plan-choice").addEventListener("change", function () {
    state.plan = byId("plan-choice").value;
    saveSoon();
  });
  byId("start-pause").addEventListener("click", startPause);
  byId("start-lesson").addEventListener("click", startLesson);
  byId("confirm-decision").addEventListener("click", confirmDecision);
  byId("copy-message").addEventListener("click", copyMessage);
  byId("event-form").addEventListener("submit", function (event) { event.preventDefault(); });

  openDatabase().then(function (db) {
    database = db;
    return readSavedState();
  }).then(function (saved) {
    state = Object.assign({}, defaults, saved);
    fillFields();
    renderImpact();
    displaySavedDecision();
    updatePauseStatus();
    byId("save-status").textContent = "Guardado local activado · IndexedDB.";
    timer = window.setInterval(updatePauseStatus, 1000);
  }).catch(function (error) {
    byId("save-status").textContent = "Almacenamiento no disponible: " + error.message;
    byId("pause-status").textContent = "No se puede guardar una decisión en este dispositivo.";
  });
  window.addEventListener("pagehide", function () {
    window.clearInterval(timer);
    if (database) {
      database.close();
    }
  });
}());
