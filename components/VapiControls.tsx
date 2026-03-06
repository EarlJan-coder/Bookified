"use client"
import React from 'react';
import {Mic, MicOff} from "lucide-react";
import useVapi from "@/hooks/useVapi";
import {IBook} from "@/types";
import Image from "next/image";
import Transcript from "@/components/Transcript";

const VapiControls = ({ book } : { book:IBook }) => {
    const { status, isActive, messages, currentMessage, currenUserMessage, duration, start, stop, clearErrors, } = useVapi(book)
    return (
        <>
            <div className="flex flex-col gap-8">
                {/* Header Card */}
                <div className="vapi-header-card">
                    {/* Left: Book cover image */}
                    <div className="vapi-cover-wrapper">
                        <div className="relative">
                            <Image
                                src={book.coverURL || '/placeholder-cover.png'}
                                alt={book.title}
                                width={120}
                                height={180}
                                className="vapi-cover-image"
                            />
                            {/* Overlapping Mic Button */}
                            <div className="vapi-mic-wrapper">
                                <button className={`vapi-mic-btn shadow-md !w-[60px] !h-[60px] z-10 ${isActive ? 'vapi-mic-btn-active' : 'vapi-mic-btn-inactive'}`} onClick={isActive ? stop : start} disabled={status === 'connecting'}>
                                    {isActive ? (
                                        <Mic className="size-6 text-[#212a3b]" />
                                    ) : (
                                        <MicOff className="size-6 text-[#212a3b]" />
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Right of cover: Book details */}
                    <div className="flex flex-col gap-3">
                        <div>
                            <h1 className="text-2xl md:text-3xl font-bold font-serif text-[#212a3b]">
                                {book.title}
                            </h1>
                            <p className="text-[#3d485e]">by {book.author}</p>
                        </div>

                        {/* Badges Row */}
                        <div className="flex flex-wrap gap-2">
                            <div className="vapi-status-indicator">
                                <span className={`vapi-status-dot vapi-status-dot-${status}`} />
                                <span className="vapi-status-text capitalize">{status}</span>
                            </div>

                            <div className="vapi-status-indicator">
                                <span className="vapi-status-text">Voice: <span className="font-bold">{book.persona || 'Daniel'}</span></span>
                            </div>

                            <div className="vapi-status-indicator">
                                <span className="vapi-status-text">0:00/15:00</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="vapi-transcript-wrapper">
                    <Transcript
                        messages={messages}
                        currentMessage={currentMessage}
                        currentUserMessage={currenUserMessage}
                    />
                </div>
            </div>
        </>
    );
};

export default VapiControls;