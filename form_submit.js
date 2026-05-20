const survey_form = document.getElementById("survey-form");
survey_form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const data = {
    name: document.getElementById("name").value,
    email: document.getElementById("email").value,
    nummer: document.getElementById("nummer").value,
    schuhgroesse: document.getElementById("dropdown").value,
    medien: document.querySelector("input[name='medien']:checked")?.value || null,
    wuensche: Array.from(document.querySelectorAll("input[name='wuensche']:checked")).map(c => c.value),
    rest: document.querySelector("textarea[name='rest']").value
  };

  const response = await fetch("http://localhost:8000/api/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });

  const result = await response.json();

  if(result.status === "ok") {
    if(result.source === "fallback-json") {
      alert("Daten lokal gespeichert, DB nicht erreichbar");
    } else {
      alert("Daten erfolgreich in der Datenbank gespeichert!");
    }
    survey_form.reset();    
  }
});