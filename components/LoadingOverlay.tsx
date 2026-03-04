import React from 'react';

const LoadingOverlay = () => {
    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm">
            <div className="loading-wrapper">
                <div className="loading-animation">
                    {/* Add a simple SVG or CSS loader if needed, but using existing classes */}
                </div>
                <div className="mt-4 text-center">
                    <h2 className="loading-title">Synthesizing...</h2>
                    <p className="loading-progress-status text-muted-foreground">Preparing your literary experience</p>
                </div>
            </div>
        </div>
    );
};

export default LoadingOverlay;
