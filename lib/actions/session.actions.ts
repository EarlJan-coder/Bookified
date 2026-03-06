'use server'

import {EndSessionResult, StartSessionResult} from "@/types";
import {connectToDatabase} from "@/database/mongoose";
import VoiceSession from "@/database/models/voice-session.model";
import {getCurrentBillingPeriodStart} from "@/lib/subscription-constants";

export const startVoiceSession = async (clerkId:string, bookId:string): Promise<StartSessionResult> => {
    try {
        await connectToDatabase();


        const session = await VoiceSession.create({
            clerkId,
            bookId,
            startedAt: new Date(),
            billingPeriodStart: getCurrentBillingPeriodStart(),
            durationSeconds: 0
        });

        return{
            success: true,
            sessionId: session._id.toString(),
            //maxDurationMinutes: check.maxDurationMinutes,
        }
    }catch (e) {
        console.error('Error starting Voice Session', e);
        return{
            success: false,
            error: 'Failed to start Voice Session!',
        }
    }
}

export const endVoiceSession = async (sessionId: string, durationSeconds: number): Promise<EndSessionResult> => {
    try {
        await connectToDatabase();

        const session = await VoiceSession.findByIdAndUpdate(sessionId, {
            endedAt: new Date(),
            durationSeconds
        });

        if (!session) {
            return {
                success: false,
                error: 'Voice Session not found!'
            }
        }

        return {
            success: true
        }
    } catch (e) {
        console.error('Error ending Voice Session', e);
        return {
            success: false,
            error: 'Failed to end Voice Session!'
        }
    }
}