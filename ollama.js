async function askOllama() {
  const response = await fetch("http://localhost:11434/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "deepseek-r1:1.5b",
      prompt: "Write a function closure with javascript.",
      stream: false
    })
  });

  const data = await response.json();
  console.log(data.response);
}

askOllama();
