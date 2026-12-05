"use strict";

if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("./sw.js").catch(function (error) {
      console.error("No se pudo registrar el modo sin conexión:", error);
    });
  });
}
