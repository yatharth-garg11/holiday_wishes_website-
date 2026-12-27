import { ImageResponse } from "next/og";

export const alt =
  "Midnight Wishes — New Year's Eve 2027 Firework & Lantern Sky";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const STARS = [
  { x: 64, y: 72, r: 3, c: "#E0F2FE" },
  { x: 142, y: 128, r: 2, c: "#C084FC" },
  { x: 238, y: 54, r: 3, c: "#FDE68A" },
  { x: 355, y: 98, r: 2, c: "#7DD3FC" },
  { x: 472, y: 42, r: 2.5, c: "#F8FAFC" },
  { x: 590, y: 88, r: 2, c: "#C084FC" },
  { x: 716, y: 48, r: 3, c: "#FDE68A" },
  { x: 842, y: 112, r: 2, c: "#7DD3FC" },
  { x: 968, y: 66, r: 3, c: "#E0F2FE" },
  { x: 1094, y: 120, r: 2.5, c: "#FDE68A" },
  { x: 1148, y: 74, r: 2, c: "#C084FC" },
  { x: 96, y: 240, r: 2, c: "#7DD3FC" },
  { x: 192, y: 310, r: 2.5, c: "#FDE68A" },
  { x: 1020, y: 256, r: 2, c: "#C084FC" },
  { x: 1118, y: 320, r: 2.5, c: "#7DD3FC" },
];

