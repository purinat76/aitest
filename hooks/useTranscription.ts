
import { useState, useRef, useCallback } from 'react';
// FIX: Removed LiveSession from import as it's not exported from @google/genai.
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';

// Audio encoding/decoding functions
function encode(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

// FIX: Added a local interface for LiveSession to maintain type safety.
interface LiveSession {
    sendRealtimeInput(input: { audio?: Blob; activityStart?: object; activityEnd?: object; audio_stream_end?: boolean }): void;
    close(): void;
}

const useTranscription = (onTranscriptUpdate: (transcript: string) => void, options?: { language?: string; preferBrowserSpeechAPI?: boolean }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const currentTranscriptionRef = useRef<string>('');
    const recognitionRef = useRef<any | null>(null);

    const start = useCallback(async () => {
        if (isRecording) return;
        setIsRecording(true);
        setError(null);
        currentTranscriptionRef.current = '';

        try {
            // If browser SpeechRecognition is preferred and available, use it because it supports language selection (e.g., "th-TH")
            if (options?.preferBrowserSpeechAPI) {
                const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
                if (SpeechRecognition) {
                    recognitionRef.current = new SpeechRecognition();
                    recognitionRef.current.lang = options?.language || 'th-TH';
                    recognitionRef.current.interimResults = true;
                    recognitionRef.current.continuous = true;

                    recognitionRef.current.onresult = (event: any) => {
                        let interim = '';
                        let final = '';
                        for (let i = event.resultIndex; i < event.results.length; ++i) {
                            const transcript = event.results[i][0].transcript;
                            if (event.results[i].isFinal) final += transcript;
                            else interim += transcript;
                        }
                        currentTranscriptionRef.current = final + interim;
                        onTranscriptUpdate(currentTranscriptionRef.current);
                    };

                    recognitionRef.current.onerror = (e: any) => {
                        console.error('SpeechRecognition error', e);
                        setError('Browser speech recognition failed — check microphone or language settings.');
                        setIsRecording(false);
                    };

                    recognitionRef.current.start();
                    return; // using browser speech API — skip Live API
                }
            }
            if (!import.meta.env.VITE_GEMINI_API_KEY) {
                throw new Error("VITE_GEMINI_API_KEY environment variable not set.");
            }
            const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });

            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            // FIX: Cast window to `any` to allow access to the vendor-prefixed `webkitAudioContext` for broader browser compatibility.
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            
            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        mediaStreamSourceRef.current = audioContextRef.current!.createMediaStreamSource(stream);
                        processorRef.current = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        
                        processorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            try {
                                const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);

                                // Convert Float32 [-1, 1] to 16-bit PCM
                                const int16 = new Int16Array(inputData.length);
                                for (let i = 0; i < inputData.length; i++) {
                                    const s = Math.max(-1, Math.min(1, inputData[i]));
                                    // scale to signed 16-bit PCM
                                    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
                                }

                                const uint8 = new Uint8Array(int16.buffer);

                                const pcmBlob: Blob = {
                                    // send as base64-encoded string for the SDK
                                    data: encode(uint8),
                                    // use the actual audio context sample rate so the Live API can resample reliably
                                    mimeType: `audio/pcm;rate=${audioContextRef.current!.sampleRate}`,
                                };

                                if (sessionPromiseRef.current) {
                                    sessionPromiseRef.current.then((session) => {
                                        // the JS SDK expects `audio` for realtime audio input
                                        session.sendRealtimeInput({ audio: pcmBlob });
                                    }).catch(err => console.error('Send realtime input error', err));
                                }
                            } catch (err) {
                                console.error('Failed to process audio frame', err);
                            }
                        };

                        mediaStreamSourceRef.current.connect(processorRef.current);
                        processorRef.current.connect(audioContextRef.current.destination);
                    },
                    onmessage: (message: LiveServerMessage) => {
                        if (message.serverContent?.inputTranscription) {
                            const text = message.serverContent.inputTranscription.text;
                            currentTranscriptionRef.current += text;
                            onTranscriptUpdate(currentTranscriptionRef.current);
                        }
                        if (message.serverContent?.turnComplete) {
                            // Can add logic here if needed when a turn completes
                        }
                    },
                    // FIX: Use the more specific `ErrorEvent` type for the error callback parameter.
                    onerror: (e: ErrorEvent) => {
                        console.error('Live session error:', e);
                        setError('An error occurred with the transcription service.');
                        stop();
                    },
                    onclose: () => {
                        // Session closed
                    },
                },
                config: {
                    // FIX: Per API guidelines, `responseModalities` must be set for Live API connections.
                    responseModalities: [Modality.AUDIO],
                    inputAudioTranscription: {},
                },
            });

        } catch (err) {
            console.error("Failed to start transcription:", err);
            setError("Could not access microphone. Please grant permission and try again.");
            setIsRecording(false);
        }
    }, [isRecording, onTranscriptUpdate]);

    const stop = useCallback(() => {
        if (!isRecording) return;
        
        if(sessionPromiseRef.current) {
            sessionPromiseRef.current.then(session => session.close());
            sessionPromiseRef.current = null;
        }

        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }

        if (processorRef.current) {
            processorRef.current.disconnect();
            processorRef.current = null;
        }

        if (mediaStreamSourceRef.current) {
            mediaStreamSourceRef.current.disconnect();
            mediaStreamSourceRef.current = null;
        }

        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
        // Stop browser SpeechRecognition if it was used
        if (recognitionRef.current) {
            try {
                recognitionRef.current.onresult = null;
                recognitionRef.current.onerror = null;
                recognitionRef.current.stop();
            } catch (e) {
                // ignore
            }
            recognitionRef.current = null;
        }
        
        setIsRecording(false);
    }, [isRecording]);

    return { isRecording, start, stop, error };
};

export default useTranscription;
