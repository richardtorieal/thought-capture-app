'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Mic, Lightbulb, Clock, BookOpen, HelpCircle, Loader2 } from 'lucide-react';
import { Thought, Classification } from '@/types';

const LABELS: Classification[] = ['Urgent Task', 'General Idea', 'Reference/Note', 'Question'];

export default function Home() {
  const [input, setInput] = useState('');
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [isClassifying, setIsClassifying] = useState(false);
  const worker = useRef<Worker | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Initialize Worker and Load Data
  useEffect(() => {
    worker.current = new Worker(new URL('../../public/worker.js', import.meta.url));
    
    const saved = localStorage.getItem('thoughts');
    if (saved) setThoughts(JSON.parse(saved));

    return () => {
      worker.current?.terminate();
    };
  }, []);

  // Save Data
  useEffect(() => {
    localStorage.setItem('thoughts', JSON.stringify(thoughts));
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thoughts]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim()) return;

    const newThought: Thought = {
      id: Date.now().toString(),
      text: input,
      timestamp: Date.now(),
      classification: 'Pending',
    };

    setThoughts(prev => [...prev, newThought]);
    setInput('');
    setIsClassifying(true);

    if (worker.current) {
      worker.current.postMessage({ text: input, labels: LABELS });
      worker.current.onmessage = (event) => {
        const { status, output, error } = event.data;
        if (status === 'complete') {
          setThoughts(prev => prev.map(t => 
            t.id === newThought.id 
              ? { ...t, classification: output.label as Classification, confidence: output.confidence }
              : t
          ));
          setIsClassifying(false);
        } else if (status === 'error') {
          console.error('Classification error:', error);
          setIsClassifying(false);
        }
      };
    }
  };

  const getIcon = (cls: Classification) => {
    switch (cls) {
      case 'Urgent Task': return <Clock className="w-4 h-4 text-red-500" />;
      case 'General Idea': return <Lightbulb className="w-4 h-4 text-yellow-500" />;
      case 'Reference/Note': return <BookOpen className="w-4 h-4 text-blue-500" />;
      case 'Question': return <HelpCircle className="w-4 h-4 text-purple-500" />;
      default: return <Loader2 className="w-4 h-4 animate-spin text-gray-400" />;
    }
  };

  return (
    <main className="flex flex-col h-screen max-w-md mx-auto bg-slate-50 font-sans">
      {/* Header */}
      <header className="p-6 bg-white border-b border-slate-200">
        <h1 className="text-xl font-bold text-slate-900">Thought Capture</h1>
        <p className="text-xs text-slate-500 mt-1">On-device intelligence active</p>
      </header>

      {/* Thought Stream */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-32">
        <AnimatePresence initial={false}>
          {thoughts.map((thought) => (
            <motion.div
              key={thought.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100"
            >
              <p className="text-slate-800 leading-relaxed mb-3">{thought.text}</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 bg-slate-50 px-3 py-1 rounded-full border border-slate-100">
                  {getIcon(thought.classification)}
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                    {thought.classification}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {new Date(thought.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={scrollRef} />
      </div>

      {/* Input Area */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-slate-50 via-slate-50 to-transparent">
        <div className="max-w-md mx-auto relative">
          <form onSubmit={handleSubmit} className="relative flex items-end gap-2">
            <div className="flex-1 bg-white rounded-3xl shadow-lg border border-slate-200 p-2 pl-4 flex items-end">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder="Type a thought..."
                className="w-full bg-transparent border-none focus:ring-0 text-slate-800 py-2 max-h-32 resize-none"
                rows={1}
              />
              <button 
                type="button"
                disabled
                className="p-2 text-slate-300 cursor-not-allowed mb-1"
                title="Tap-to-talk (Coming Soon)"
              >
                <Mic className="w-5 h-5" />
              </button>
            </div>
            <button
              type="submit"
              disabled={!input.trim() || isClassifying}
              className={`p-4 rounded-full shadow-lg flex items-center justify-center transition-all ${
                input.trim() ? 'bg-indigo-600 text-white active:scale-95' : 'bg-slate-200 text-slate-400'
              }`}
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
