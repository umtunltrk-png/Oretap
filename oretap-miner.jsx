import React, { useState, useEffect, useRef, useCallback } from "react";
import { Pickaxe, Zap, Wallet, Clock, TrendingUp, X, Check, Loader2, Flame, Gem, Battery } from "lucide-react";

// ---------------------------------------------------------------------------
// SABİTLER
// ---------------------------------------------------------------------------
const CLAIM_INTERVAL_MS = 60 * 60 * 1000; // 1 saat
const TAP_ENERGY_COST = 1;
const MAX_ENERGY_BASE = 1000;
const ENERGY_REGEN_PER_SEC = 0.5;

const BOOSTS = [
  {
    id: "drill_mk1",
    name: "Çelik Matkap",
    desc: "Tıklama gücünü +1 artırır",
    icon: Pickaxe,
    priceUSDT: 0.99,
    effect: { type: "tapPower", value: 1 },
    color: "#FF8A3D",
  },
  {
    id: "drill_mk2",
    name: "Tungsten Matkap",
    desc: "Tıklama gücünü +5 artırır",
    icon: Pickaxe,
    priceUSDT: 3.99,
    effect: { type: "tapPower", value: 5 },
    color: "#FF8A3D",
  },
  {
    id: "energy_cell",
    name: "Enerji Hücresi",
    desc: "Maksimum enerjiyi +500 artırır",
    icon: Battery,
    priceUSDT: 1.99,
    effect: { type: "maxEnergy", value: 500 },
    color: "#3DE0FF",
  },
  {
    id: "hourly_x2",
    name: "Saatlik Çıkarım x2",
    desc: "Saatlik claim ödülünü 2 katına çıkarır (kalıcı)",
    icon: TrendingUp,
    priceUSDT: 4.99,
    effect: { type: "claimMultiplier", value: 2 },
    color: "#FFD23D",
  },
  {
    id: "turbo_regen",
    name: "Turbo Rejenerasyon",
    desc: "Enerji yenilenme hızını 2 katına çıkarır",
    icon: Flame,
    priceUSDT: 2.99,
    effect: { type: "regenMultiplier", value: 2 },
    color: "#FF5757",
  },
  {
    id: "rare_core",
    name: "Nadir Çekirdek",
    desc: "Tüm kazanımlara +%25 bonus verir",
    icon: Gem,
    priceUSDT: 9.99,
    effect: { type: "globalBonus", value: 0.25 },
    color: "#B47CFF",
  },
];

const fmt = (n) =>
  n >= 1_000_000 ? (n / 1_000_000).toFixed(2) + "M" : n >= 1000 ? (n / 1000).toFixed(2) + "K" : Math.floor(n).toLocaleString("tr-TR");

const fmtClock = (ms) => {
  if (ms <= 0) return "00:00:00";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
};

// ---------------------------------------------------------------------------
// ALT BİLEŞENLER
// ---------------------------------------------------------------------------

function Toast({ message, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2200);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div
      style={{
        position: "absolute",
        top: 14,
        left: "50%",
        transform: "translateX(-50%)",
        background: "#161210",
        border: "1px solid #3DE0FF44",
        color: "#F5E6D3",
        padding: "10px 18px",
        borderRadius: 10,
        fontSize: 13,
        fontFamily: "'JetBrains Mono', monospace",
        zIndex: 50,
        boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
        whiteSpace: "nowrap",
        animation: "slideDown 0.3s ease",
      }}
    >
      {message}
    </div>
  );
}

function TapParticle({ x, y, value }) {
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        color: "#FF8A3D",
        fontFamily: "'JetBrains Mono', monospace",
        fontWeight: 700,
        fontSize: 18,
        pointerEvents: "none",
        animation: "floatUp 0.9s ease-out forwards",
        textShadow: "0 0 12px rgba(255,138,61,0.8)",
        zIndex: 30,
      }}
    >
      +{value}
    </div>
  );
}

