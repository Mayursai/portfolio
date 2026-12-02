// In-browser retrieval-augmented QA over Mayur's resume.
// Runs a sentence-transformer (all-MiniLM-L6-v2) fully client-side via Transformers.js.
// No server, no API key: embeddings + cosine similarity pick the closest resume fact.

const CORPUS = [
  "Mayur Sai Yaram is a Software Engineer with an M.S. in Computer Science from the University of Florida (Aug 2023 - May 2025) and a B.Tech. in Computer Science and Engineering from GITAM University (Apr 2016 - Jun 2020).",
  "Mayur's programming languages: Java, Python, SQL, Go, TypeScript, JavaScript, C#, C++.",
  "Mayur's backend and frameworks experience: Spring Boot, Django, Flask, FastAPI, Node.js, Express.js, REST APIs, GraphQL, Microservices, Apache Kafka.",
  "Mayur's cloud and DevOps experience: AWS including EC2, S3, Lambda, SQS, RDS, CloudFront, API Gateway, and ECS, plus Docker, Kubernetes, Jenkins, and CI/CD pipelines.",
  "Mayur's database experience: PostgreSQL, MySQL, MongoDB, Redis, DynamoDB.",
  "Mayur's frontend and testing experience: React, Next.js, Jest, JUnit, React Testing Library, test automation, and regression testing.",
  "Mayur's AI and machine learning skills: PyTorch, TensorFlow, scikit-learn, LangChain, FAISS, Pandas, NumPy, including building retrieval-augmented generation (RAG) systems.",
  "As a Teaching Assistant at the University of Florida (Jul 2025 - Present), Mayur mentors 50+ graduate students in machine learning, distributed systems, and software engineering best practices, conducting code reviews and technical feedback. He also built automated grading and instructional tooling in Python, Java, and Go, teaching CI/CD, testing workflows, and version control.",
  "As a Volunteer Backend and Database Developer at the University of Florida (May 2025 - Present), Mayur developed backend Python services and SQL queries for research data workflows, built data pipelines with Python, Pandas, and SQL including automated feature engineering, and trained and tuned CNN and Transformer models in PyTorch.",
  "At Capgemini in India (Apr 2021 - Apr 2023), Mayur was a Software Engineer who owned Java and Spring Boot microservices for real-time Salesforce data integration end to end, including REST API design and PostgreSQL data management for 50,000+ customers.",
  "At Capgemini, Mayur also built Python and Django backend services and REST APIs for payment and insurance workflows, including ticket purchasing and bidding platforms processing 5,000+ daily transactions.",
  "At Capgemini, Mayur performed root cause analysis on production issues and implemented monitoring with automated alerting, cutting mean time to resolution (MTTR) from 4 hours to 30 minutes, and mentored teammates on API design and microservices practices across time zones.",
  "At Accenture in India (Aug 2020 - Jan 2021), Mayur was an Application Development Associate who developed and tested React.js frontend components for enterprise web applications, cutting bundle size by 19% and raising the Lighthouse performance score from 62 to 77.",
  "At Accenture, Mayur also wrote manual and automated test cases for a React.js component library supporting regression testing and defect tracking in Jira, and built a JavaScript logging utility with Elasticsearch integration to standardize observability.",
  "Mayur's project Microtube is a scalable video streaming platform built across frontend and backend with Java, Spring Boot, Kafka, TypeScript, Next.js, Node.js, PostgreSQL, AWS S3, Docker, and FFmpeg, using an event-driven architecture on Apache Kafka with error handling, monitoring, and security best practices, plus automated tests with Jest and React Testing Library and a CI/CD pipeline.",
  "Mayur's project Q&A Chat is an end-to-end retrieval-augmented question answering system in Python, PyTorch, LangChain, FAISS, scikit-learn, and Pandas, combining document retrieval with LLM reasoning, using FAISS for vector search and GPT-4 for contextual response generation, achieving 25% higher accuracy.",
  "Mayur's contact details: email saimayur1998@gmail.com, phone +1 (352) 709-3432, LinkedIn linkedin.com/in/mayursai, GitHub github.com/Mayursai. He is open to Software Engineer roles.",
];

const chatLog = document.getElementById("chat-log");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const chatStatus = document.getElementById("chat-status");
const quickAsks = document.querySelectorAll(".chip");

let extractorPromise = null;
let corpusEmbeddings = null;

function addMessage(text, who) {
  const div = document.createElement("div");
  div.className = `msg ${who}`;
  div.textContent = text;
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight;
  return div;
}

function cosineSim(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

async function getExtractor() {
  if (!extractorPromise) {
    chatStatus.textContent = "Loading sentence-transformer model in your browser (first time only)...";
    extractorPromise = import("https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2")
      .then(({ pipeline }) => pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", { quantized: true }));
  }
  return extractorPromise;
}

async function embed(extractor, text) {
  const output = await extractor(text, { pooling: "mean", normalize: true });
  return Array.from(output.data);
}

async function ensureCorpusEmbeddings(extractor) {
  if (!corpusEmbeddings) {
    chatStatus.textContent = "Indexing resume facts...";
    corpusEmbeddings = await Promise.all(CORPUS.map((t) => embed(extractor, t)));
  }
  return corpusEmbeddings;
}

async function answer(question) {
  const extractor = await getExtractor();
  const embeddings = await ensureCorpusEmbeddings(extractor);
  const queryVec = await embed(extractor, question);

  const scored = CORPUS.map((text, i) => ({
    text,
    score: cosineSim(queryVec, embeddings[i]),
  })).sort((a, b) => b.score - a.score);

  chatStatus.textContent = "Model loaded. Running fully in your browser.";

  const top = scored.slice(0, 2).filter((s) => s.score > 0.2);
  if (top.length === 0) {
    return "I couldn't find anything relevant to that in Mayur's resume. Try asking about his skills, experience, or projects.";
  }
  return top.map((s) => s.text).join("\n\n");
}

async function handleQuestion(question) {
  if (!question.trim()) return;
  addMessage(question, "user");
  const pending = addMessage("Thinking...", "bot");
  try {
    const reply = await answer(question);
    pending.textContent = reply;
  } catch (err) {
    pending.textContent = "The AI model couldn't load (likely a network or browser issue). Try again, or check the About and Experience sections above.";
    console.error(err);
  }
}

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const question = chatInput.value;
  chatInput.value = "";
  handleQuestion(question);
});

quickAsks.forEach((btn) => {
  btn.addEventListener("click", () => handleQuestion(btn.dataset.q));
});
