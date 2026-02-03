
import React, { useState, useCallback } from 'react';
import { Story, CreationStep, Character, StoryPage } from './types';
import { parseStoryAndCharacters, generateIllustration } from './services/geminiService';
import { exportAsEPUB } from './lib/epubExport';
import Button from './components/Button';

const ILLUSTRATION_STYLES = [
  "Dreamy Watercolor",
  "Classic Pencil & Pastel",
  "Vibrant 3D Pixar-style",
  "Flat Minimalist Vector",
  "Ghibli-inspired Anime",
  "Hand-drawn Scribble"
];

const App: React.FC = () => {
  const [step, setStep] = useState<CreationStep>(CreationStep.START);
  const [rawText, setRawText] = useState('');
  const [story, setStory] = useState<Story | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState(ILLUSTRATION_STYLES[0]);

  const handleStartCreation = async () => {
    if (!rawText.trim()) return;
    setIsProcessing(true);
    try {
      const parsed = await parseStoryAndCharacters(rawText);
      const newStory: Story = {
        title: parsed.title,
        author: "AI Collaborator",
        theme: selectedStyle,
        characters: parsed.characters.map((c: any, i: number) => ({ ...c, id: `char-${i}` })),
        pages: parsed.pages.map((p: any, i: number) => ({
          ...p,
          id: `page-${i}`,
          isGenerating: false
        }))
      };
      setStory(newStory);
      setStep(CreationStep.CHARACTERS);
    } catch (error) {
      alert("Failed to parse story. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const generatePageImage = async (pageId: string) => {
    if (!story) return;
    
    setStory(prev => {
      if (!prev) return null;
      return {
        ...prev,
        pages: prev.pages.map(p => p.id === pageId ? { ...p, isGenerating: true } : p)
      };
    });

    const page = story.pages.find(p => p.id === pageId);
    if (!page) return;

    const charPrompts = story.characters.map(c => c.visualPrompt);
    const imageUrl = await generateIllustration(page.illustrationPrompt, charPrompts, story.theme);

    setStory(prev => {
      if (!prev) return null;
      return {
        ...prev,
        pages: prev.pages.map(p => p.id === pageId ? { ...p, imageUrl: imageUrl || p.imageUrl, isGenerating: false } : p)
      };
    });
  };

  const generateAllImages = async () => {
    if (!story) return;
    for (const page of story.pages) {
      if (!page.imageUrl) {
        await generatePageImage(page.id);
      }
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-amber-100 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white text-2xl">📚</div>
          <h1 className="text-2xl font-bold text-indigo-900 font-serif">StoryWeaver</h1>
        </div>
        
        {story && (
          <div className="flex gap-2">
             <Button variant="ghost" onClick={() => setStep(CreationStep.START)}>New Story</Button>
             <Button variant="secondary" onClick={() => exportAsEPUB(story)}>Export EPUB</Button>
          </div>
        )}
      </header>

      <main className="max-w-4xl mx-auto px-6 pt-10">
        {step === CreationStep.START && (
          <div className="bg-white p-8 rounded-3xl shadow-xl border border-amber-50">
            <h2 className="text-3xl font-bold text-indigo-900 mb-6 font-serif">Write your masterpiece...</h2>
            <textarea
              className="w-full h-64 p-4 border-2 border-amber-100 rounded-2xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all text-lg"
              placeholder="Once upon a time, there was a small squirrel named Nutty who lived in a giant oak tree..."
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
            />
            
            <div className="mt-6">
              <label className="block text-sm font-semibold text-gray-600 mb-2 uppercase tracking-wider">Illustration Style</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {ILLUSTRATION_STYLES.map(style => (
                  <button
                    key={style}
                    onClick={() => setSelectedStyle(style)}
                    className={`px-4 py-2 rounded-xl text-sm transition-all border-2 ${
                      selectedStyle === style 
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-bold' 
                        : 'border-gray-100 bg-gray-50 text-gray-600 hover:border-amber-200'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <Button 
                onClick={handleStartCreation} 
                isLoading={isProcessing} 
                className="w-full md:w-auto"
              >
                Assemble Story Board
              </Button>
            </div>
          </div>
        )}

        {step === CreationStep.CHARACTERS && story && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center">
              <h2 className="text-4xl font-bold text-indigo-900 font-serif mb-2">{story.title}</h2>
              <p className="text-gray-500">Meet your main characters. These descriptions ensure they look consistent throughout the book.</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {story.characters.map((char) => (
                <div key={char.id} className="bg-white p-6 rounded-2xl shadow-sm border border-amber-50 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center text-3xl">👤</div>
                    <h3 className="text-xl font-bold text-indigo-800">{char.name}</h3>
                  </div>
                  <p className="text-sm text-gray-500 italic mb-2">Internal Prompt: {char.visualPrompt}</p>
                  <p className="text-gray-700">{char.description}</p>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-8 border-t border-amber-100">
              <Button variant="ghost" onClick={() => setStep(CreationStep.START)}>Back</Button>
              <Button onClick={() => setStep(CreationStep.STORY_BOARD)}>Next: Build Pages</Button>
            </div>
          </div>
        )}

        {step === CreationStep.STORY_BOARD && story && (
          <div className="space-y-8 animate-in fade-in duration-500">
             <div className="flex justify-between items-end">
              <div>
                <h2 className="text-3xl font-bold text-indigo-900 font-serif">Story Board</h2>
                <p className="text-gray-500">Review the pages and generate illustrations for each scene.</p>
              </div>
              <Button variant="secondary" onClick={generateAllImages}>Generate All Images</Button>
            </div>

            <div className="grid gap-8">
              {story.pages.map((page, idx) => (
                <div key={page.id} className="bg-white rounded-3xl overflow-hidden shadow-sm border border-amber-50 flex flex-col md:flex-row h-full">
                  <div className="md:w-1/2 aspect-[4/3] bg-amber-50 relative flex items-center justify-center border-b md:border-b-0 md:border-r border-amber-100 group">
                    {page.imageUrl ? (
                      <img src={page.imageUrl} alt={`Illustration for page ${idx + 1}`} className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-center p-6">
                        {page.isGenerating ? (
                          <div className="flex flex-col items-center gap-3">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
                            <span className="text-indigo-600 font-medium animate-pulse">Painting scene...</span>
                          </div>
                        ) : (
                          <>
                            <p className="text-amber-300 text-6xl mb-4">🎨</p>
                            <Button variant="secondary" onClick={() => generatePageImage(page.id)}>Draw This Page</Button>
                          </>
                        )}
                      </div>
                    )}
                    {page.imageUrl && !page.isGenerating && (
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Button variant="primary" onClick={() => generatePageImage(page.id)}>Redraw Scene</Button>
                      </div>
                    )}
                  </div>
                  <div className="md:w-1/2 p-8 flex flex-col justify-between">
                    <div>
                      <span className="inline-block px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-bold mb-4 uppercase tracking-tighter">Page {idx + 1}</span>
                      <p className="text-lg leading-relaxed text-indigo-950">{page.text}</p>
                    </div>
                    <div className="mt-6 pt-6 border-t border-amber-50">
                      <p className="text-xs text-gray-400 font-mono line-clamp-2">Prompt: {page.illustrationPrompt}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-8">
              <Button variant="ghost" onClick={() => setStep(CreationStep.CHARACTERS)}>Back</Button>
              <Button onClick={() => setStep(CreationStep.PREVIEW)}>Preview Book</Button>
            </div>
          </div>
        )}

        {step === CreationStep.PREVIEW && story && (
          <div className="flex flex-col items-center gap-10 py-10 animate-in zoom-in duration-500">
            <div className="text-center max-w-lg">
               <h2 className="text-4xl font-bold text-indigo-900 font-serif mb-4">It's Ready!</h2>
               <p className="text-gray-600">Your ebook is formatted and ready for the world. You can export it as an EPUB file to read on any device.</p>
            </div>

            <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl p-4 transform rotate-1 hover:rotate-0 transition-transform duration-500 border-8 border-white ring-1 ring-amber-200">
               <div className="aspect-[3/4] bg-indigo-50 rounded-lg flex flex-col items-center justify-center p-12 text-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-amber-200 blur-3xl opacity-50 -mr-10 -mt-10"></div>
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-200 blur-3xl opacity-50 -ml-10 -mb-10"></div>
                  
                  <span className="text-6xl mb-6">✨</span>
                  <h3 className="text-4xl font-bold text-indigo-900 font-serif mb-4 leading-tight">{story.title}</h3>
                  <div className="w-16 h-1 bg-amber-400 mb-6"></div>
                  <p className="text-indigo-600 font-medium">By {story.author}</p>
                  
                  {story.pages[0]?.imageUrl && (
                    <div className="mt-10 w-full h-48 rounded-lg overflow-hidden shadow-inner ring-4 ring-white">
                       <img src={story.pages[0].imageUrl} className="w-full h-full object-cover" />
                    </div>
                  )}
               </div>
            </div>

            <div className="flex flex-col md:flex-row gap-4 w-full justify-center">
              <Button variant="ghost" onClick={() => setStep(CreationStep.STORY_BOARD)}>Go Back & Edit</Button>
              <Button onClick={() => exportAsEPUB(story)} className="py-4 px-10 text-xl">Download EPUB</Button>
            </div>
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-white/60 backdrop-blur-sm p-4 text-center text-xs text-indigo-400 border-t border-amber-50 pointer-events-none">
        Crafted with ✨ and AI for the next generation of storytellers.
      </footer>
    </div>
  );
};

export default App;