function HexCore({ onTap, energy, maxEnergy, tapPower }) {
  const [particles, setParticles] = useState([]);
  const [pulse, setPulse] = useState(false);
  const idRef = useRef(0);

  const handleTap = (e) => {
    if (energy < TAP_ENERGY_COST) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.touches ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = e.touches ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    const id = idRef.current++;
    setParticles((p) => [...p, { id, x, y, value: tapPower }]);
    setTimeout(() => setParticles((p) => p.filter((pt) => pt.id !== id)), 900);
    setPulse(true);
    setTimeout(() => setPulse(false), 120);
    onTap();
  };

  const pct = Math.max(0, Math.min(1, energy / maxEnergy));

  return (
    <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div
        onMouseDown={handleTap}
        onTouchStart={handleTap}
        style={{
          position: "relative",
          width: 230,
          height: 230,
          cursor: "pointer",
          userSelect: "none",
          touchAction: "manipulation",
          transform: pulse ? "scale(0.94)" : "scale(1)",
          transition: "transform 0.12s cubic-bezier(.34,1.56,.64,1)",
        }}
      >
        <svg viewBox="0 0 200 200" width="230" height="230" style={{ position: "absolute", inset: 0, filter: pulse ? "drop-shadow(0 0 38px #FF8A3D88)" : "drop-shadow(0 0 18px #FF8A3D44)", transition: "filter 0.15s" }}>
          <defs>
            <linearGradient id="hexFill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2A2018" />
              <stop offset="55%" stopColor="#1A1410" />
              <stop offset="100%" stopColor="#100D0A" />
            </linearGradient>
            <linearGradient id="hexEdge" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FF8A3D" />
              <stop offset="100%" stopColor="#B4522A" />
            </linearGradient>
          </defs>
          <polygon points="100,6 175,50 175,150 100,194 25,150 25,50" fill="url(#hexFill)" stroke="url(#hexEdge)" strokeWidth="3" />
          <polygon points="100,30 154,62 154,138 100,170 46,138 46,62" fill="none" stroke="#FF8A3D33" strokeWidth="1" />
          <g transform="translate(100,100)">
            <Pickaxe x={-26} y={-26} size={52} color="#FF8A3D" strokeWidth={1.6} />
          </g>
        </svg>
        {particles.map((p) => (
          <TapParticle key={p.id} x={p.x} y={p.y} value={p.value} />
        ))}
      </div>

      <div style={{ width: 230, marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontFamily: "'JetBrains Mono', monospace", color: "#8A8378", marginBottom: 6 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <Zap size={12} color="#3DE0FF" /> ENERJİ
          </span>
          <span style={{ color: "#3DE0FF" }}>{Math.floor(energy)}/{maxEnergy}</span>
        </div>
        <div style={{ height: 8, borderRadius: 5, background: "#1A1714", overflow: "hidden", border: "1px solid #2A2620" }}>
          <div
            style={{
              height: "100%",
              width: `${pct * 100}%`,
              background: "linear-gradient(90deg, #3DE0FF, #6BEBFF)",
              transition: "width 0.3s ease",
              boxShadow: "0 0 10px #3DE0FF88",
            }}
          />
        </div>
      </div>
    </div>
  );
}

function ClaimPanel({ nextClaimAt, claimAmount, onClaim, now }) {
  const remaining = nextClaimAt - now;
  const ready = remaining <= 0;
  return (
    <div
      style={{
        background: "linear-gradient(160deg, #1A1410 0%, #14110D 100%)",
        border: `1px solid ${ready ? "#FFD23D55" : "#2A2620"}`,
        borderRadius: 18,
        padding: "16px 18px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        boxShadow: ready ? "0 0 24px rgba(255,210,61,0.12)" : "none",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: 12,
            background: "#0B0D10",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "1px solid #2A2620",
          }}
        >
          <Clock size={20} color={ready ? "#FFD23D" : "#8A8378"} />
        </div>
        <div>
          <div style={{ fontSize: 11, color: "#8A8378", fontFamily: "'JetBrains Mono', monospace", letterSpacing: 0.5 }}>SAATLİK ÇIKARIM</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#F5E6D3", fontFamily: "'JetBrains Mono', monospace" }}>
            {ready ? `+${fmt(claimAmount)} hazır` : fmtClock(remaining)}
          </div>
        </div>
      </div>
      <button
        onClick={onClaim}
        disabled={!ready}
        style={{
          padding: "10px 18px",
          borderRadius: 12,
          border: "none",
          fontFamily: "'Space Grotesk', sans-serif",
          fontWeight: 700,
          fontSize: 13.5,
          cursor: ready ? "pointer" : "default",
          background: ready ? "linear-gradient(135deg,#FFD23D,#FF8A3D)" : "#211D18",
          color: ready ? "#1A1208" : "#6B655A",
          transition: "transform 0.12s",
          boxShadow: ready ? "0 4px 16px rgba(255,159,61,0.35)" : "none",
        }}
        onMouseDown={(e) => ready && (e.currentTarget.style.transform = "scale(0.95)")}
        onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
      >
        {ready ? "Talep Et" : "Bekleniyor"}
      </button>
    </div>
  );
}

function WalletSection({ wallet, onConnect, onDisconnect, connecting }) {
  return (
    <div
      style={{
        background: "linear-gradient(160deg, #11161C 0%, #0D1116 100%)",
        border: `1px solid ${wallet ? "#3DE0FF44" : "#212B33"}`,
        borderRadius: 18,
        padding: "16px 18px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: "#0B0D10",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid #1E2832",
            }}
          >
            <Wallet size={19} color={wallet ? "#3DE0FF" : "#5A6470"} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: "#6B7480", fontFamily: "'JetBrains Mono', monospace", letterSpacing: 0.5 }}>TON CÜZDAN</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#F5E6D3", fontFamily: "'JetBrains Mono', monospace" }}>
              {wallet ? `${wallet.slice(0, 4)}...${wallet.slice(-4)}` : "Bağlı değil"}
            </div>
          </div>
        </div>
        {wallet ? (
          <button
            onClick={onDisconnect}
            style={{
              padding: "8px 14px",
              borderRadius: 10,
              border: "1px solid #3DE0FF33",
              background: "transparent",
              color: "#3DE0FF",
              fontSize: 12.5,
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Bağlantıyı Kes
          </button>
        ) : (
          <button
            onClick={onConnect}
            disabled={connecting}
            style={{
              padding: "9px 16px",
              borderRadius: 10,
              border: "none",
              background: "linear-gradient(135deg,#3DE0FF,#2BA8D9)",
              color: "#06181E",
              fontSize: 12.5,
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 700,
              cursor: connecting ? "default" : "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            {connecting ? (
              <>
                <Loader2 size={13} className="spin" /> Bağlanıyor
              </>
            ) : (
              "TON Connect"
            )}
          </button>
        )}
      </div>
      {!wallet && (
        <div style={{ fontSize: 11.5, color: "#5A6470", marginTop: 10, fontFamily: "'JetBrains Mono', monospace", lineHeight: 1.5 }}>
          Boost satın almak için TON cüzdanınızı bağlayın. Ödemeler USDT (TON ağı) ile yapılır.
        </div>
      )}
    </div>
  );
}

function BoostCard({ boost, owned, level, onBuy, walletConnected }) {
  const Icon = boost.icon;
  return (
    <div
      style={{
        background: "#14110D",
        border: "1px solid #2A2620",
        borderRadius: 16,
        padding: 14,
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: `${boost.color}1A`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon size={19} color={boost.color} />
        </div>
        {level > 0 && (
          <span
            style={{
              fontSize: 10,
              fontFamily: "'JetBrains Mono', monospace",
              color: boost.color,
              border: `1px solid ${boost.color}55`,
              borderRadius: 6,
              padding: "2px 6px",
            }}
          >
            Lv.{level}
          </span>
        )}
      </div>
      <div>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: "#F5E6D3", fontFamily: "'Space Grotesk', sans-serif" }}>{boost.name}</div>
        <div style={{ fontSize: 11.5, color: "#8A8378", marginTop: 2, lineHeight: 1.4 }}>{boost.desc}</div>
      </div>
      <button
        onClick={() => onBuy(boost)}
        style={{
          marginTop: "auto",
          padding: "9px 0",
          borderRadius: 10,
          border: "none",
          background: "linear-gradient(135deg,#26C281,#1E9E69)",
          color: "#06241A",
          fontWeight: 700,
          fontSize: 13,
          fontFamily: "'Space Grotesk', sans-serif",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
        }}
      >
        {boost.priceUSDT} USDT
      </button>
    </div>
  );
}

function PaymentModal({ boost, status, onClose }) {
  // status: 'confirm' | 'processing' | 'success'
  const Icon = boost.icon;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "rgba(5,6,8,0.78)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        padding: 20,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 320,
          background: "#14110D",
          border: "1px solid #2A2620",
          borderRadius: 20,
          padding: 22,
          position: "relative",
          boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
        }}
      >
        {status !== "processing" && (
          <button
            onClick={onClose}
            style={{ position: "absolute", top: 14, right: 14, background: "none", border: "none", color: "#6B655A", cursor: "pointer" }}
          >
            <X size={18} />
          </button>
        )}

        {status === "confirm" && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: `${boost.color}1A`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon size={18} color={boost.color} />
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#F5E6D3", fontFamily: "'Space Grotesk', sans-serif" }}>{boost.name}</div>
            </div>
            <div style={{ background: "#0B0D10", borderRadius: 12, padding: 14, marginBottom: 16, border: "1px solid #211D18" }}>
              <Row label="Tutar" value={`${boost.priceUSDT} USDT`} />
              <Row label="Ağ" value="TON" />
              <Row label="Tahmini gas" value="~0.01 TON" />
            </div>
            <div style={{ fontSize: 11, color: "#5A5448", marginBottom: 16, lineHeight: 1.5, fontFamily: "'JetBrains Mono', monospace" }}>
              Bu bir demo işlemdir. Gerçek bir blok zinciri transferi gerçekleşmeyecektir.
            </div>
            <button
              onClick={() => onClose("processing")}
              style={{
                width: "100%",
                padding: "12px 0",
                borderRadius: 12,
                border: "none",
                background: "linear-gradient(135deg,#3DE0FF,#2BA8D9)",
                color: "#06181E",
                fontWeight: 700,
                fontSize: 14,
                fontFamily: "'Space Grotesk', sans-serif",
                cursor: "pointer",
              }}
            >
              Cüzdanda Onayla
            </button>
          </>
        )}

        {status === "processing" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "20px 0" }}>
            <Loader2 size={36} color="#3DE0FF" className="spin" />
            <div style={{ marginTop: 16, fontSize: 13.5, color: "#F5E6D3", fontFamily: "'JetBrains Mono', monospace" }}>İşlem onaylanıyor...</div>
            <div style={{ marginTop: 4, fontSize: 11, color: "#6B655A", fontFamily: "'JetBrains Mono', monospace" }}>TON ağı doğrulaması simüle ediliyor</div>
          </div>
        )}

        {status === "success" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 0" }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: "50%",
                background: "#26C28122",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              <Check size={28} color="#26C281" />
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#F5E6D3", fontFamily: "'Space Grotesk', sans-serif" }}>Satın alma tamamlandı</div>
            <div style={{ fontSize: 12, color: "#8A8378", marginTop: 4, textAlign: "center", fontFamily: "'JetBrains Mono', monospace" }}>
              {boost.name} hesabınıza eklendi
            </div>
            <button
              onClick={() => onClose("done")}
              style={{
                marginTop: 18,
                width: "100%",
                padding: "11px 0",
                borderRadius: 12,
                border: "1px solid #2A2620",
                background: "transparent",
                color: "#F5E6D3",
                fontWeight: 600,
                fontSize: 13.5,
                fontFamily: "'Space Grotesk', sans-serif",
                cursor: "pointer",
              }}
            >
              Kapat
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", fontSize: 12.5, fontFamily: "'JetBrains Mono', monospace" }}>
      <span style={{ color: "#6B655A" }}>{label}</span>
      <span style={{ color: "#F5E6D3" }}>{value}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ANA UYGULAMA
// ---------------------------------------------------------------------------
export default function App() {
  const [balance, setBalance] = useState(1240);
  const [energy, setEnergy] = useState(MAX_ENERGY_BASE);
  const [maxEnergy, setMaxEnergy] = useState(MAX_ENERGY_BASE);
  const [tapPower, setTapPower] = useState(1);
  const [regenMult, setRegenMult] = useState(1);
  const [claimMult, setClaimMult] = useState(1);
  const [globalBonus, setGlobalBonus] = useState(0);
  const [boostLevels, setBoostLevels] = useState({});
  const [nextClaimAt, setNextClaimAt] = useState(Date.now() + 12 * 60 * 1000);
  const [now, setNow] = useState(Date.now());
  const [wallet, setWallet] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [toast, setToast] = useState(null);
  const [tab, setTab] = useState("mine");
  const [paymentBoost, setPaymentBoost] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(null);

  const baseClaimAmount = 500;
  const claimAmount = Math.round(baseClaimAmount * claimMult * (1 + globalBonus));
  const effectiveTapPower = Math.round(tapPower * (1 + globalBonus) * 10) / 10;

  // Saat döngüsü
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Enerji yenilenmesi
  useEffect(() => {
    const t = setInterval(() => {
      setEnergy((e) => Math.min(maxEnergy, e + ENERGY_REGEN_PER_SEC * regenMult));
    }, 1000);
    return () => clearInterval(t);
  }, [maxEnergy, regenMult]);

  const showToast = useCallback((msg) => setToast(msg), []);

  const handleTap = useCallback(() => {
    setEnergy((e) => Math.max(0, e - TAP_ENERGY_COST));
    setBalance((b) => b + effectiveTapPower);
  }, [effectiveTapPower]);

  const handleClaim = () => {
    if (nextClaimAt - now > 0) return;
    setBalance((b) => b + claimAmount);
    setNextClaimAt(Date.now() + CLAIM_INTERVAL_MS);
    showToast(`+${fmt(claimAmount)} kazıldı`);
  };

  const connectWallet = () => {
    setConnecting(true);
    setTimeout(() => {
      const fake = "UQ" + Array.from({ length: 30 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
      setWallet(fake);
      setConnecting(false);
      showToast("Cüzdan bağlandı");
    }, 1400);
  };

  const disconnectWallet = () => {
    setWallet(null);
    showToast("Cüzdan bağlantısı kesildi");
  };

  const requestBuy = (boost) => {
    if (!wallet) {
      showToast("Önce cüzdanınızı bağlayın");
      setTab("wallet");
      return;
    }
    setPaymentBoost(boost);
    setPaymentStatus("confirm");
  };

  const handleModalAction = (next) => {
    if (next === "processing") {
      setPaymentStatus("processing");
      setTimeout(() => {
        applyBoost(paymentBoost);
        setPaymentStatus("success");
      }, 1800);
    } else if (next === "done") {
      setPaymentBoost(null);
      setPaymentStatus(null);
    } else {
      setPaymentBoost(null);
      setPaymentStatus(null);
    }
  };

  const applyBoost = (boost) => {
    setBoostLevels((lv) => ({ ...lv, [boost.id]: (lv[boost.id] || 0) + 1 }));
    const { type, value } = boost.effect;
    if (type === "tapPower") setTapPower((v) => v + value);
    if (type === "maxEnergy") setMaxEnergy((v) => v + value);
    if (type === "claimMultiplier") setClaimMult((v) => v * value);
    if (type === "regenMultiplier") setRegenMult((v) => v * value);
    if (type === "globalBonus") setGlobalBonus((v) => v + value);
  };

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 420,
        minHeight: 720,
        margin: "0 auto",
        background: "#0B0D10",
        borderRadius: 28,
        overflow: "hidden",
        position: "relative",
        fontFamily: "'Space Grotesk', sans-serif",
        boxShadow: "0 0 0 1px #1A1714, 0 30px 80px rgba(0,0,0,0.5)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap');
        * { box-sizing: border-box; }
        @keyframes floatUp { 0% { opacity: 1; transform: translateY(0); } 100% { opacity: 0; transform: translateY(-50px); } }
        @keyframes slideDown { 0% { opacity: 0; transform: translate(-50%,-10px); } 100% { opacity: 1; transform: translate(-50%,0); } }
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        ::-webkit-scrollbar { width: 0px; }
        button:focus-visible { outline: 2px solid #3DE0FF; outline-offset: 2px; }
      `}</style>

      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
      {paymentBoost && <PaymentModal boost={paymentBoost} status={paymentStatus} onClose={handleModalAction} />}

      {/* Üst bar */}
      <div style={{ padding: "18px 20px 12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: "linear-gradient(135deg,#FF8A3D,#B4522A)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Pickaxe size={16} color="#0B0D10" />
          </div>
          <span style={{ color: "#F5E6D3", fontWeight: 700, fontSize: 15, letterSpacing: 0.2 }}>OreTap</span>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 6,
            background: "#14110D",
            border: "1px solid #2A2620",
            borderRadius: 12,
            padding: "7px 12px",
          }}
        >
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 16, color: "#FFD23D" }}>{fmt(balance)}</span>
          <span style={{ fontSize: 10.5, color: "#8A8378", fontFamily: "'JetBrains Mono', monospace" }}>ORE</span>
        </div>
      </div>

      {/* İçerik */}
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 20px 100px" }}>
        {tab === "mine" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, paddingTop: 10 }}>
            <HexCore onTap={handleTap} energy={energy} maxEnergy={maxEnergy} tapPower={effectiveTapPower} />
            <div style={{ width: "100%" }}>
              <ClaimPanel nextClaimAt={nextClaimAt} claimAmount={claimAmount} onClaim={handleClaim} now={now} />
            </div>
            <div style={{ width: "100%", display: "flex", gap: 10 }}>
              <MiniStat label="Tıklama gücü" value={`+${fmt(effectiveTapPower)}`} color="#FF8A3D" />
              <MiniStat label="Saatlik çarpan" value={`x${claimMult}`} color="#FFD23D" />
            </div>
          </div>
        )}

        {tab === "boost" && (
          <div style={{ paddingTop: 14 }}>
            <SectionTitle title="Boost Mağazası" subtitle="USDT (TON ağı) ile satın alınır" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 14 }}>
              {BOOSTS.map((b) => (
                <BoostCard key={b.id} boost={b} level={boostLevels[b.id] || 0} owned={!!boostLevels[b.id]} onBuy={requestBuy} walletConnected={!!wallet} />
              ))}
            </div>
          </div>
        )}

        {tab === "wallet" && (
          <div style={{ paddingTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>
            <SectionTitle title="Cüzdan" subtitle="TON Connect ile bağlanın" />
            <WalletSection wallet={wallet} onConnect={connectWallet} onDisconnect={disconnectWallet} connecting={connecting} />
            {wallet && (
              <div style={{ background: "#14110D", border: "1px solid #2A2620", borderRadius: 16, padding: 16 }}>
                <div style={{ fontSize: 11, color: "#6B655A", fontFamily: "'JetBrains Mono', monospace", marginBottom: 10, letterSpacing: 0.5 }}>İŞLEM GEÇMİŞİ</div>
                {Object.keys(boostLevels).length === 0 ? (
                  <div style={{ fontSize: 12.5, color: "#5A5448" }}>Henüz işlem yok</div>
                ) : (
                  Object.entries(boostLevels).map(([id, lv]) => {
                    const b = BOOSTS.find((x) => x.id === id);
                    return (
                      <div key={id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 12.5, fontFamily: "'JetBrains Mono', monospace", borderTop: "1px solid #1E1B16" }}>
                        <span style={{ color: "#C9C2B5" }}>{b.name} x{lv}</span>
                        <span style={{ color: "#26C281" }}>-{(b.priceUSDT * lv).toFixed(2)} USDT</span>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Alt nav */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          display: "flex",
          background: "#0F1114",
          borderTop: "1px solid #1E1B16",
          padding: "10px 14px 14px",
        }}
      >
        <NavBtn active={tab === "mine"} icon={Pickaxe} label="Kazı" onClick={() => setTab("mine")} />
        <NavBtn active={tab === "boost"} icon={Zap} label="Boost" onClick={() => setTab("boost")} />
        <NavBtn active={tab === "wallet"} icon={Wallet} label="Cüzdan" onClick={() => setTab("wallet")} />
      </div>
    </div>
  );
}

function SectionTitle({ title, subtitle }) {
  return (
    <div>
      <div style={{ fontSize: 18, fontWeight: 700, color: "#F5E6D3" }}>{title}</div>
      <div style={{ fontSize: 12, color: "#6B655A", marginTop: 2, fontFamily: "'JetBrains Mono', monospace" }}>{subtitle}</div>
    </div>
  );
}

function MiniStat({ label, value, color }) {
  return (
    <div style={{ flex: 1, background: "#14110D", border: "1px solid #2A2620", borderRadius: 14, padding: "12px 14px" }}>
      <div style={{ fontSize: 10.5, color: "#6B655A", fontFamily: "'JetBrains Mono', monospace", letterSpacing: 0.4 }}>{label.toUpperCase()}</div>
      <div style={{ fontSize: 17, fontWeight: 700, color, fontFamily: "'JetBrains Mono', monospace", marginTop: 3 }}>{value}</div>
    </div>
  );
}

function NavBtn({ active, icon: Icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1,
        background: "none",
        border: "none",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        padding: "6px 0",
        cursor: "pointer",
        color: active ? "#FF8A3D" : "#5A5448",
        transition: "color 0.15s",
      }}
    >
      <Icon size={20} strokeWidth={active ? 2.3 : 1.8} />
      <span style={{ fontSize: 10.5, fontWeight: active ? 700 : 500, fontFamily: "'Space Grotesk', sans-serif" }}>{label}</span>
    </button>
  );
}
