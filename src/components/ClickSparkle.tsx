import { useEffect, useState } from "react";

type Sparkle = {
    id: number;
    x: number;
    y: number;
    color: string;
};

const COLORS = ["#f472b6", "#fef08a", "#3b82f6", "#22c55e", "#f97316"];

export function ClickSparkle() {
    const [sparkles, setSparkles] = useState<Sparkle[]>([]);

    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            const newSparkles: Sparkle[] = [];
            for (let i = 0; i < 8; i++) {
                newSparkles.push({
                    id: Date.now() + i,
                    x: e.clientX,
                    y: e.clientY,
                    color: COLORS[Math.floor(Math.random() * COLORS.length)] ?? "#f472b6",
                });
            }
            setSparkles((prev) => [...prev, ...newSparkles]);

            setTimeout(() => {
                setSparkles((prev) => prev.filter((s) => !newSparkles.includes(s)));
            }, 1000);
        };

        window.addEventListener("click", handleClick);
        return () => window.removeEventListener("click", handleClick);
    }, []);

    return (
        <div
            style={{
                position: "fixed",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
                zIndex: 9999,
                overflow: "hidden",
            }}
        >
            {sparkles.map((sparkle, i) => (
                <div
                    key={sparkle.id}
                    style={{
                        position: "absolute",
                        left: sparkle.x,
                        top: sparkle.y,
                        width: "10px",
                        height: "10px",
                        backgroundColor: sparkle.color,
                        borderRadius: "50%",
                        border: "2px solid black",
                        transform: `translate(-50%, -50%)`,
                        animation: `explode-${i % 4} 0.6s ease-out forwards`,
                    }}
                />
            ))}
            <style>
                {`
          @keyframes explode-0 {
            0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
            100% { transform: translate(-150%, -150%) scale(0); opacity: 0; }
          }
          @keyframes explode-1 {
            0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
            100% { transform: translate(50%, -150%) scale(0); opacity: 0; }
          }
          @keyframes explode-2 {
            0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
            100% { transform: translate(-150%, 50%) scale(0); opacity: 0; }
          }
          @keyframes explode-3 {
            0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
            100% { transform: translate(50%, 50%) scale(0); opacity: 0; }
          }
        `}
            </style>
        </div>
    );
}
