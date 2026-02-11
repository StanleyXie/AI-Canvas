'use client';

import { useState, useRef, useEffect } from 'react';
import { csnToExcalidraw } from '@canvas/transformer';
import type { CSNDocument } from '@canvas/csn';

interface Message {
    role: 'user' | 'assistant' | 'system';
    content: string;
}

interface ChatPanelProps {
    onDiagramUpdate: (elements: any[], csn: CSNDocument) => void;
    currentContext?: CSNDocument;
}

function getMessageStyle(role: Message['role']): string {
    switch (role) {
        case 'user':
            return 'bg-blue-600 text-white';
        case 'system':
            return 'bg-red-900/30 text-red-200 border border-red-800/50';
        case 'assistant':
            return 'bg-slate-800 text-slate-200 border border-slate-700';
    }
}

export default function ChatPanel({ onDiagramUpdate, currentContext }: ChatPanelProps) {
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<Message[]>([
        { role: 'system', content: 'Welcome to Canvas! Describe a diagram to generate it.' },
    ]);
    const [isLoading, setIsLoading] = useState(false);
    const [agent, setAgent] = useState('google');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    async function handleSubmit(e: React.FormEvent): Promise<void> {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userPrompt = input;
        setInput('');
        setMessages((prev) => [...prev, { role: 'user', content: userPrompt }]);
        setIsLoading(true);

        try {
            const response = await fetch('/api/agent', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt: userPrompt,
                    context: currentContext,
                    agentName: agent,
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Failed to generate diagram');
            }

            setMessages((prev) => [...prev, {
                role: 'assistant',
                content: `Generated diagram with ${data.tokenUsage?.input} input / ${data.tokenUsage?.output} output tokens.`,
            }]);

            if (data.csn) {
                const excalidraw = csnToExcalidraw(data.csn);
                onDiagramUpdate(excalidraw.elements, data.csn);
            }
        } catch (error) {
            setMessages((prev) => [...prev, {
                role: 'system',
                content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
            }]);
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="fixed top-4 right-4 z-[1000] w-96 flex flex-col h-[calc(100vh-2rem)] pointer-events-none">
            <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-700 rounded-xl shadow-2xl flex flex-col h-full pointer-events-auto overflow-hidden">

                {/* Header */}
                <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-950/50">
                    <h2 className="text-white font-bold text-sm">AI Assistant</h2>
                    <select
                        value={agent}
                        onChange={(e) => setAgent(e.target.value)}
                        className="bg-slate-800 text-slate-300 text-xs rounded px-2 py-1 border border-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                        <option value="google">Google Gemini</option>
                        <option value="openai">OpenAI GPT-4</option>
                        <option value="claude">Claude 3.5</option>
                    </select>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map((msg, idx) => (
                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[85%] rounded-lg p-3 text-sm ${getMessageStyle(msg.role)}`}>
                                {msg.content}
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="bg-slate-800 rounded-lg p-3 text-sm text-slate-400 flex items-center gap-2">
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <form onSubmit={handleSubmit} className="p-4 border-t border-slate-700 bg-slate-950/30">
                    <div className="relative">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Describe a diagram..."
                            className="w-full bg-slate-800 text-white text-sm rounded-lg pl-3 pr-10 py-3 border border-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 placeholder-slate-500"
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={isLoading || !input.trim()}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white disabled:opacity-50 disabled:hover:text-slate-400 transition-colors"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                                <path d="M3.478 2.404a.75.75 0 0 0-.926.941l2.432 7.905H13.5a.75.75 0 0 1 0 1.5H4.984l-2.432 7.905a.75.75 0 0 0 .926.94 60.519 60.519 0 0 0 18.445-8.986.75.75 0 0 0 0-1.218A60.517 60.517 0 0 0 3.478 2.404Z" />
                            </svg>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
