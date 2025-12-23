'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import mermaid from 'mermaid';
import { getDiagrams, createDiagram, updateDiagram, deleteDiagram } from '@/lib/storage/diagram-storage-service';
import { diagramTemplates } from '@/lib/mermaid-templates';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { generateMermaidDiagramFlow, fixMermaidDiagramFlow } from '@/ai/flows';
import { useSupabase } from '@/lib/supabase/provider';
import { useToast } from '@/hooks/use-toast';
import {
  LayoutTemplate,
  Save,
  FolderOpen,
  Download,
  Sparkles,
  Wand2,
  Play,
  RefreshCw,
  Box,
  Diamond,
  Circle,
  ArrowRight,
  Grid,
  Copy,
  ZoomIn,
  ZoomOut,
  Minimize2,
  Maximize2,
  AlertCircle,
  X,
  Search,
  Heart,
  Code,
  Edit,
  Trash2,
  Loader2,
} from 'lucide-react';
import { Diagram } from '@/lib/types';
import { useTheme } from '@/hooks/use-theme';

interface DiagramEditorProps {
  isDarkMode?: boolean;
}

const DiagramEditor = ({ isDarkMode: propIsDarkMode }: DiagramEditorProps = {}) => {
  const { user } = useSupabase();
  const { toast } = useToast();
  const { isDark: hookIsDark } = useTheme();
  const [code, setCode] = useState('graph TD\n  A[Start] --> B[End]');
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [isFullScreen, setIsFullScreen] = useState(false);
  // Use prop if provided, otherwise use hook value
  const isDarkMode = propIsDarkMode !== undefined ? propIsDarkMode : hookIsDark;
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [templateSearch, setTemplateSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [isLoadDrawerOpen, setIsLoadDrawerOpen] = useState(false);
  const [isSaveDrawerOpen, setIsSaveDrawerOpen] = useState(false);
  const [savedDiagrams, setSavedDiagrams] = useState<Diagram[]>([]);
  const [currentDiagram, setCurrentDiagram] = useState<Diagram | null>(null);
  const [newDiagramName, setNewDiagramName] = useState('');
  const [editingDiagram, setEditingDiagram] = useState<Diagram | null>(null);
  const [diagramToDelete, setDiagramToDelete] = useState<Diagram | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const outputRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: isDarkMode ? 'dark' : 'default',
      themeVariables: {
        primaryColor: '#6366f1',
        primaryTextColor: '#fff',
        primaryBorderColor: '#4f46e5',
        lineColor: '#a5b4fc',
        secondaryColor: '#818cf8',
        tertiaryColor: '#c7d2fe',
      },
    });
  }, [isDarkMode]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullScreen) setIsFullScreen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isFullScreen]);

  useEffect(() => {
    if (user) {
      loadSavedDiagrams();
    }
  }, [user]);

  const loadSavedDiagrams = async () => {
    if (!user) return;
    try {
      const diagrams = await getDiagrams(user.id);
      setSavedDiagrams(diagrams);
    } catch (error) {
      console.error('Error loading diagrams:', error);
      toast({
        title: 'Error',
        description: 'Failed to load saved diagrams',
        variant: 'destructive',
      });
    }
  };

  const handleSaveDiagram = async () => {
    if (!user || !newDiagramName.trim()) return;
    setIsSaving(true);
    try {
      const diagramData = {
        name: newDiagramName,
        code,
        userId: user.id,
        category: 'General', // Default category
      };
      if (currentDiagram) {
        await updateDiagram(currentDiagram.id, diagramData);
        toast({ title: 'Success', description: 'Diagram updated successfully' });
      } else {
        const newDiagram = await createDiagram(user.id, diagramData);
        // Note: createDiagram returns string (id), not the object.
        // We need to fetch it or construct it.
        // For now, let's reload.
        toast({ title: 'Success', description: 'Diagram saved successfully' });
      }
      await loadSavedDiagrams();
      setIsSaveDrawerOpen(false);
      setNewDiagramName('');
    } catch (error) {
      console.error('Error saving diagram:', error);
      toast({
        title: 'Error',
        description: 'Failed to save diagram',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadDiagram = (diagram: Diagram) => {
    setCode(diagram.code);
    setCurrentDiagram(diagram);
    setIsLoadDrawerOpen(false);
    toast({ title: 'Success', description: `Loaded "${diagram.name}"` });
  };

  const handleRenameDiagram = async () => {
    if (!editingDiagram || !newDiagramName.trim()) return;
    try {
      await updateDiagram(editingDiagram.id, { name: newDiagramName });
      await loadSavedDiagrams();
      setEditingDiagram(null);
      setNewDiagramName('');
      toast({ title: 'Success', description: 'Diagram renamed successfully' });
    } catch (error) {
      console.error('Error renaming diagram:', error);
      toast({
        title: 'Error',
        description: 'Failed to rename diagram',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteDiagram = async () => {
    if (!diagramToDelete) return;
    setIsDeleting(true);
    try {
      await deleteDiagram(diagramToDelete.id);
      await loadSavedDiagrams();
      if (currentDiagram?.id === diagramToDelete.id) {
        setCurrentDiagram(null);
      }
      setDiagramToDelete(null);
      toast({ title: 'Success', description: 'Diagram deleted successfully' });
    } catch (error) {
      console.error('Error deleting diagram:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete diagram',
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const renderDiagram = async () => {
    if (outputRef.current) {
      try {
        outputRef.current.innerHTML = '';
        const { svg } = await mermaid.render(`mermaid-${Date.now()}`, code);
        outputRef.current.innerHTML = svg;
        setError(null);
      } catch (e: any) {
        console.error("Mermaid Render Error", e);
        // Only set error if it's a parse error to avoid flashing during typing
        if (e.message && e.message.includes('Parse error')) {
          setError("Syntax Error: " + e.message.split('\n')[0]);
        }
      }
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(renderDiagram, 500);
    return () => clearTimeout(timeoutId);
  }, [code]);

  const handleGenerate = async (mode: 'new' | 'refine' = 'new') => {
    if (!prompt.trim() && mode === 'new') return;
    if (!user) {
      toast({
        title: 'Error',
        description: 'You must be logged in to use AI features.',
        variant: 'destructive',
      });
      return;
    }
    setIsGenerating(true);

    try {
      let generatedCode;
      if (mode === 'new') {
        generatedCode = await generateMermaidDiagramFlow(prompt, user.id);
      } else {
        generatedCode = await fixMermaidDiagramFlow({
          code,
          instruction: prompt || "Optimize layout and fix any syntax errors."
        }, user.id);
      }

      if (generatedCode) {
        setCode(generatedCode);
      } else {
        throw new Error("AI returned empty code.");
      }

      if (mode === 'new') setPrompt('');
    } catch (err) {
      console.error(err);
      setError("AI Generation Failed");
      toast({
        title: 'AI Error',
        description: 'The AI failed to generate the diagram. Please try a different prompt.',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const insertSnippet = (snippet: string) => {
    if (editorRef.current) {
      const start = editorRef.current.selectionStart;
      const end = editorRef.current.selectionEnd;
      const text = editorRef.current.value;
      const before = text.substring(0, start);
      const after = text.substring(end, text.length);
      const newText = before + snippet + after;
      setCode(newText);

      // Restore focus
      setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.focus();
          editorRef.current.selectionStart = start + snippet.length;
          editorRef.current.selectionEnd = start + snippet.length;
        }
      }, 0);
    }
  };

  const handleDownload = () => {
    const svg = outputRef.current?.querySelector('svg');
    if (svg) {
      const svgData = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `strategy-map-${Date.now()}.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites(prev => prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]);
  };

  const loadTemplate = (template: any) => {
    setCode(template.code);
    setIsTemplateModalOpen(false);
  };

  const filteredTemplates = useMemo(() => {
    return diagramTemplates.filter(t => {
      const matchesSearch = t.name.toLowerCase().includes(templateSearch.toLowerCase()) ||
        t.description.toLowerCase().includes(templateSearch.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || t.category === selectedCategory || (selectedCategory === 'Favorites' && favorites.includes(t.id));
      return matchesSearch && matchesCategory;
    });
  }, [templateSearch, selectedCategory, favorites]);

  return (
    <div className={`w-full h-screen flex gap-4 p-4 ${isDarkMode ? 'bg-black text-white' : 'bg-white text-black'}`}>
      {/* Left Pane: Editor & Controls */}
      <div className="w-1/3 flex flex-col gap-4 min-w-[350px]">
        {/* File Controls */}
        <div className={`p-3 rounded-xl border flex items-center justify-between ${isDarkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center gap-2">
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsTemplateModalOpen(true)}
              className="p-2 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-black/10 dark:hover:bg-white/10"
              title="Load template"
            >
              <LayoutTemplate size={16} />
            </button>
            <button
              onClick={() => {
                setNewDiagramName(currentDiagram?.name || '');
                setIsSaveDrawerOpen(true);
              }}
              className="p-2 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-black/10 dark:hover:bg-white/10"
              title="Save diagram"
            >
              <Save size={16} />
            </button>
            <button
              onClick={() => setIsLoadDrawerOpen(true)}
              className="p-2 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-black/10 dark:hover:bg-white/10"
              title="Load diagram"
            >
              <FolderOpen size={16} />
            </button>
            <button
              onClick={handleDownload}
              className="p-2 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-black/10 dark:hover:bg-white/10"
              title="Download as SVG"
            >
              <Download size={16} />
            </button>
          </div>
        </div>

        {/* AI Prompter */}
        <div className={`p-4 rounded-xl border flex flex-col gap-3 ${isDarkMode ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-indigo-500">
              <Sparkles size={16} /> AI Architect
            </div>
            {code.length > 0 && (
              <button
                onClick={() => handleGenerate('refine')}
                disabled={isGenerating}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1"
              >
                <Wand2 size={12} /> Refine
              </button>
            )}
          </div>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your trading workflow, strategy, or mental model..."
            className={`w-full h-20 p-3 rounded-lg text-sm resize-none outline-none border ${isDarkMode ? 'bg-zinc-900 border-zinc-700 focus:border-indigo-500 placeholder:text-zinc-600' : 'bg-white border-slate-200 focus:border-indigo-500 placeholder:text-slate-400'}`}
          />
          <button
            onClick={() => handleGenerate('new')}
            disabled={isGenerating || !prompt}
            className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-600/20"
          >
            {isGenerating ? <RefreshCw className="animate-spin" size={14} /> : <Play size={14} />}
            Generate New Diagram
          </button>
        </div>

        {/* Quick Syntax Toolbar */}
        <div className={`px-2 py-1.5 rounded-t-xl border-x border-t flex items-center gap-1 overflow-x-auto no-scrollbar ${isDarkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-slate-100 border-slate-200'}`}>
          {[
            { label: 'Node', code: 'A[Label]', icon: Box },
            { label: 'Decision', code: 'B{Check?}', icon: Diamond },
            { label: 'Circle', code: 'C((End))', icon: Circle },
            { label: 'Arrow', code: ' --> ', icon: ArrowRight },
            { label: 'Dotted', code: ' -.-> ', icon: ArrowRight, className: 'border-dashed border-b' },
            { label: 'Group', code: '\nsubgraph Name\n  A --> B\nend\n', icon: Grid },
          ].map((item, i) => (
            <button
              key={i}
              onClick={() => insertSnippet(item.code)}
              title={`Insert ${item.label}`}
              className={`p-1.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-zinc-500 ${item.className || ''}`}
            >
              <item.icon size={14} />
            </button>
          ))}
          <div className="w-px h-4 bg-current opacity-20 mx-1" />
          <button onClick={() => insertSnippet('graph TD\n')} className="text-[10px] font-mono px-2 hover:bg-black/10 rounded">TD</button>
          <button onClick={() => insertSnippet('graph LR\n')} className="text-[10px] font-mono px-2 hover:bg-black/10 rounded">LR</button>
        </div>

        {/* Code Editor */}
        <div className={`flex-1 rounded-b-xl border-x border-b overflow-hidden flex flex-col relative ${isDarkMode ? 'bg-[#0c0c0e] border-zinc-800' : 'bg-white border-slate-200'}`}>
          <textarea
            ref={editorRef}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className={`flex-1 p-4 bg-transparent outline-none font-mono text-sm resize-none leading-relaxed custom-scrollbar ${isDarkMode ? 'text-zinc-300' : 'text-slate-700'}`}
            spellCheck={false}
            placeholder="Mermaid syntax goes here..."
          />
          <button
            onClick={() => navigator.clipboard.writeText(code)}
            className="absolute top-2 right-2 p-1.5 rounded bg-black/10 hover:bg-black/20 text-zinc-500"
          >
            <Copy size={12} />
          </button>
        </div>
      </div>

      {/* Right Pane: Preview */}
      <div
        className={`
          transition-all duration-300
          ${isFullScreen
            ? 'fixed inset-0 z-50 p-6 flex flex-col'
            : 'flex-1 rounded-xl border relative flex flex-col'
          }
          ${isDarkMode ? 'bg-[#0c0c0e] border-zinc-800' : 'bg-white border-slate-200 shadow-sm'}
        `}
      >
        <div className={`absolute top-4 right-4 z-10 flex gap-2 ${isFullScreen ? 'bg-black/20 p-2 rounded-xl backdrop-blur-md' : ''}`}>
          <button onClick={() => setScale(s => Math.min(s + 0.1, 2))} className={`p-2 rounded-lg backdrop-blur-sm border ${isDarkMode ? 'bg-black/20 border-white/10 hover:bg-white/10' : 'bg-white/50 border-slate-200 hover:bg-white'}`}>
            <ZoomIn size={16} />
          </button>
          <button onClick={() => setScale(s => Math.max(s - 0.1, 0.5))} className={`p-2 rounded-lg backdrop-blur-sm border ${isDarkMode ? 'bg-black/20 border-white/10 hover:bg-white/10' : 'bg-white/50 border-slate-200 hover:bg-white'}`}>
            <ZoomOut size={16} />
          </button>
          <div className={`w-px h-8 mx-1 ${isDarkMode ? 'bg-white/10' : 'bg-slate-300'}`} />
          <button
            onClick={() => setIsFullScreen(!isFullScreen)}
            className={`p-2 rounded-lg backdrop-blur-sm border ${isDarkMode ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30 hover:bg-indigo-500/30' : 'bg-indigo-50 text-indigo-600 border-indigo-200 hover:bg-indigo-100'}`}
          >
            {isFullScreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>

        {error && (
          <div className="absolute top-4 left-4 z-10 px-3 py-1.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-bold flex items-center gap-2">
            <AlertCircle size={12} />
            <span>{error}</span>
            <button onClick={() => handleGenerate('refine')} className="underline ml-2">Fix with AI</button>
          </div>
        )}

        <div className="flex-1 overflow-auto flex items-center justify-center p-8 bg-[radial-gradient(#88888822_1px,transparent_1px)] [background-size:20px_20px] custom-scrollbar">
          <div
            ref={outputRef}
            className="transition-transform duration-200 origin-center"
            style={{ transform: `scale(${scale})` }}
          />
        </div>

        {isFullScreen && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs opacity-50 font-medium pointer-events-none">
            Press Esc to exit full screen
          </div>
        )}
      </div>

      {/* --- Templates Modal --- */}
      {isTemplateModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setIsTemplateModalOpen(false)}
        >
          <div
            className={`w-full max-w-5xl h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden ${isDarkMode ? 'bg-[#09090b] border border-[#27272a]' : 'bg-white'}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={`px-6 py-4 border-b shrink-0 flex items-center justify-between ${isDarkMode ? 'border-[#27272a]' : 'border-slate-100'}`}>
              <div>
                <h2 className="text-lg font-bold">Template Library</h2>
                <p className={`text-xs ${isDarkMode ? 'text-zinc-500' : 'text-slate-500'}`}>Select a starting point for your strategy map.</p>
              </div>
              <button onClick={() => setIsTemplateModalOpen(false)} className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'hover:bg-zinc-800 text-zinc-400' : 'hover:bg-slate-100 text-slate-500'}`}>
                <X size={20} />
              </button>
            </div>

            {/* Modal Toolbar */}
            <div className={`px-6 py-3 border-b shrink-0 flex gap-4 overflow-x-auto ${isDarkMode ? 'border-[#27272a] bg-[#121215]' : 'border-slate-100 bg-slate-50'}`}>
              <div className="relative flex-1 max-w-xs">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  placeholder="Search templates..."
                  className={`w-full pl-9 pr-4 py-2 rounded-lg text-sm outline-none border ${isDarkMode ? 'bg-zinc-900 border-zinc-700 focus:border-indigo-500' : 'bg-white border-slate-200 focus:border-indigo-500'}`}
                />
              </div>
              <div className="flex gap-1">
                {['All', 'Favorites', 'Flow', 'Mindmap', 'Sequence', 'Routine'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${selectedCategory === cat
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : isDarkMode ? 'border-zinc-800 bg-zinc-900 text-zinc-500 hover:text-zinc-300' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-100'
                      }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Template Grid */}
            <div className="flex-1 overflow-y-auto p-6 bg-[radial-gradient(#88888811_1px,transparent_1px)] [background-size:20px_20px]">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTemplates.map(template => (
                  <div
                    key={template.id}
                    onClick={() => loadTemplate(template)}
                    className={`group relative p-5 rounded-xl border cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg flex flex-col gap-3 ${isDarkMode ? 'bg-zinc-900 border-zinc-800 hover:border-indigo-500/50' : 'bg-white border-slate-200 hover:border-indigo-300'}`}
                  >
                    <div className="flex justify-between items-start">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${isDarkMode ? 'bg-zinc-800 text-zinc-400' : 'bg-slate-100 text-slate-500'}`}>
                        {template.category}
                      </span>
                      <button
                        onClick={(e) => toggleFavorite(template.id, e)}
                        className={`p-1.5 rounded-full transition-colors hover:bg-rose-500/10 ${favorites.includes(template.id) ? 'text-rose-500' : 'text-zinc-600'}`}
                      >
                        <Heart size={16} fill={favorites.includes(template.id) ? "currentColor" : "none"} />
                      </button>
                    </div>

                    <div>
                      <h3 className="font-bold text-base mb-1 group-hover:text-indigo-500 transition-colors">{template.name}</h3>
                      <p className={`text-xs line-clamp-2 ${isDarkMode ? 'text-zinc-500' : 'text-slate-500'}`}>
                        {template.description}
                      </p>
                    </div>

                    <div className={`mt-auto pt-3 border-t text-xs font-mono opacity-50 flex items-center gap-1 ${isDarkMode ? 'border-zinc-800' : 'border-slate-100'}`}>
                      <Code size={12} /> {template.code.length} chars
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save Diagram Drawer */}
      <Drawer open={isSaveDrawerOpen} onOpenChange={setIsSaveDrawerOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{currentDiagram ? 'Update Diagram' : 'Save New Diagram'}</DrawerTitle>
          </DrawerHeader>
          <div className="p-4 space-y-4">
            <Input
              value={newDiagramName}
              onChange={(e) => setNewDiagramName(e.target.value)}
              placeholder="Diagram name..."
              className="w-full"
            />
            <Button onClick={handleSaveDiagram} disabled={!newDiagramName.trim() || isSaving} className="w-full">
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {currentDiagram ? 'Update' : 'Save'}
            </Button>
          </div>
          <DrawerClose asChild>
            <Button variant="outline" className="m-4">Cancel</Button>
          </DrawerClose>
        </DrawerContent>
      </Drawer>

      {/* Load Diagram Drawer */}
      <Drawer open={isLoadDrawerOpen} onOpenChange={setIsLoadDrawerOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Load Diagram</DrawerTitle>
          </DrawerHeader>
          <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
            {savedDiagrams.length === 0 && <p className="text-muted-foreground text-center py-8">No saved diagrams found.</p>}
            {savedDiagrams.map(diagram => (
              <div key={diagram.id} className="group flex items-center justify-between rounded-lg p-3 hover:bg-muted">
                <div className="flex-1 cursor-pointer" onClick={() => handleLoadDiagram(diagram)}>
                  {editingDiagram?.id === diagram.id ? (
                    <div className="flex items-center gap-2">
                      <Input
                        value={newDiagramName}
                        onChange={(e) => setNewDiagramName(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        autoFocus
                      />
                      <Button size="sm" onClick={(e) => { e.stopPropagation(); handleRenameDiagram(); }}>Save</Button>
                    </div>
                  ) : (
                    <>
                      <p className="font-semibold">{diagram.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Last updated {diagram.updatedAt ? formatDistanceToNow(new Date(diagram.updatedAt), { addSuffix: true }) : 'a while ago'}
                      </p>
                    </>
                  )}
                </div>
                <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setEditingDiagram(diagram); setNewDiagramName(diagram.name); }}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={(e) => { e.stopPropagation(); setDiagramToDelete(diagram); }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <DrawerClose asChild>
            <Button variant="outline" className="m-4">Close</Button>
          </DrawerClose>
        </DrawerContent>
      </Drawer>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!diagramToDelete} onOpenChange={(open) => !open && setDiagramToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the diagram "{diagramToDelete?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteDiagram} className="bg-destructive hover:bg-destructive/90" disabled={isDeleting}>
              {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default DiagramEditor;