"""Builds seo/updates.json (YouTube) and seo/instagram_captions.md (Reels) for the US-audience SEO refresh.
  python seo/build_us_seo.py      # validates lengths/limits and writes both files
Rules (US audience): keyword in the first 3-5 words of the title, title <= 60 chars incl. #shorts,
line 1 of the description = the search question, US units (mph, feet, F), 3 hashtags (YouTube shows them above the title),
10-15 tags < 480 chars, defaultLanguage en-US. Instagram: keyword-first caption, comment prompt, max 5 hashtags (IG hard limit).
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SUB_WI = "Subscribe for a new \"What If\" every day."
SUB_DO = "Subscribe for a new DevOps interview question every day."
SUB_TECH = "Subscribe for real tech disasters and how engineers fix them."

V = []  # (id, title, description lines, hashtags, tags, category)


def add(vid, title, lines, hashtags, tags, cat="28"):
    V.append(dict(id=vid, title=title, lines=lines, hashtags=hashtags, tags=tags, cat=cat))


# ---------------- Science "What If" series (category 28 Science & Technology) ----------------
add("jN77v703HEI", "How Long Can You Survive Without Water? #shorts", [
    "How long can a human survive without water? For most people it's about 3 days.",
    "As you dehydrate, your blood gets thicker, your heart works harder and your kidneys start shutting down.",
    "The record holder, Andreas Mihavecz, lasted 18 days locked in a jail cell by licking condensation off the walls.",
    SUB_WI], ["shorts", "science", "survival"],
    ["how long can you survive without water", "how long can you go without water", "dehydration", "what happens when you stop drinking water",
     "survival facts", "human body facts", "dehydration symptoms", "andreas mihavecz", "what if", "science shorts", "survival", "science"])

add("TNRW4kkNg1M", "What If Your Spacesuit Tore Open in Space? #shorts", [
    "What happens to your body in space without a spacesuit? You wouldn't explode like in the movies.",
    "In a vacuum you'd have about 15 seconds before you black out, the moisture on your tongue would start to boil, and your body would swell.",
    "Astronauts have a very short window to get back to pressure, and that's why NASA spacesuits are built like tiny spaceships.",
    SUB_WI], ["shorts", "space", "nasa"],
    ["what happens to your body in space without a suit", "spacesuit tear", "human body in vacuum", "what if you went to space without a suit",
     "would you explode in space", "space facts", "nasa", "astronaut", "what if", "science shorts", "space", "science"])

add("sj9J30hfBU0", "Does Turkey Make You Sleepy? The Tryptophan Myth #shorts", [
    "Does turkey make you sleepy on Thanksgiving? Everyone blames the tryptophan, but it's mostly a myth.",
    "Turkey has about the same tryptophan as chicken. The real food coma comes from the giant meal itself: huge portions, lots of carbs and dessert, all at once.",
    SUB_WI], ["shorts", "thanksgiving", "science"],
    ["does turkey make you sleepy", "tryptophan myth", "tryptophan", "thanksgiving food coma", "why do you get tired after eating",
     "food coma", "thanksgiving facts", "turkey facts", "food science", "science shorts", "thanksgiving", "science"])

add("Iy6vo7-ukzs", "What If You Fell Through the Ice? The 1-10-1 Rule #shorts", [
    "What should you do if you fall through the ice? Remember the 1-10-1 rule.",
    "1 minute to get your breathing under control after the cold shock, 10 minutes of useful movement to get out, and about 1 hour before hypothermia knocks you out.",
    "Turn back the way you came, kick your legs to get horizontal, pull yourself onto the ice and roll away. Never stand up.",
    SUB_WI], ["shorts", "survival", "winter"],
    ["what to do if you fall through ice", "1-10-1 rule", "falling through ice", "cold shock", "how to survive falling through ice",
     "hypothermia", "ice safety", "winter safety", "survival tips", "what if", "survival", "science"])

add("fO6MZjfjV-8", "Can a Whale Swallow a Human? #shorts", [
    "Can a whale swallow a human? In 2021, Cape Cod lobster diver Michael Packard ended up inside a humpback whale's mouth, and it spat him out.",
    "A humpback's throat is only about the size of a fist, so it can't swallow you. Only a sperm whale has a throat big enough.",
    SUB_WI], ["shorts", "whale", "ocean"],
    ["can a whale swallow a human", "swallowed by a whale", "michael packard whale", "humpback whale", "cape cod whale diver",
     "sperm whale", "whale facts", "ocean facts", "what if a whale swallowed you", "what if", "ocean", "science"])

add("2y5aHDtSVRU", "What If You Sank to the Bottom of the Mariana Trench? #shorts", [
    "What would happen to you at the bottom of the Mariana Trench? The Challenger Deep is about 36,000 feet down, almost 7 miles.",
    "Down there the water pressure is over 1,000 times what you feel at the surface, about 8 tons on every square inch of your body.",
    SUB_WI], ["shorts", "ocean", "science"],
    ["mariana trench", "challenger deep", "what if you sank to the bottom of the ocean", "deepest part of the ocean",
     "ocean pressure", "what happens to your body in the deep ocean", "deep sea", "ocean facts", "what if", "science shorts", "ocean", "science"])

add("xoXd0tOvw_g", "Why Frozen Turkeys Explode in a Deep Fryer #shorts", [
    "Why does a frozen turkey explode in a deep fryer? The ice inside flashes into steam, and steam takes up about 1,700 times more space than water.",
    "That steam pushes the hot oil up and over the pot, it hits the flame and turns into a fireball.",
    "Thaw the turkey completely, pat it dry, lower it slowly, and always fry outdoors, far away from your house or garage.",
    SUB_WI], ["shorts", "thanksgiving", "science"],
    ["frozen turkey fryer explosion", "why do frozen turkeys explode", "deep fried turkey fire", "turkey fryer fire",
     "how to deep fry a turkey safely", "thanksgiving turkey", "turkey fryer safety", "food science", "what if", "thanksgiving", "science"])

add("T5KKJGvplpU", "Why Your Tongue Sticks to a Frozen Pole #shorts", [
    "Why does your tongue stick to a frozen pole? Yes, the A Christmas Story thing is real.",
    "Metal pulls heat out of your tongue so fast that your saliva freezes instantly and glues you to it. A wooden post won't do it, because wood doesn't move heat away.",
    "Don't pull. Pour lukewarm water (not hot) on the spot and you'll come right off.",
    SUB_WI], ["shorts", "winter", "science"],
    ["tongue stuck to frozen pole", "why does your tongue stick to metal", "frozen pole", "a christmas story tongue",
     "what to do if your tongue sticks to metal", "winter facts", "why metal feels colder", "science explained", "what if", "winter", "science"])

add("den1ReEpyD0", "Can Your Stomach Actually Burst From Overeating? #shorts", [
    "Can your stomach burst from eating too much? It's extremely rare, but it has happened.",
    "Your stomach stretches a lot, and your brain takes about 20 minutes to get the \"I'm full\" signal, which is why it's so easy to overeat at Thanksgiving dinner.",
    "Eat slowly and give that signal time to catch up.",
    SUB_WI], ["shorts", "humanbody", "science"],
    ["can your stomach burst", "can your stomach explode from eating too much", "overeating", "what happens when you overeat",
     "how long does it take to feel full", "thanksgiving overeating", "stomach facts", "human body facts", "what if", "science shorts", "science"])

add("B4I-AmA69hw", "What If You Fell Into a Black Hole? #shorts", [
    "What happens if you fall into a black hole? It depends on how big it is.",
    "A small black hole stretches you like spaghetti before you even reach it. With a supermassive one you'd cross the event horizon in one piece, and a NASA simulation shows you'd have about 12.8 seconds before being torn apart.",
    SUB_WI], ["shorts", "space", "blackhole"],
    ["what happens if you fall into a black hole", "falling into a black hole", "spaghettification", "event horizon",
     "nasa black hole simulation", "supermassive black hole", "black hole explained", "space facts", "what if", "space", "science"])

add("978Y6HbSIYg", "What If the Earth Stopped Spinning? #shorts", [
    "What would happen if the Earth stopped spinning? At the equator you're moving about 1,000 mph right now.",
    "If the planet stopped suddenly, everything not bolted down would keep going at that speed. And one day would last a whole year: 6 months of sunlight, then 6 months of night.",
    SUB_WI], ["shorts", "earth", "science"],
    ["what if the earth stopped spinning", "what would happen if the earth stopped spinning", "earth rotation", "how fast does the earth spin",
     "earth facts", "planet earth", "physics explained", "what if", "science shorts", "space", "science"])

add("Ygs_f9NoXYM", "How Long Can You Go Without Sleep? #shorts", [
    "How long can a human go without sleep? In 1964, 17-year-old San Diego student Randy Gardner stayed awake for 11 days.",
    "After just 24 hours awake you're about as impaired as someone who's legally drunk, and your brain starts slipping into microsleeps without you noticing.",
    "Guinness stopped tracking the record because it's too dangerous.",
    SUB_WI], ["shorts", "sleep", "science"],
    ["how long can you go without sleep", "what happens if you don't sleep", "randy gardner", "sleep deprivation",
     "longest time without sleep", "microsleep", "sleep facts", "human body facts", "what if", "science shorts", "sleep", "science"])

add("55of2mJESEk", "What Happens If You Step in Quicksand? #shorts", [
    "Can quicksand really pull you under? No. Quicksand is about twice as dense as your body, so you'll only sink to about your waist.",
    "The real danger is getting stuck: pulling one leg straight out takes about as much force as lifting a car. Even hikers in Utah have needed rescue.",
    "Wiggle your legs slowly, lean back to spread your weight, and float your way out.",
    SUB_WI], ["shorts", "survival", "science"],
    ["what happens if you step in quicksand", "how to escape quicksand", "quicksand", "can quicksand kill you",
     "is quicksand real", "survival tips", "hiking safety", "utah quicksand", "what if", "survival", "science"])

add("PGfTUYTg1nU", "What Happens If You Get Struck by Lightning? #shorts", [
    "What happens if you get struck by lightning? About 90% of people survive.",
    "Often the current flashes over the outside of your skin (called flashover) instead of going straight through your body, but it can still cause burns, nerve damage and memory problems.",
    "When thunder roars, go indoors.",
    SUB_WI], ["shorts", "lightning", "science"],
    ["what happens if you get struck by lightning", "struck by lightning", "lightning strike survivor", "flashover",
     "can you survive a lightning strike", "lightning safety", "when thunder roars go indoors", "weather facts", "what if", "science"])

add("AHXhN4YmHQg", "What If the Moon Disappeared? #shorts", [
    "What would happen if the Moon disappeared? Nights would get much darker and ocean tides would shrink to about one third.",
    "Without the Moon steadying it, Earth's tilt could swing as far as 85 degrees, scrambling the seasons. And the Moon is already leaving: it drifts about 1.5 inches farther away every year.",
    SUB_WI], ["shorts", "space", "moon"],
    ["what if the moon disappeared", "what would happen without the moon", "moon facts", "earth tilt", "ocean tides",
     "moon moving away from earth", "space facts", "astronomy", "what if", "science shorts", "space", "science"])

add("lv8LsXi_Xog", "What If an Avalanche Buried You? #shorts", [
    "What happens if you get buried in an avalanche? The snow can hit 80 mph, and the moment it stops, it sets like concrete.",
    "If you're dug out within 15 minutes, about 9 in 10 people survive. After that, your warm breath freezes into an ice mask in front of your face.",
    "Carry a beacon, a probe and a shovel, and never ski the backcountry alone.",
    SUB_WI], ["shorts", "avalanche", "survival"],
    ["what happens if you get buried in an avalanche", "avalanche survival", "buried in an avalanche", "how to survive an avalanche",
     "avalanche safety", "backcountry skiing", "avalanche beacon", "ski safety", "winter survival", "what if", "survival", "science"])

add("T1f_49gns6s", "What If Your Phone Caught Fire on a Plane? #shorts", [
    "What happens if your phone catches fire on a plane? Lithium batteries can go into thermal runaway and hit about 572°F.",
    "The most common cause: a phone dropped and crushed in the moving seat mechanism. If yours slips between the seats, don't move your seat, call a flight attendant.",
    SUB_WI], ["shorts", "aviation", "science"],
    ["phone catches fire on plane", "lithium battery fire", "thermal runaway", "phone stuck in airplane seat",
     "airplane safety", "faa phone fire", "phone battery explosion", "travel tips", "flying tips", "what if", "aviation", "science"])

add("AjcOdS1IO6Q", "What Happens If You Hold In a Sneeze? #shorts", [
    "Is it dangerous to hold in a sneeze? It can be. A sneeze blasts air and droplets more than 20 feet.",
    "Hold it in with your nose pinched and mouth shut, and all that pressure hits your throat instead. In 2023 a man in Scotland tore a hole in his windpipe doing exactly that.",
    "Just sneeze into your elbow.",
    SUB_WI], ["shorts", "humanbody", "science"],
    ["what happens if you hold in a sneeze", "is it bad to hold in a sneeze", "holding in a sneeze", "sneeze facts",
     "man tore windpipe holding sneeze", "how fast is a sneeze", "human body facts", "health facts", "what if", "science shorts", "science"])

add("Fye9dN0zNq8", "Can You Cry in Space? Your Tears Won't Fall #shorts", [
    "Can astronauts cry in space? Yes, but the tears don't fall. With no gravity they stick to your eye and grow into a ball of water.",
    "In 2011, astronaut Drew Feustel got anti-fog soap in his eye during a spacewalk. He couldn't wipe it, so he rubbed his eye on a foam pad inside his helmet.",
    SUB_WI], ["shorts", "space", "nasa"],
    ["can you cry in space", "crying in space", "tears in space", "astronaut crying", "drew feustel spacewalk",
     "what happens to tears in zero gravity", "space facts", "nasa", "astronaut life", "what if", "space", "science"])

# ---------------- Tech stories (category 28) ----------------
add("AIul4B8UCWE", "Knight Capital Lost $10 Million a Minute #shorts", [
    "How did Knight Capital lose $460 million in 45 minutes? On August 1, 2012, a deploy skipped one of eight servers.",
    "Old dormant trading code woke up on that one server and fired millions of orders before anyone could stop it. The company nearly went under in a single morning.",
    "The lesson for every engineer: automate deploys, delete dead code, and always have a kill switch.",
    SUB_TECH], ["shorts", "devops", "stockmarket"],
    ["knight capital", "knight capital glitch", "knight capital $460 million", "worst software bug", "bad deployment",
     "software disaster", "stock market glitch", "devops lessons", "deployment failure", "tech history", "devops", "software engineering"])

add("C61S9LjHTwE", "Undersea Internet Cables Are as Thin as a Garden Hose #shorts", [
    "How does the internet cross the ocean? Through undersea fiber optic cables, and many are about as thick as a garden hose.",
    "They carry almost all internet traffic between continents. Sharks get the blame, but most breaks are caused by ship anchors and fishing trawlers.",
    SUB_TECH], ["shorts", "internet", "tech"],
    ["undersea internet cables", "submarine cables", "how does the internet cross the ocean", "undersea cable",
     "fiber optic cable", "how the internet works", "internet cable cut", "shark bites internet cable", "tech facts", "internet", "technology"])

add("keh2NpdjzVQ", "AWS S3 Outage: One Typo Took Down the Internet #shorts", [
    "What caused the 2017 AWS S3 outage? One mistyped command.",
    "On February 28, 2017, an engineer debugging S3 in us-east-1 entered a command with the wrong input and removed far more servers than intended. S3 went down for hours, and huge parts of the internet broke with it.",
    "AWS's fix: tools that remove capacity slowly and refuse to go below a safe minimum.",
    SUB_TECH], ["shorts", "aws", "devops"],
    ["aws s3 outage", "aws outage 2017", "s3 outage typo", "amazon s3 outage", "us-east-1 outage", "aws outage",
     "cloud outage", "biggest internet outages", "devops lessons", "aws", "cloud computing", "devops"])

add("emDhaj337yc", "What Happens If You Leak AWS Keys on GitHub? #shorts", [
    "What happens if you push AWS access keys to a public GitHub repo? Bots scan GitHub nonstop, and in honeypot tests leaked keys get abused within about a minute.",
    "Deleting the commit doesn't help: the key is still in your git history. Deactivate and rotate the key immediately, then use IAM roles or OIDC so there's no long-lived key to leak.",
    SUB_TECH], ["shorts", "aws", "cybersecurity"],
    ["leaked aws keys github", "aws access key leaked", "aws keys exposed on github", "what to do if you leak aws keys",
     "github secret scanning", "remove secrets from git history", "aws security", "cloud security", "devsecops", "aws", "devops", "cybersecurity"])

add("tR27WU0CKao", "What If GPS Stopped Working Tomorrow? #shorts", [
    "What would happen if GPS stopped working? Every GPS satellite carries atomic clocks, and timing is everything.",
    "Because of relativity, those clocks run about 38 microseconds a day fast. Without correction, your position would drift about 6 miles every day. A full GPS outage could cost the US economy around $1 billion a day.",
    SUB_TECH], ["shorts", "gps", "science"],
    ["what if gps stopped working", "how does gps work", "gps relativity", "gps atomic clocks", "gps outage",
     "einstein relativity gps", "gps satellites", "tech facts", "physics explained", "what if", "technology", "science"])

add("S6U6qE4xuVI", "What If a Solar Storm Hit the Internet Today? #shorts", [
    "Could a solar storm take down the internet? In 1859, the Carrington Event set telegraph lines on fire.",
    "In July 2012, a storm just as strong missed Earth by about a week. A direct hit today could knock out power grids, satellites and long-distance undersea cables.",
    SUB_TECH], ["shorts", "space", "internet"],
    ["solar storm internet", "carrington event", "solar storm 2012", "could a solar storm take down the internet",
     "solar flare", "geomagnetic storm", "internet apocalypse", "space weather", "what if", "technology", "space", "science"])

add("ea1_NN2i0m0", "Why Framework-Only Developers Hit a Wall #shorts", [
    "Why do framework-only developers hit a wall? Frameworks change every few years. The fundamentals underneath them don't.",
    "If you only know the framework, you get stuck the moment something breaks below it. Learn how HTTP, networking, data structures and the operating system work, and every new framework gets easy.",
    "Subscribe for practical DevOps and software engineering tips."], ["shorts", "programming", "softwareengineering"],
    ["framework vs fundamentals", "programming fundamentals", "learn fundamentals before frameworks", "software engineering career",
     "how to become a better developer", "coding tips", "web development", "developer career advice", "programming", "software engineering"])

# ---------------- DevOps Interview series (category 27 Education) ----------------
add("ZtdFF335_20", "Kubernetes CrashLoopBackOff: How Would You Fix It? #shorts", [
    "How do you fix Kubernetes CrashLoopBackOff in production? It's one of the most-asked DevOps interview questions.",
    "Start with kubectl describe pod to read the last state and exit code, then kubectl logs --previous to see why the old container died. Exit code 137 means OOMKilled: the container ran out of memory.",
    "The strong answer fixes the cause, not the symptom: size the memory limit from real usage, cap the JVM heap below it, and alert on pod restarts in Prometheus.",
    SUB_DO], ["shorts", "kubernetes", "devopsinterview"],
    ["kubernetes crashloopbackoff", "crashloopbackoff", "how to fix crashloopbackoff", "kubernetes interview questions",
     "devops interview questions", "oomkilled exit code 137", "kubectl logs previous", "kubectl describe pod",
     "kubernetes troubleshooting", "pod keeps restarting", "sre interview questions", "devops interview questions and answers", "kubernetes", "devops"], "27")

add("K6Gj3-pIyPI", "Kubernetes Liveness vs Readiness vs Startup Probes #shorts", [
    "Are Kubernetes liveness probes killing your pods in a crash loop? It happens when liveness starts checking before a slow app has finished booting.",
    "Liveness checks if the process is stuck, readiness decides whether the pod gets traffic, and a startup probe holds both off until the app is up.",
    "The fix: add a startupProbe with a high failureThreshold, and never make liveness depend on the database.",
    SUB_DO], ["shorts", "kubernetes", "devopsinterview"],
    ["kubernetes liveness probe", "liveness vs readiness probe", "kubernetes startup probe", "readiness probe",
     "liveness probe crashloopbackoff", "kubernetes probes explained", "kubernetes interview questions", "devops interview questions",
     "kubernetes troubleshooting", "sre interview questions", "kubernetes", "devops"], "27")

add("GwwAR83VZ74", "Kubernetes 503 Error but Pods Are Running? Here's Why #shorts", [
    "Why does Kubernetes return a 503 when your pods show Running? Running doesn't mean Ready.",
    "If the readiness probe fails, Kubernetes pulls the pod out of the Service endpoints, so the Ingress has nowhere to send traffic. kubectl get endpoints shows it empty, and the pod events show the probe failing.",
    "The fix: point the readiness probe at the real health endpoint.",
    SUB_DO], ["shorts", "kubernetes", "devopsinterview"],
    ["kubernetes 503 service unavailable", "kubernetes pod 503 error", "pod running but 503", "kubernetes readiness probe",
     "kubectl get endpoints", "ingress 503 kubernetes", "kubernetes troubleshooting", "kubernetes interview questions",
     "devops interview questions", "sre interview questions", "kubernetes", "devops"], "27")

add("-1sWTsgY4yU", "Kubernetes Topology Spread Constraints Explained #shorts", [
    "What happens to your Kubernetes app when an AWS availability zone goes down? If all your replicas landed in that one zone, you're fully down.",
    "Topology spread constraints fix it: topologyKey topology.kubernetes.io/zone, maxSkew 1 and whenUnsatisfiable DoNotSchedule spread replicas evenly across zones.",
    "It's the modern, simpler replacement for most pod anti-affinity rules.",
    SUB_DO], ["shorts", "kubernetes", "devopsinterview"],
    ["kubernetes topology spread constraints", "topology spread constraints", "kubernetes high availability",
     "spread pods across availability zones", "pod anti affinity", "kubernetes multi zone", "maxskew", "kubernetes interview questions",
     "devops interview questions", "sre interview questions", "kubernetes", "devops"], "27")

add("z2uPoy91OCY", "Speed Up GitHub Actions: 40 Min Build to 4 Min #shorts", [
    "How do you speed up a slow GitHub Actions pipeline? Builds taking 40 minutes are blocking every deploy.",
    "Cache your dependencies, turn on Docker BuildKit layer caching with the gha cache backend in buildx, and split your tests across matrix runners.",
    "Together that can take the build from 40 minutes down to about 4.",
    SUB_DO], ["shorts", "githubactions", "devopsinterview"],
    ["speed up github actions", "github actions slow", "github actions cache", "docker buildx cache gha",
     "docker layer caching github actions", "github actions matrix", "ci cd pipeline optimization", "github actions tutorial",
     "devops interview questions", "ci/cd", "devops"], "27")

# ---------------- Instagram Reel captions (paste in the app: Reel > ... > Edit) ----------------
IG = [
 ("https://www.instagram.com/reel/DgIixf-DFmZ/", "Iy6vo7-ukzs",
  "What to do if you fall through the ice: the 1-10-1 rule 🧊\n1 minute to beat the cold shock. 10 minutes to get yourself out. About 1 hour before hypothermia.\nKick your legs flat, pull onto the ice, roll away. Never stand up.\nSave this before winter and send it to someone who skates or ice fishes.",
  ["icesafety", "winterSafety", "survivaltips", "science", "whatif"]),
 ("https://www.instagram.com/reel/DgLE5ZGvWSL/", "emDhaj337yc",
  "Leaked your AWS keys on GitHub? Bots find them in about a minute 🔑\nDeleting the commit doesn't help, the key is still in git history.\nDeactivate and rotate it now, then move to IAM roles or OIDC.\nHave you ever pushed a secret by mistake? Be honest 👇",
  ["aws", "cybersecurity", "devsecops", "github", "devops"]),
 ("https://www.instagram.com/reel/DgJYXzZjkDT/", "keh2NpdjzVQ",
  "The 2017 AWS S3 outage: one typo took down half the internet 💥\nAn engineer ran a command with the wrong input and removed way more servers than planned in us-east-1.\nThe fix: tools that remove capacity slowly and stop at a safe minimum.\nWhat's the worst command you've ever run in prod? 👇",
  ["aws", "devops", "cloudcomputing", "sre", "techhistory"]),
 ("https://www.instagram.com/reel/DgK291Ah7iT/", "xoXd0tOvw_g",
  "Why frozen turkeys explode in a deep fryer 🦃🔥\nThe ice turns to steam and expands about 1,700x, pushing hot oil over the pot and into the flame.\nThaw it fully, pat it dry, lower it slowly, fry outside.\nTag the person who fries the turkey in your family.",
  ["thanksgiving", "turkeyfryer", "foodscience", "kitchensafety", "science"]),
 ("https://www.instagram.com/reel/DgQOLiThmOG/", "S6U6qE4xuVI",
  "Could a solar storm take down the internet? ☀️⚡\nIn 1859 the Carrington Event set telegraph lines on fire. In 2012 a storm just as strong missed Earth by about a week.\nA direct hit today could knock out power grids, satellites and undersea cables.\nWould you survive a week without internet? 👇",
  ["solarstorm", "space", "internet", "science", "whatif"]),
 ("https://www.instagram.com/reel/DgSy4Dkhd4S/", "tR27WU0CKao",
  "What if GPS stopped working tomorrow? 🛰️\nGPS satellites run on atomic clocks, and relativity makes them tick 38 microseconds a day fast.\nWithout correction your location would drift about 6 miles a day. An outage could cost the US around $1B a day.\nFollow for a new What If every day.",
  ["gps", "science", "physics", "technology", "whatif"]),
 ("https://www.instagram.com/reel/DgVYzU-tP4g/", "T1f_49gns6s",
  "What to do if your phone catches fire on a plane ✈️🔥\nA crushed lithium battery can go into thermal runaway and hit about 572°F.\nIf your phone falls between the seats, DON'T move your seat. Call a flight attendant.\nSend this to whoever you're flying with next.",
  ["travelhacks", "flyingtips", "airplanesafety", "science", "whatif"]),
 ("https://www.instagram.com/reel/DgQNx-WSRkw/", "ZtdFF335_20",
  "Kubernetes CrashLoopBackOff: how would you fix it in an interview? 🔥\n1. kubectl describe pod → read the exit code\n2. kubectl logs --previous → why the old container died\n3. Exit code 137 = OOMKilled. Size the memory limit, cap the JVM heap, alert on restarts.\nWould you have spotted exit code 137? Comment your answer 👇\nFollow for a new DevOps interview question every day.",
  ["kubernetes", "devops", "devopsinterview", "sre", "cloudcomputing"]),
 ("https://www.instagram.com/reel/DgQPhp2OhRB/", "K6Gj3-pIyPI",
  "Kubernetes liveness vs readiness vs startup probes, explained in 45 seconds ⚙️\nLiveness = is the process stuck? Readiness = should it get traffic? Startup = wait until the app has booted.\nSlow app in a crash loop? Add a startupProbe and keep the database out of liveness.\nIf readiness fails but liveness passes, does the pod restart? 👇",
  ["kubernetes", "devops", "devopsinterview", "sre", "k8s"]),
 ("https://www.instagram.com/reel/DgR5BgDtHcQ/", "GwwAR83VZ74",
  "Kubernetes 503 error but your pods say Running? Running ≠ Ready 🚨\nA failing readiness probe removes the pod from the Service endpoints, so the Ingress has nowhere to send traffic.\nCheck kubectl get endpoints, then fix the readiness probe path.\nShould readiness depend on the database? Comment your take 👇",
  ["kubernetes", "devops", "devopsinterview", "sre", "k8s"]),
 ("https://www.instagram.com/reel/DgXI8v7zweL/", "z2uPoy91OCY",
  "How to speed up GitHub Actions: 40-minute build down to 4 ⚡\n1. Cache dependencies\n2. Docker BuildKit layer cache with type=gha\n3. Split tests across matrix runners\nDocker inline cache or GitHub Actions cache, which do you use? 👇\nFollow for a new DevOps interview question every day.",
  ["githubactions", "cicd", "devops", "docker", "devopsinterview"]),
]


def build():
    errs, updates = [], []
    for v in V:
        t = v["title"]
        if len(t) > 100: errs.append(f"{v['id']} title > 100")
        if len(t) > 62: print(f"[note] {v['id']} title {len(t)} chars: {t}")
        if not t.endswith("#shorts"): errs.append(f"{v['id']} title missing #shorts")
        desc = "\n".join(v["lines"]) + "\n\n" + " ".join("#" + h for h in v["hashtags"])
        if len(desc) > 5000 or "<" in desc or ">" in desc: errs.append(f"{v['id']} description invalid (length or angle brackets)")
        tags = []
        for x in v["tags"]:
            x = x.strip().lower()
            if x and x not in tags: tags.append(x)
        if not 8 <= len(tags) <= 15: errs.append(f"{v['id']} has {len(tags)} tags")
        if len(",".join(tags)) > 480: errs.append(f"{v['id']} tags too long")
        updates.append({"id": v["id"], "title": t, "description": desc, "tags": tags, "category_id": v["cat"], "language": "en-US"})
    ids = [u["id"] for u in updates]
    if len(ids) != len(set(ids)): errs.append("duplicate ids")
    md = ["# Instagram Reel captions (US SEO refresh)",
          "Instagram's API cannot edit a published caption, so paste these in the app: open the Reel > ... > Edit > replace the caption > Done.",
          "Each caption: search keyword in line 1, value in 2-3 lines, a comment prompt, and max 5 hashtags (Instagram's limit).", ""]
    for url, yid, cap, tags in IG:
        tags = [t.lower() for t in tags]
        if len(tags) > 5: errs.append(f"{url} > 5 hashtags")
        full = cap + "\n\n" + " ".join("#" + t for t in tags)
        if len(full) > 2200: errs.append(f"{url} caption too long")
        md += [f"## {url}", f"YouTube twin: https://www.youtube.com/watch?v={yid}", "```", full, "```", ""]
    if errs:
        sys.exit("ERRORS:\n" + "\n".join(errs))
    (HERE / "updates.json").write_text(json.dumps(updates, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    (HERE / "instagram_captions.md").write_text("\n".join(md), encoding="utf-8")
    print(f"OK: {len(updates)} YouTube updates, {len(IG)} Instagram captions")


if __name__ == "__main__":
    build()