const LANTERNS = [
  { x: 112, y: 250, w: 34, h: 46, top: "#FEF3C7", bot: "#F59E0B", glow: "rgba(253,230,138,0.45)" },
  { x: 215, y: 170, w: 26, h: 36, top: "#CFFAFE", bot: "#06B6D4", glow: "rgba(56,189,248,0.45)" },
  { x: 955, y: 162, w: 26, h: 36, top: "#E9D5FF", bot: "#A855F7", glow: "rgba(192,132,252,0.45)" },
  { x: 1054, y: 254, w: 34, h: 46, top: "#FECDD3", bot: "#F43F5E", glow: "rgba(251,113,133,0.42)" },
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          overflow: "hidden",
          background:
            "linear-gradient(180deg, #04030c 0%, #090622 38%, #160e42 74%, #08122f 100%)",
          fontFamily: "sans-serif",
        }}
      >
        {/* Aurora ambient washes */}
        <div
          style={{
            position: "absolute",
            top: "-120px",
            left: "200px",
            width: "800px",
            height: "420px",
            borderRadius: "999px",
            background:
              "radial-gradient(ellipse at center, rgba(45,212,191,0.34) 0%, rgba(56,189,248,0.22) 38%, rgba(168,85,247,0.16) 65%, rgba(0,0,0,0) 80%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "80px",
            left: "-120px",
            width: "620px",
            height: "360px",
            borderRadius: "999px",
            background:
              "radial-gradient(ellipse at center, rgba(168,85,247,0.32) 0%, rgba(99,102,241,0.12) 55%, rgba(0,0,0,0) 80%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "60px",
            right: "-100px",
            width: "620px",
            height: "360px",
            borderRadius: "999px",
            background:
              "radial-gradient(ellipse at center, rgba(56,189,248,0.3) 0%, rgba(245,208,118,0.14) 55%, rgba(0,0,0,0) 80%)",
          }}
        />

        {/* Twinkling stars */}
        {STARS.map((s, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${s.x}px`,
              top: `${s.y}px`,
              width: `${s.r * 2}px`,
              height: `${s.r * 2}px`,
              borderRadius: "999px",
              background: s.c,
              boxShadow: `0 0 12px ${s.c}`,
            }}
          />
        ))}

        {/* Golden hanging lights cord SVG */}
        <svg
          width="1200"
          height="90"
          viewBox="0 0 1200 90"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <path
            d="M0 8 Q200 60 400 10 Q600 44 800 10 Q1000 60 1200 8"
            fill="none"
            stroke="#F5D076"
            strokeOpacity="0.5"
            strokeWidth="2"
          />
          {[70, 150, 230, 315, 480, 600, 720, 885, 970, 1050, 1130].map((cx, i) => {
            const cy =
              cx < 400 ? 48 : cx < 800 ? 34 : 48;
            return (
              <g key={i}>
                <circle cx={cx} cy={cy} r="14" fill="#FDE68A" fillOpacity="0.22" />
                <circle cx={cx} cy={cy} r="4.5" fill="#FFFBEB" />
              </g>
            );
          })}
        </svg>

        {/* Glowing flanking lanterns */}
        {LANTERNS.map((l, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${l.x}px`,
              top: `${l.y}px`,
              width: `${l.w}px`,
              height: `${l.h}px`,
              borderRadius: "18px 18px 10px 10px",
              background: `linear-gradient(180deg, ${l.top} 0%, ${l.bot} 100%)`,
              boxShadow: `0 0 36px ${l.glow}`,
              border: "1px solid rgba(255,255,255,0.4)",
            }}
          />
        ))}

        {/* Centered Brand Content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            marginTop: "-42px",
          }}
        >
          {/* Logo Mark */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "76px",
              height: "76px",
              borderRadius: "999px",
              border: "2px solid rgba(192,132,252,0.7)",
              background: "rgba(124,58,237,0.18)",
              boxShadow: "0 0 32px rgba(56,189,248,0.35)",
              marginBottom: "22px",
            }}
          >
            <svg width="48" height="48" viewBox="0 0 40 40" fill="none">
              <path
                d="M23.5 10.5C18.5 11.4 15 15.8 15.4 20.9C15.8 25.9 19.9 29.8 25 29.8C26.4 29.8 27.8 29.5 29 28.9C26.8 31.3 23.6 32.8 20.1 32.8C13.4 32.8 8 27.4 8 20.7C8 14 13.4 8.6 20.1 8.6C21.3 8.6 22.4 8.8 23.5 9.1V10.5Z"
                fill="#7DD3FC"
              />
              <path
                d="M27.5 7.5L28.6 11.4L32.5 12.5L28.6 13.6L27.5 17.5L26.4 13.6L22.5 12.5L26.4 11.4L27.5 7.5Z"
                fill="#FEF3C7"
              />
            </svg>
          </div>

          {/* 2026 -> 2027 pill */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "8px 22px",
              borderRadius: "999px",
              border: "1px solid rgba(253,230,138,0.45)",
              background: "rgba(12,9,38,0.8)",
              fontSize: "18px",
              fontWeight: 700,
              letterSpacing: "4px",
              color: "#FDE68A",
              marginBottom: "20px",
            }}
          >
            <span>FAREWELL 2026</span>
            <span style={{ color: "#7DD3FC" }}>→</span>
            <span>WELCOME 2027</span>
          </div>

          {/* Title */}
          <div
            style={{
              display: "flex",
              fontSize: "74px",
              fontWeight: 800,
              letterSpacing: "-1.5px",
              color: "#F8F6FF",
              lineHeight: 1.06,
            }}
          >
            Midnight Wishes
          </div>

          {/* Tagline */}
          <div
            style={{
              display: "flex",
              marginTop: "14px",
              fontSize: "28px",
              fontWeight: 500,
              color: "#BAE6FD",
            }}
          >
            Fill your sky with sealed New Year lantern wishes
          </div>

          {/* IST Unlock Pill */}
          <div
            style={{
              display: "flex",
              marginTop: "24px",
              padding: "9px 22px",
              borderRadius: "999px",
              border: "1px solid rgba(56,189,248,0.42)",
              background: "rgba(8,16,48,0.75)",
              fontSize: "18px",
              fontWeight: 600,
              color: "#E0F2FE",
            }}
          >
            Unlocks January 1, 2027 · 12:00 AM IST (UTC+5:30)
          </div>
        </div>

        {/* Snow-capped city skyline along bottom */}
        <svg
          width="1200"
          height="130"
          viewBox="0 0 1200 130"
          style={{ position: "absolute", bottom: 0, left: 0 }}
        >
          <path
            d="M0 130V84H56V62H112V80H168V48H224V76H290V58H352V82H416V52H480V78H542V60H574V36L600 12L626 36V60H658V78H720V52H784V82H848V58H910V76H976V48H1032V80H1088V62H1144V84H1200V130Z"
            fill="#09071f"
          />
          <circle cx="600" cy="54" r="10" fill="#FEF3C7" stroke="#A855F7" strokeWidth="2" />
          <line x1="0" y1="126" x2="1200" y2="126" stroke="#38BDF8" strokeOpacity="0.6" strokeWidth="2.5" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
