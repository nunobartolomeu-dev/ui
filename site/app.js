fetch("version.json")
  .then((r) => r.json())
  .then((v) => {
    document.getElementById("version").textContent = `v${v.version}`;
  });
