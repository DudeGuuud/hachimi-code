import React from "react";

interface LoadingOverlayProps {
    message?: string;
}

export function LoadingOverlay({ message = "正在召唤圆头耄耋..." }: LoadingOverlayProps) {
    return (
        <div className="loading-overlay" aria-live="polite">
            <div className="loading-content">
                <div className="loading-icon">🐾</div>
                <div className="loading-text">
                    {message}
                    <span className="loading-dots">
                        <span className="dot">.</span>
                        <span className="dot">.</span>
                        <span className="dot">.</span>
                    </span>
                </div>
            </div>
        </div>
    );
}
