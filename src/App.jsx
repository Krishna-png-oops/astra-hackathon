import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, MapPinned, Siren, Bot, AlertTriangle, X, Map,
  Activity, Radar, Mic, MessageCircle, Bell, User, LogOut
} from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";

const userIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/684/684908.png",
  iconSize: [35, 35],
});

function RecenterMap({ position }) {
  const map = useMap();
  useEffect(() => {
    map.setView(position, 15);
  }, [position, map]);
  return null;
}

function App() {
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState("login");
  const [currentUser, setCurrentUser] = useState(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [risk, setRisk] = useState("High");
  const [toast, setToast] = useState("");
  const [voiceActive, setVoiceActive] = useState(false);
  const [lastWords, setLastWords] = useState("Waiting for voice...");
  const [locationText, setLocationText] = useState("Fetching your exact location...");
  const [userPosition, setUserPosition] = useState([19.076, 72.8777]);
  const [policeMessage, setPoliceMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    emergencyContact: "",
  });

  const emergencyWords = [
    "help", "save me", "emergency", "danger", "police", "sos", "unsafe", "rescue",
    "bachao", "madad", "mujhe bachao", "khatra",
    "बचाओ", "मदद", "मुझे बचाओ", "खतरा", "पुलिस",
    "वाचवा", "मदत", "मला वाचवा", "धोका", "पोलीस",
    "సహాయం", "కాపాడండి", "ప్రమాదం", "పోలీస్"
  ];

  const riskData = {
    Low: "Safe area detected.",
    Medium: "Moderate risk. Stay alert.",
    High: "High risk. Keep SOS ready.",
    Critical: "Critical danger. Activate SOS now.",
  };

  useEffect(() => {
    setTimeout(() => setLoading(false), 1800);
    const savedUser = localStorage.getItem("astraCurrentUser");
    if (savedUser) setCurrentUser(JSON.parse(savedUser));
    fetchExactLocation();
  }, []);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const handleSignup = (e) => {
    e.preventDefault();

    if (!form.name || !form.phone || !form.email || !form.password || !form.emergencyContact) {
      notify("Please fill all signup details.");
      return;
    }

    localStorage.setItem("astraUser", JSON.stringify(form));
    localStorage.setItem("astraCurrentUser", JSON.stringify(form));
    setCurrentUser(form);
    notify("Signup successful. Welcome to Astra.");
  };

  const handleLogin = (e) => {
    e.preventDefault();

    const savedUser = JSON.parse(localStorage.getItem("astraUser"));

    if (!savedUser) {
      notify("No account found. Please signup first.");
      return;
    }

    if (form.email === savedUser.email && form.password === savedUser.password) {
      localStorage.setItem("astraCurrentUser", JSON.stringify(savedUser));
      setCurrentUser(savedUser);
      notify("Login successful.");
    } else {
      notify("Invalid email or password.");
    }
  };

  const logout = () => {
    localStorage.removeItem("astraCurrentUser");
    setCurrentUser(null);
    setAuthMode("login");
    notify("Logged out successfully.");
  };

  const fetchExactLocation = () => {
    if (!navigator.geolocation) {
      setLocationText("GPS not supported.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserPosition([lat, lng]);
        setLocationText(`Latitude: ${lat.toFixed(6)}, Longitude: ${lng.toFixed(6)}`);
      },
      () => {
        setLocationText("Location permission denied. Allow GPS for exact map.");
      },
      { enableHighAccuracy: true }
    );
  };

  const playAlarm = () => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioContext();

    for (let i = 0; i < 6; i++) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(700, audioCtx.currentTime + i * 0.45);
      osc.frequency.linearRampToValueAtTime(1300, audioCtx.currentTime + i * 0.45 + 0.22);

      gain.gain.setValueAtTime(0.3, audioCtx.currentTime + i * 0.45);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + i * 0.45 + 0.4);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(audioCtx.currentTime + i * 0.45);
      osc.stop(audioCtx.currentTime + i * 0.45 + 0.4);
    }
  };

  const preparePoliceAlert = () => {
    const [lat, lng] = userPosition;
    const mapLink = `https://maps.google.com/?q=${lat},${lng}`;
    const user = currentUser || {
      name: "Astra User",
      phone: "Not provided",
      emergencyContact: "Not provided",
    };

    const msg =
      `🚨 EMERGENCY ALERT\n\n` +
      `Name: ${user.name}\n` +
      `Phone: ${user.phone}\n` +
      `Emergency Contact: ${user.emergencyContact}\n` +
      `Risk Level: ${risk}\n` +
      `Exact Location: ${mapLink}\n` +
      `Information: User may be in danger and needs immediate rescue support.`;

    setPoliceMessage(msg);
    setEmergencyOpen(true);
    playAlarm();
    notify("Emergency alert prepared with profile and location.");
  };

  const activateSOS = () => {
    fetchExactLocation();
    setTimeout(() => preparePoliceAlert(), 700);
  };

  const startVoiceAI = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      notify("Voice AI works best in Chrome browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.lang = "en-IN";
    recognition.interimResults = true;

    recognition.onstart = () => {
      setVoiceActive(true);
      notify("Voice AI listening...");
    };

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join(" ")
        .toLowerCase();

      setLastWords(transcript);

      const detected = emergencyWords.some((word) =>
        transcript.includes(word.toLowerCase())
      );

      if (detected) {
        recognition.stop();
        setVoiceActive(false);
        preparePoliceAlert();
      }
    };

    recognition.onerror = () => {
      setVoiceActive(false);
      notify("Voice AI error. Try again.");
    };

    recognition.onend = () => setVoiceActive(false);
    recognition.start();
  };

  if (loading) {
    return (
      <div className="h-screen bg-black flex items-center justify-center text-white">
        <div className="text-center">
          <h1 className="text-6xl md:text-7xl font-black tracking-[0.35em] text-orange-400">
            ASTRA
          </h1>
          <p className="mt-6 text-gray-400">Initializing Safety Intelligence...</p>
          <div className="mt-8 w-72 h-2 bg-zinc-800 rounded-full overflow-hidden mx-auto">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: "100%" }}
              transition={{ duration: 1.8 }}
              className="h-full bg-orange-500"
            />
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center px-4">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,#ff6a0033,transparent_35%),radial-gradient(circle_at_bottom_right,#ff000022,transparent_35%)]" />

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="fixed top-5 left-1/2 -translate-x-1/2 z-[100] bg-zinc-950 border border-orange-500/30 px-5 py-3 rounded-2xl"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 bg-white/5 border border-white/10 rounded-3xl p-8 w-full max-w-md"
        >
          <h1 className="text-5xl font-black text-orange-400 text-center mb-2">ASTRA</h1>
          <p className="text-gray-400 text-center mb-8">
            {authMode === "login" ? "Login to continue safety monitoring" : "Create your safety profile"}
          </p>

          <form onSubmit={authMode === "login" ? handleLogin : handleSignup} className="space-y-4">
            {authMode === "signup" && (
              <>
                <input className="w-full p-4 rounded-2xl bg-black/50 border border-white/10 outline-none" placeholder="Full Name" onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <input className="w-full p-4 rounded-2xl bg-black/50 border border-white/10 outline-none" placeholder="Phone Number" onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                <input className="w-full p-4 rounded-2xl bg-black/50 border border-white/10 outline-none" placeholder="Emergency Contact Number" onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} />
              </>
            )}

            <input className="w-full p-4 rounded-2xl bg-black/50 border border-white/10 outline-none" placeholder="Email" onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input type="password" className="w-full p-4 rounded-2xl bg-black/50 border border-white/10 outline-none" placeholder="Password" onChange={(e) => setForm({ ...form, password: e.target.value })} />

            <button className="w-full py-4 rounded-2xl bg-orange-500 font-bold">
              {authMode === "login" ? "Login" : "Signup"}
            </button>
          </form>

          <button
            onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
            className="w-full mt-5 text-orange-400"
          >
            {authMode === "login" ? "New user? Create account" : "Already have account? Login"}
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_top_left,#ff6a0033,transparent_35%),radial-gradient(circle_at_bottom_right,#ff000022,transparent_35%)]" />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-[100] bg-zinc-950 border border-orange-500/30 px-5 py-3 rounded-2xl flex gap-3"
          >
            <Bell className="text-orange-400" size={20} />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <nav className="relative z-10 flex items-center justify-between px-4 md:px-8 py-5">
        <h1 className="text-2xl md:text-4xl font-black tracking-[0.18em] md:tracking-[0.25em] text-orange-400">
          ASTRA
        </h1>

        <div className="flex gap-3 items-center">
          <button onClick={() => setAssistantOpen(true)} className="hidden md:flex px-4 py-3 rounded-full border border-white/10 items-center gap-2">
            <User size={18} /> {currentUser.name}
          </button>
          <button onClick={logout} className="px-4 py-3 rounded-full border border-white/10">
            <LogOut size={18} />
          </button>
          <button onClick={activateSOS} className="px-4 md:px-5 py-3 rounded-full border border-orange-500 hover:bg-orange-500 transition">
            Emergency
          </button>
        </div>
      </nav>

      <section className="relative z-10 min-h-[85vh] flex flex-col items-center justify-center text-center px-4">
        <p className="mb-5 text-orange-400 tracking-[0.25em] md:tracking-[0.35em] font-semibold">
          WOMEN SAFETY • PROFILE BASED SOS
        </p>

        <h1 className="text-4xl sm:text-5xl md:text-8xl font-black leading-tight">
          Welcome, {currentUser.name}
          <span className="block text-orange-400">Astra Is Protecting You</span>
        </h1>

        <p className="mt-8 text-gray-400 max-w-3xl text-base md:text-lg">
          Astra uses your profile, phone number, emergency contact, GPS location,
          voice emergency detection, and SOS workflow to prepare rescue information.
        </p>

        <div className="flex gap-4 mt-10 flex-wrap justify-center">
          <button onClick={startVoiceAI} className="px-7 py-4 rounded-full bg-orange-500 font-bold hover:scale-105 transition">
            Start Voice AI
          </button>
          <button onClick={activateSOS} className="px-7 py-4 rounded-full border border-white/20 hover:bg-white/10 transition">
            Activate SOS
          </button>
          <button onClick={fetchExactLocation} className="px-7 py-4 rounded-full border border-orange-500/40 hover:bg-orange-500/10 transition">
            Fetch My Location
          </button>
        </div>
      </section>

      <section className="relative z-10 px-4 md:px-8 py-16">
        <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-white/5 border border-white/10 rounded-3xl p-6 md:p-10">
            <h2 className="text-3xl font-black text-orange-400 mb-6">User Safety Profile</h2>
            <p className="text-gray-300">Name: {currentUser.name}</p>
            <p className="text-gray-300 mt-3">Phone: {currentUser.phone}</p>
            <p className="text-gray-300 mt-3">Email: {currentUser.email}</p>
            <p className="text-gray-300 mt-3">Emergency Contact: {currentUser.emergencyContact}</p>
          </div>

          <div className="bg-gradient-to-br from-orange-500/20 to-red-500/10 border border-orange-500/30 rounded-3xl p-6 md:p-10">
            <div className="flex items-center gap-3 mb-6">
              <Radar className="text-orange-400" />
              <h2 className="text-3xl font-black">Threat Level System</h2>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
              {["Low", "Medium", "High", "Critical"].map((level) => (
                <button
                  key={level}
                  onClick={() => {
                    setRisk(level);
                    notify("Threat changed to " + level);
                  }}
                  className={`py-3 rounded-2xl border ${
                    risk === level ? "bg-orange-500 border-orange-500" : "border-white/10 bg-black/30"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>

            <div className="bg-black/40 border border-white/10 rounded-3xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <Activity className="text-orange-400" />
                <h3 className="text-2xl font-bold">Risk Level: {risk}</h3>
              </div>
              <p className="text-gray-300">{riskData[risk]}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 px-4 md:px-8 py-16">
        <div className="grid md:grid-cols-4 gap-6">
          {[
            { icon: <Shield />, title: "Smart Protection", text: "AI-powered safety detection." },
            { icon: <MapPinned />, title: "Exact GPS Map", text: "Shows real user location." },
            { icon: <Siren />, title: "Alarm SOS", text: "Plays emergency alarm sound." },
            { icon: <Bot />, title: "AI Assistant", text: "Emergency guidance support." },
          ].map((item, index) => (
            <motion.div
              key={index}
              whileHover={{ y: -10, scale: 1.03 }}
              onClick={() => item.title === "AI Assistant" && setAssistantOpen(true)}
              className="bg-white/5 border border-white/10 rounded-3xl p-7 hover:bg-orange-500/10 transition cursor-pointer"
            >
              <div className="text-orange-400 mb-5">{item.icon}</div>
              <h3 className="text-xl md:text-2xl font-bold mb-3">{item.title}</h3>
              <p className="text-gray-400">{item.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="relative z-10 px-4 md:px-8 py-16">
        <div className="bg-white/5 border border-white/10 rounded-3xl p-5 md:p-8">
          <div className="flex items-center gap-3 mb-6">
            <Map className="text-orange-400" />
            <h2 className="text-2xl md:text-3xl font-black">Exact Live Safety Map</h2>
          </div>

          <p className="text-gray-300 mb-4">{locationText}</p>

          <div className="h-[300px] md:h-[420px] rounded-3xl overflow-hidden border border-orange-500/30">
            <MapContainer center={userPosition} zoom={15} className="h-full w-full">
              <RecenterMap position={userPosition} />
              <TileLayer attribution="OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <Marker position={userPosition} icon={userIcon}>
                <Popup>Your exact live location</Popup>
              </Marker>
              <Circle center={userPosition} radius={500} pathOptions={{ color: "orange", fillColor: "orange", fillOpacity: 0.15 }}>
                <Popup>Your safety radius</Popup>
              </Circle>
              <Circle center={[userPosition[0] + 0.004, userPosition[1] + 0.004]} radius={500} pathOptions={{ color: "red", fillColor: "red", fillOpacity: 0.2 }}>
                <Popup>Possible Risk Zone</Popup>
              </Circle>
              <Circle center={[userPosition[0] - 0.004, userPosition[1] - 0.004]} radius={450} pathOptions={{ color: "green", fillColor: "green", fillOpacity: 0.2 }}>
                <Popup>Nearest Safe Zone</Popup>
              </Circle>
            </MapContainer>
          </div>
        </div>
      </section>

      <section className="relative z-10 px-4 md:px-8 py-16">
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 md:p-10">
          <div className="flex gap-3 items-center mb-5">
            <Mic className={voiceActive ? "text-green-400" : "text-orange-400"} />
            <h2 className="text-2xl md:text-3xl font-black">Multilingual Voice AI Emergency Detection</h2>
          </div>

          <p className="text-gray-300 mb-6">
            Try saying: <b>help</b>, <b>bachao</b>, <b>madad</b>, <b>వాచवा</b>, <b>SOS</b>.
          </p>

          <button onClick={startVoiceAI} className="px-7 py-4 bg-orange-500 rounded-full font-bold">
            {voiceActive ? "Listening..." : "Start Listening"}
          </button>

          <div className="mt-6 bg-black/40 border border-white/10 rounded-3xl p-5 text-gray-300">
            <p>Detected Voice: {lastWords}</p>
            <p className="mt-2">Current Location: {locationText}</p>
          </div>
        </div>
      </section>

      {policeMessage && (
        <section className="relative z-10 px-4 md:px-8 py-10">
          <div className="bg-red-950/40 border border-red-500/40 rounded-3xl p-6 md:p-10">
            <h2 className="text-3xl font-black text-red-300 mb-4">Police Rescue Alert Message</h2>
            <pre className="whitespace-pre-wrap text-gray-200">{policeMessage}</pre>
          </div>
        </section>
      )}

      <button
        onClick={() => setAssistantOpen(true)}
        className="fixed bottom-5 right-5 z-40 w-14 h-14 md:w-16 md:h-16 rounded-full bg-orange-500 shadow-lg shadow-orange-500/40 flex items-center justify-center animate-pulse"
      >
        <MessageCircle />
      </button>

      <AnimatePresence>
        {assistantOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center px-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="bg-zinc-950 border border-orange-500/30 rounded-3xl p-8 max-w-md w-full relative"
            >
              <button onClick={() => setAssistantOpen(false)} className="absolute top-5 right-5 text-gray-400 hover:text-white">
                <X />
              </button>

              <h2 className="text-3xl font-black text-orange-400 mb-4">Astra AI Assistant</h2>
              <p className="text-gray-300 mb-5">
                Stay calm. Move toward a public area. Keep phone ready. Say “help”
                to trigger emergency mode.
              </p>

              <button onClick={activateSOS} className="mt-4 w-full py-3 bg-orange-500 rounded-full font-bold">
                Activate SOS
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {emergencyOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[80] bg-red-950/95 flex items-center justify-center text-center px-6"
          >
            <motion.div animate={{ scale: [1, 1.06, 1] }} transition={{ repeat: Infinity, duration: 1 }}>
              <AlertTriangle className="mx-auto text-red-300 mb-6" size={80} />
              <h1 className="text-4xl md:text-7xl font-black">EMERGENCY MODE ACTIVATED</h1>
              <p className="mt-6 text-red-100 text-lg">
                Alarm started • Profile attached • Exact location fetched
              </p>
              <button onClick={() => setEmergencyOpen(false)} className="mt-10 px-8 py-4 bg-white text-red-700 rounded-full font-black">
                Close Emergency Screen
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="relative z-10 text-center py-10 border-t border-white/10 text-gray-500">
        Astra — Built for Slõka Hackathon
      </footer>
    </div>
  );
}

export default App;