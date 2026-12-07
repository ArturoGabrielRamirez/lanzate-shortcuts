// Tiny switches for the comparison page. No library, no network.
(function () {
  var root = document.documentElement;
  var apply = {
    scheme: function (value) {
      root.classList.toggle("dark", value === "dark-class");
      if (value === "none" || value === "dark-class") root.removeAttribute("data-ls-color-scheme");
      else root.setAttribute("data-ls-color-scheme", value);
    },
    width: function (value) {
      root.setAttribute("data-width", value);
    },
    platform: function (value) {
      root.setAttribute("data-platform", value);
    },
  };
  document.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-control]");
    if (!button) return;
    apply[button.dataset.control](button.dataset.value);
    document.querySelectorAll('button[data-control="' + button.dataset.control + '"]').forEach(function (other) {
      other.setAttribute("aria-pressed", String(other === button));
    });
  });

  // Demo: the cycle button steps bar -> inline -> disabled -> bar
  var order = ["bar", "inline", "disabled"];
  document.addEventListener("click", function (event) {
    var cycle = event.target.closest(".ls-cycle");
    if (!cycle) return;
    var next = order[(order.indexOf(cycle.dataset.mode) + 1) % order.length];
    cycle.dataset.mode = next;
    var label = "Hint mode: " + next;
    cycle.setAttribute("aria-label", label + " (click to change)");
    if (cycle.parentElement) cycle.parentElement.setAttribute("data-tip", label);
  });
})();
