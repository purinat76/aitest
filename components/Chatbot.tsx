import React, { useState, useRef, useEffect, useMemo } from 'react';
import { GoogleGenAI, Chat } from '@google/genai';
import { ChatMessage, DataRecord } from '../types';
import { BotIcon, UserIcon, SendIcon } from './icons';

interface ChatbotProps {
    records: DataRecord[];
}

export const Chatbot: React.FC<ChatbotProps> = ({ records }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    
    const chatRef = useRef<Chat | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const verifiedRecords = useMemo(() => records.filter(r => r.verified), [records]);

    useEffect(() => {
        try {
            if (!import.meta.env.VITE_GEMINI_API_KEY) {
                throw new Error("VITE_GEMINI_API_KEY environment variable not set.");
            }
            
            const context = verifiedRecords.map(r => `Question: ${r.question}\nAnswer: ${r.answer}`).join('\n\n');
            
            const systemInstruction = `You are an intelligent assistant for a data platform. Your task is to answer user questions based *only* on the verified information provided below in the context. Do not use any external knowledge or make assumptions. If the user's question cannot be answered from the provided context, you must clearly state that you do not have that specific information in the verified records.\n\n--- VERIFIED CONTEXT ---\n${context.length > 0 ? context : 'No verified records available.'}\n--- END OF CONTEXT ---`;

            const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
            chatRef.current = ai.chats.create({
                model: 'gemini-2.5-flash',
                config: {
                    systemInstruction: systemInstruction,
                }
            });
        } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to initialize Gemini AI.");
            console.error(e);
        }
    }, [verifiedRecords]);
    
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage: ChatMessage = { role: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);
        setError(null);

        try {
            if (!chatRef.current) {
                throw new Error("Chat is not initialized. Please check your API key and network connection.");
            }
            const response = await chatRef.current.sendMessage({ message: input });
            const modelMessage: ChatMessage = { role: 'model', text: response.text };
            setMessages(prev => [...prev, modelMessage]);
        } catch (e) {
            const errorMessage = "Sorry, I encountered an error while getting a response. Please try again later.";
            setError(errorMessage);
            setMessages(prev => [...prev, { role: 'model', text: errorMessage }]);
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full bg-gray-900 text-white">
            <div className="flex-1 p-4 md:p-6 overflow-y-auto custom-scrollbar">
                <div className="max-w-3xl mx-auto space-y-6">
                    {messages.length === 0 && (
                        <div className="p-4 bg-gray-800 border border-gray-700 rounded-lg text-center text-gray-400">
                            <p className="font-semibold text-white mb-2">Welcome to the AI Assistant!</p>
                            <p>I can only answer questions based on the <strong className="text-green-400">verified</strong> records in the dashboard.</p>
                        </div>
                    )}
                    {messages.map((msg, index) => (
                        <div key={index} className={`flex items-start gap-4 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                           {msg.role === 'model' && <div className="p-2 bg-indigo-600 rounded-full"><BotIcon className="w-6 h-6"/></div>}
                            <div className={`rounded-xl p-4 max-w-lg ${msg.role === 'user' ? 'bg-blue-600' : 'bg-gray-700'}`}>
                                <p className="whitespace-pre-wrap">{msg.text}</p>
                            </div>
                           {msg.role === 'user' && <div className="p-2 bg-gray-600 rounded-full"><UserIcon className="w-6 h-6"/></div>}
                        </div>
                    ))}
                    {isLoading && (
                         <div className="flex items-start gap-4">
                             <div className="p-2 bg-indigo-600 rounded-full"><BotIcon className="w-6 h-6"/></div>
                             <div className="rounded-xl p-4 bg-gray-700">
                                 <div className="flex items-center space-x-2">
                                     <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                                     <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse delay-75"></div>
                                     <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse delay-150"></div>
                                 </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </div>
            <div className="border-t border-gray-700 p-4 bg-gray-800">
                <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto flex items-center gap-4">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask a question based on verified data..."
                        className="flex-1 bg-gray-700 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                        disabled={isLoading}
                    />
                    <button type="submit" className="bg-indigo-600 p-3 rounded-lg hover:bg-indigo-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition" disabled={isLoading || !input.trim()}>
                        <SendIcon className="w-6 h-6"/>
                    </button>
                </form>
                 {error && <p className="text-red-400 text-center mt-2 text-sm max-w-3xl mx-auto">{error}</p>}
            </div>
        </div>
    );
};