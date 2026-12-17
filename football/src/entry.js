import { prepareOpeningSelection } from "./attract.js";
async function boot() {
  if (new URLSearchParams(location.search).has("attract")) {
    document.body.classList.add("attract");
    await prepareOpeningSelection(sessionStorage);
  }
  await import("./studio.js");
}
boot().catch((error) => {
  const message = document.getElementById("error");
  if (message.hidden) {
    message.hidden = false;
    message.textContent =
      error.message || "The football scene could not start.";
  }
});
