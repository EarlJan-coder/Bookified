import React from 'react';

const LoadingOverlay = () => {
    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-[20px] p-10 max-w-lg w-[90%] flex flex-col items-center text-center shadow-lg">
                <div className="mb-8">
                    <svg
                        className="animate-spin"
                        width="48"
                        height="48"
                        viewBox="0 0 48 48"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <circle
                            cx="24"
                            cy="24"
                            r="20"
                            stroke="#663820"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeDasharray="90 100"
                        />
                    </svg>
                </div>
                <h2 className="text-[28px] font-bold text-[#212A3B] mb-6 font-serif leading-tight">
                    Synthesizing Your Book
                </h2>
                <p className="text-[#8B8B8B] text-lg leading-relaxed font-medium">
                    Please wait while we process your PDF and<br />
                    prepare your interactive literary experience.
                </p>
            </div>
        </div>
    );
};

export default LoadingOverlay;
