// Written by tools/model/notes.mjs from tools/model/notes.json.
export const NOTES = [
 {
  "id": "who",
  "page": "/about",
  "from": "About",
  "q": "Who are you?",
  "a": "I’m Daniel. I’m an AI engineer near Toronto."
 },
 {
  "id": "grad",
  "page": "/about",
  "from": "About",
  "q": "When do you graduate?",
  "a": "I graduate in April 2027."
 },
 {
  "id": "study",
  "page": "/about",
  "from": "About",
  "q": "What do you study?",
  "a": "Computer science and management, at Wilfrid Laurier University."
 },
 {
  "id": "where",
  "page": "/about",
  "from": "About",
  "q": "Where do you live?",
  "a": "I live in the Toronto area."
 },
 {
  "id": "now",
  "page": "/guidepoint",
  "from": "Guidepoint",
  "q": "Where do you work now?",
  "a": "I’m an AI intern at Guidepoint. I’ve finished two tools so far, and both took over work a team was doing by hand."
 },
 {
  "id": "tours",
  "page": "/telltours",
  "from": "TellTours",
  "q": "What is TellTours?",
  "a": "TellTours is an app that tells you about the places you walk past, out loud. I co‑founded it, and I work on the app, the servers and the AI that writes the stories."
 },
 {
  "id": "facts",
  "page": "/telltours",
  "from": "TellTours",
  "q": "How do you stop AI from making things up?",
  "a": "I check what it wrote against the source, sentence by sentence. In a test of 376 stories, that check cut 6.5 percent of the sentences."
 },
 {
  "id": "lead",
  "page": "/mcg",
  "from": "MCG",
  "q": "Have you led a team?",
  "a": "I led a team of six at MCG. I was also its solution architect and one of its developers."
 },
 {
  "id": "fix",
  "page": "/mcg",
  "from": "MCG",
  "q": "What’s the hardest bug you’ve fixed?",
  "a": "At MCG, only 1 question in 11 was getting any result. Thousands of stored passages had been saved as gibberish. I fixed how they were read and tuned the search."
 },
 {
  "id": "cloud",
  "page": "/wellnessliving",
  "from": "WellnessLiving",
  "q": "Have you used AWS?",
  "a": "At WellnessLiving I took a prototype AI app and got it running properly on AWS. I also found out why the company’s search servers wouldn’t scale."
 },
 {
  "id": "math",
  "page": "/base-sequences",
  "from": "Math research",
  "q": "What are the world records?",
  "a": "I built a search that ran on Canada’s national supercomputers and found the first known examples of three base sequences. The paper is submitted, and it hasn’t been peer reviewed yet."
 },
 {
  "id": "langs",
  "page": "/about",
  "from": "About",
  "q": "What programming languages do you know?",
  "a": "Python, TypeScript, JavaScript, C++, SQL and Bash."
 },
 {
  "id": "models",
  "page": "/guidepoint",
  "from": "Guidepoint",
  "q": "Which AI models do you use?",
  "a": "At work it’s mostly decision models from Perplexity, OpenAI and Microsoft. They pick one answer from a list and say how sure they are."
 },
 {
  "id": "mail",
  "page": "/#contact",
  "from": "Contact",
  "q": "How do I contact you?",
  "a": "My email and resume are on the home page, under Contact."
 },
 {
  "id": "fun",
  "page": "/about",
  "from": "About",
  "q": "What do you do for fun?",
  "a": "Snowboarding, martial arts, the gym, or looking at cars."
 },
 {
  "id": "how",
  "page": "/mcg",
  "from": "this page",
  "q": "How does this work?",
  "a": "You’re not talking to the real me. The answers come from short notes about my work, and the voice is a computer’s.",
  "film": false
 },
 {
  "id": "hi",
  "page": "/about",
  "from": "About",
  "q": "Hello",
  "a": "Hi, I’m Daniel. Ask me about my work."
 },
 {
  "id": "users",
  "page": "/telltours",
  "from": "TellTours",
  "q": "How many people use TellTours?",
  "a": "TellTours is in beta on iPhone and Android. I don’t have a user number to give you."
 },
 {
  "id": "tools",
  "page": "/base-sequences",
  "from": "Math research",
  "q": "How do you use AI in your own work?",
  "a": "For the math search, an agent built on Claude Code ran the daily routine, and an OpenAI model suggested ways to cut the search. Each idea was tested on small cases first."
 },
 {
  "id": "phoenix",
  "page": "/experience",
  "from": "Experience",
  "q": "What is Phoenix Bot?",
  "a": "Phoenix Bot sums up WhatsApp group chats, so you don’t have to read them all. I made it while I was self‑employed.",
  "film": false
 },
 {
  "id": "launch",
  "page": "/experience",
  "from": "Experience",
  "q": "What is LaunchPath?",
  "a": "At LaunchPath I built a medication questionnaire with 15 steps that change with your answers. If the AI model behind it is down, a second one takes over.",
  "film": false
 },
 {
  "id": "sites",
  "page": "/experience",
  "from": "Experience",
  "q": "Have you made websites?",
  "a": "I made a site for a gymnastics club, one for a painter, and wluNest, which puts student housing on a map.",
  "film": false
 },
 {
  "id": "stack",
  "page": "/guidepoint",
  "from": "Guidepoint",
  "q": "What tools does Guidepoint use?",
  "a": "At Guidepoint the team runs on Azure and Databricks, with MLflow, Datadog and GitHub Actions.",
  "film": false
 },
 {
  "id": "phone",
  "page": "/telltours",
  "from": "TellTours",
  "q": "Does TellTours run on the phone?",
  "a": "For most TellTours stories, yes, the model runs on the phone itself. It’s Apple’s model or Gemini Nano.",
  "film": false
 },
 {
  "id": "infra",
  "page": "/wellnessliving",
  "from": "WellnessLiving",
  "q": "Do you know Terraform?",
  "a": "At WellnessLiving the search servers had stopped scaling. They and the tool meant to add more of them were waiting for each other. I also wrote an AI app’s AWS setup in Terraform.",
  "film": false
 },
 {
  "id": "stood",
  "page": "/mcg",
  "from": "MCG",
  "q": "How did the talking 3D person at MCG work?",
  "a": "Whisper turned the visitor’s speech into text. A search found the right passages, a model answered from them, and ElevenLabs read it out.",
  "film": false
 },
 {
  "id": "data",
  "page": "/about",
  "from": "About",
  "q": "What databases do you know?",
  "a": "Yes, I’ve used PostgreSQL and MongoDB. A gymnastics club’s site I made runs on PostgreSQL, and my Phoenix Bot uses MongoDB.",
  "film": false
 },
 {
  "id": "people",
  "page": "/guidepoint",
  "from": "Guidepoint",
  "q": "When should a person step in?",
  "a": "The model says how sure it is. When it isn’t sure enough, a person decides.",
  "film": false
 }
];
