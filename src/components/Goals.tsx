import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Target, Plus, TrendingUp, Calendar, CheckCircle2, 
  Trash2, X, DollarSign, Percent, BarChart, 
  Settings2, ArrowRight, ChevronLeft, Flag, 
  Brain, Shield, Activity, Sparkles, Clock, 
  TrendingDown, Info, AlertCircle, Save, ChevronDown,
  MoreVertical, Edit3, Check, Layers, Zap, Hash, Trophy, Medal, List,
  Rocket, MousePointer2, AlertTriangle, Briefcase, GraduationCap, Repeat, Flame,
  CheckSquare, Square
} from 'lucide-react';
import { Trade, Goal, GoalType, MetricType, GoalMilestone } from '../lib/types';
import { useLocalStorage } from '../hooks/useLocalStorage';

interface GoalsProps {
  trades: Trade[];
}

// --- HELPER COMPONENTS ---

// 1. Custom Dropdown (Replaces native select)
interface SelectInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; icon?: React.ElementType; description?: string }[];
}

const SelectInput: React.FC<SelectInputProps> = ({ label, value, onChange, options }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(o => o.value === value);

  return (
    <div className="relative group" ref={containerRef}>
      <label className="text-[10px] font-bold uppercase opacity-50 mb-2 block tracking-widest">{label}</label>
      
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full text-left pl-4 pr-10 py-4 rounded-xl border outline-none font-medium transition-all text-sm flex items-center justify-between relative
          ${isOpen ? 'ring-2 ring-indigo-500/20 border-indigo-500' : ''}
          bg-card border-border text-foreground hover:bg-muted shadow-sm
        `}
      >
        <div className="flex items-center gap-3">
            {selectedOption?.icon && (
                <div className="p-1.5 rounded-md bg-muted text-muted-foreground">
                    <selectedOption.icon size={16} />
                </div>
            )}
            <div className="flex flex-col text-left">
                <span className={!value ? "opacity-50" : "font-bold"}>{selectedOption?.label || "Select..."}</span>
                {selectedOption?.description && (
                    <span className="text-[10px] opacity-50 mt-0.5">{selectedOption.description}</span>
                )}
            </div>
        </div>
        <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none text-zinc-500">
          <ChevronDown size={16} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : 'rotate-0'}`} />
        </div>
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 rounded-xl border shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100 origin-top
          bg-card border-border
        ">
          <div className="max-h-64 overflow-y-auto custom-scrollbar p-1.5 space-y-0.5">
            {options.map((option) => {
              const isSelected = option.value === value;
              const Icon = option.icon;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3 py-3 rounded-lg text-sm transition-all flex items-start gap-3 group
                    ${isSelected 
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20' 
                      : 'text-foreground hover:bg-muted'
                    }
                  `}
                >
                  <div className={`mt-0.5 ${isSelected ? 'text-indigo-200' : 'opacity-40 group-hover:opacity-100 transition-opacity'}`}>
                      {Icon ? <Icon size={16} /> : <div className="w-4" />}
                  </div>
                  <div className="flex-1">
                      <div className="font-bold">{option.label}</div>
                      {option.description && (
                          <div className={`text-xs mt-0.5 ${isSelected ? 'text-indigo-100' : 'opacity-50'}`}>{option.description}</div>
                      )}
                  </div>
                  {isSelected && <Check size={16} className="mt-0.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};


// 2. Goal Card (Dashboard)
interface GoalCardProps {
  goal: Goal;
  progress: number;
  onDelete: (id: string) => void;
  onEdit: (goal: Goal) => void;
  onClick: (goal: Goal) => void;
}

const GoalCard: React.FC<GoalCardProps> = ({ goal, progress, onDelete, onEdit, onClick }) => {
    const getIcon = () => {
        switch(goal.type) {
            case 'Financial': return DollarSign;
            case 'Skill': return GraduationCap;
            case 'Process': return Repeat;
            case 'Risk': return Shield;
            default: return Target;
        }
    };
    const Icon = getIcon();

    const getTheme = () => {
        switch(goal.type) {
            case 'Financial': return 'from-emerald-500 to-teal-600 shadow-emerald-500/10';
            case 'Skill': return 'from-indigo-500 to-violet-600 shadow-indigo-500/10';
            case 'Process': return 'from-blue-500 to-cyan-600 shadow-blue-500/10';
            case 'Risk': return 'from-rose-500 to-orange-600 shadow-rose-500/10';
            default: return 'from-zinc-500 to-zinc-600';
        }
    };

    return (
        <div 
            onClick={() => onClick(goal)}
            className="group relative p-6 rounded-3xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl flex flex-col h-[280px] overflow-hidden cursor-pointer bg-card border-border shadow-sm"
        >
            {/* Background Decor */}
            <div className={`absolute -right-6 -top-6 w-32 h-32 rounded-full bg-gradient-to-br opacity-5 blur-2xl transition-opacity group-hover:opacity-10 ${getTheme()}`} />
            <Icon className="absolute -right-4 -bottom-4 w-32 h-32 opacity-[0.03] transition-transform group-hover:scale-110 group-hover:rotate-12 text-foreground" />

            {/* Header */}
            <div className="flex justify-between items-start mb-6 relative z-10">
                <div className={`p-3 rounded-2xl bg-gradient-to-br text-white shadow-lg ${getTheme()}`}>
                    <Icon size={20} />
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                        onClick={(e) => { e.stopPropagation(); onDelete(goal.id); }}
                        className="p-2 rounded-lg transition-colors hover:bg-muted text-muted-foreground hover:text-rose-500"
                        title="Delete Goal"
                    >
                        <Trash2 size={16} />
                    </button>
                    <button 
                        onClick={(e) => { e.stopPropagation(); onEdit(goal); }}
                        className="p-2 rounded-lg transition-colors hover:bg-muted text-muted-foreground"
                        title="Edit Goal"
                    >
                        <Edit3 size={16} />
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="relative z-10 flex-1">
                <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full border bg-muted/50 text-muted-foreground">
                        {goal.type}
                    </span>
                    {goal.endDate && (
                        <span className="text-[10px] font-medium opacity-50 flex items-center gap-1">
                            <Clock size={10} /> {new Date(goal.endDate).toLocaleDateString()}
                        </span>
                    )}
                </div>
                <h3 className="text-xl font-bold leading-tight mb-1 text-foreground">{goal.title}</h3>
                <p className="text-xs line-clamp-2 text-muted-foreground">{goal.description || "No description provided."}</p>
            </div>

            {/* Progress Footer */}
            <div className="relative z-10 mt-auto pt-6">
                <div className="flex justify-between items-end mb-2">
                    <div>
                        <span className="text-3xl font-black tracking-tighter tabular-nums">{progress.toFixed(0)}%</span>
                    </div>
                    <div className="text-right">
                        <span className="text-xs font-bold opacity-50 block mb-0.5">Target</span>
                        <span className="font-mono font-bold text-foreground">
                            {goal.metric === 'currency' ? '$' : ''}{goal.targetValue.toLocaleString()}{goal.metric === 'percentage' ? '%' : ''}
                        </span>
                    </div>
                </div>
                
                {/* Custom Progress Bar */}
                <div className="h-2 w-full rounded-full overflow-hidden bg-muted">
                    <div className={`h-full bg-gradient-to-r rounded-full transition-all duration-1000 ${getTheme()}`} style={{ width: `${progress}%` }} />
                </div>
            </div>
        </div>
    );
};

// 3. Goal Detail Modal
interface GoalDetailModalProps {
    goal: Goal;
    onClose: () => void;
    onUpdate: (updatedGoal: Goal) => void;
}

const GoalDetailModal: React.FC<GoalDetailModalProps> = ({ goal, onClose, onUpdate }) => {
    const [milestoneTitle, setMilestoneTitle] = useState('');
    const [milestoneTarget, setMilestoneTarget] = useState('');

    const handleAddMilestone = () => {
        if (!milestoneTitle) return;
        
        const newMilestone: GoalMilestone = {
            id: Date.now().toString(),
            title: milestoneTitle,
            targetValue: parseFloat(milestoneTarget) || 0,
            isAchieved: false
        };

        const updatedGoal = {
            ...goal,
            milestones: [...(goal.milestones || []), newMilestone]
        };
        
        onUpdate(updatedGoal);
        setMilestoneTitle('');
        setMilestoneTarget('');
    };

    const toggleMilestone = (milestoneId: string) => {
        const updatedGoal = {
            ...goal,
            milestones: goal.milestones.map(m => 
                m.id === milestoneId 
                ? { ...m, isAchieved: !m.isAchieved, dateAchieved: !m.isAchieved ? new Date().toISOString() : undefined }
                : m
            )
        };
        // If manual tracking, update manual progress based on milestones achieved
        if (!goal.autoTrackRule) {
             const total = updatedGoal.milestones.length;
             const achieved = updatedGoal.milestones.filter(m => m.isAchieved).length;
             // Logic: If there are milestones, progress is based on them, else manual input
             if (total > 0) {
                 updatedGoal.manualProgress = (achieved / total) * updatedGoal.targetValue;
             }
        }
        onUpdate(updatedGoal);
    };

    const handleDeleteMilestone = (milestoneId: string) => {
        const updatedGoal = {
            ...goal,
            milestones: goal.milestones.filter(m => m.id !== milestoneId)
        };
        onUpdate(updatedGoal);
    }

    const completedMilestones = goal.milestones?.filter(m => m.isAchieved).length || 0;
    const totalMilestones = goal.milestones?.length || 0;
    const milestoneProgress = totalMilestones > 0 ? (completedMilestones / totalMilestones) * 100 : 0;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
             <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden bg-background border">
                 
                 {/* Header */}
                 <div className="px-6 py-5 border-b shrink-0 flex items-center justify-between bg-card">
                     <div className="flex items-center gap-3">
                         <div className={`p-2 rounded-lg ${
                             goal.type === 'Financial' ? 'bg-emerald-500/20 text-emerald-500' : 
                             goal.type === 'Skill' ? 'bg-indigo-500/20 text-indigo-500' : 'bg-blue-500/20 text-blue-500'
                         }`}>
                             {goal.type === 'Financial' ? <DollarSign size={20} /> : <Target size={20} />}
                         </div>
                         <div>
                             <h2 className="text-lg font-bold leading-tight text-foreground">{goal.title}</h2>
                             <div className="flex items-center gap-2 text-xs opacity-60">
                                 <span>{goal.type} Goal</span>
                                 <span>•</span>
                                 <span>Due: {goal.endDate ? new Date(goal.endDate).toLocaleDateString() : 'No Deadline'}</span>
                             </div>
                         </div>
                     </div>
                     <button onClick={onClose} className="p-2 rounded-lg transition-colors hover:bg-muted text-muted-foreground">
                         <X size={20} />
                     </button>
                 </div>

                 {/* Body */}
                 <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
                     
                     {/* Description */}
                     <div className="p-4 rounded-xl border bg-muted/30">
                         <h4 className="text-xs font-bold uppercase opacity-50 mb-2">Description</h4>
                         <p className="text-sm leading-relaxed text-foreground">
                             {goal.description || "No detailed description provided for this goal."}
                         </p>
                     </div>

                     {/* Milestones Section */}
                     <div>
                         <div className="flex items-center justify-between mb-4">
                             <h4 className="text-sm font-bold flex items-center gap-2">
                                 <Flag size={16} className="text-amber-500" /> Milestones & Checkpoints
                             </h4>
                             <span className="text-xs opacity-50">{completedMilestones} / {totalMilestones} Completed</span>
                         </div>
                         
                         {/* Progress Bar */}
                         <div className="h-1.5 w-full rounded-full overflow-hidden mb-4 bg-muted">
                             <div className="h-full bg-amber-500 rounded-full transition-all duration-500" style={{ width: `${milestoneProgress}%` }} />
                         </div>

                         {/* Milestones List */}
                         <div className="space-y-2">
                             {goal.milestones?.map(ms => (
                                 <div 
                                    key={ms.id} 
                                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                                        ms.isAchieved 
                                        ? 'bg-muted/50 border-border opacity-60'
                                        : 'bg-card border-border'
                                    }`}
                                 >
                                     <button 
                                        onClick={() => toggleMilestone(ms.id)}
                                        className={`shrink-0 transition-colors ${ms.isAchieved ? 'text-emerald-500' : 'text-zinc-500 hover:text-emerald-500'}`}
                                     >
                                         {ms.isAchieved ? <CheckSquare size={20} /> : <Square size={20} />}
                                     </button>
                                     <div className="flex-1">
                                         <p className={`text-sm font-medium ${ms.isAchieved ? 'line-through' : ''}`}>{ms.title}</p>
                                         {ms.targetValue > 0 && (
                                            <p className="text-xs opacity-50 mt-0.5">Target: {ms.targetValue}</p>
                                         )}
                                     </div>
                                     {ms.isAchieved && ms.dateAchieved && (
                                         <span className="text-[10px] opacity-40 whitespace-nowrap hidden sm:inline">
                                             {new Date(ms.dateAchieved).toLocaleDateString()}
                                         </span>
                                     )}
                                     <button 
                                        onClick={() => handleDeleteMilestone(ms.id)}
                                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                     >
                                         <Trash2 size={14} />
                                     </button>
                                 </div>
                             ))}
                         </div>

                         {/* Add Milestone Form */}
                         <div className="mt-4 flex gap-2 items-center p-2 rounded-xl border border-dashed border-border bg-muted/30">
                             <div className="p-2"><Plus size={16} className="opacity-50" /></div>
                             <input 
                                value={milestoneTitle}
                                onChange={(e) => setMilestoneTitle(e.target.value)}
                                placeholder="Add new milestone..."
                                className="flex-1 bg-transparent outline-none text-sm"
                                onKeyDown={(e) => e.key === 'Enter' && handleAddMilestone()}
                             />
                             <input 
                                type="number"
                                value={milestoneTarget}
                                onChange={(e) => setMilestoneTarget(e.target.value)}
                                placeholder="Value (Opt)"
                                className="w-20 bg-transparent outline-none text-sm text-right border-l pl-2 border-dashed border-gray-600"
                                onKeyDown={(e) => e.key === 'Enter' && handleAddMilestone()}
                             />
                             <button 
                                onClick={handleAddMilestone}
                                disabled={!milestoneTitle}
                                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white rounded-lg text-xs font-bold transition-all"
                             >
                                Add
                             </button>
                         </div>
                     </div>
                 </div>
                 
                 {/* Footer */}
                 <div className="px-6 py-4 border-t flex justify-between items-center">
                    <span className="text-xs opacity-50">Changes to milestones are auto-saved.</span>
                    <button 
                        onClick={onClose}
                        className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-500/20"
                    >
                        Close
                    </button>
                 </div>

             </div>
        </div>
    );
};


// --- MAIN COMPONENT ---

const Goals: React.FC<GoalsProps> = ({ trades }) => {

  const [goals, setGoals] = useLocalStorage<Goal[]>('jfx_goals', []);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  
  // New Goal State
  const [newGoal, setNewGoal] = useState<Partial<Goal>>({
    type: 'Financial',
    metric: 'currency',
    targetValue: 0,
    startValue: 0,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0],
    autoTrackRule: { type: 'pnl' }
  });

  // Derived state for goals with progress
  const trackedGoals = useMemo(() => {
    return goals.map(goal => {
      let currentValue = goal.manualProgress || goal.startValue;
      
      if (goal.autoTrackRule) {
        const relevantTrades = trades.filter(t => 
          t.date >= goal.startDate && t.date <= goal.endDate
        );
        
        switch (goal.autoTrackRule.type) {
          case 'pnl':
            currentValue = relevantTrades.reduce((sum, t) => sum + t.pnl, 0);
            break;
          case 'win_rate':
            const wins = relevantTrades.filter(t => t.result === 'Win').length;
            currentValue = relevantTrades.length > 0 ? (wins / relevantTrades.length) * 100 : 0;
            break;
          case 'trade_count':
            currentValue = relevantTrades.length;
            break;
          case 'drawdown':
             // Simplified drawdown calc for demo
             currentValue = 0; 
             break;
        }
      }
      return { ...goal, currentValue };
    });
  }, [goals, trades]);

  const handleCreateOrUpdateGoal = () => {
      if (!newGoal.title) return;
      
      if (editingGoalId) {
          // Update existing
          const updatedGoals = goals.map(g => {
              if (g.id === editingGoalId) {
                  return {
                      ...g,
                      ...newGoal,
                      // Preserve creation data or status if not edited
                  } as Goal;
              }
              return g;
          });
          setGoals(updatedGoals);
      } else {
          // Create New
          const goal: Goal = {
              id: Date.now().toString(),
              title: newGoal.title,
              description: newGoal.description,
              type: newGoal.type || 'Financial',
              metric: newGoal.metric || 'currency',
              targetValue: newGoal.targetValue || 0,
              startValue: newGoal.startValue || 0,
              startDate: newGoal.startDate || '',
              endDate: newGoal.endDate || '',
              autoTrackRule: newGoal.autoTrackRule,
              milestones: [],
              status: 'active',
              createdAt: new Date().toISOString(),
              manualProgress: 0
          };
          setGoals(prev => [goal, ...prev]);
      }

      // Reset
      setIsWizardOpen(false);
      setEditingGoalId(null);
      setWizardStep(1);
      setNewGoal({ 
          type: 'Financial', 
          metric: 'currency', 
          autoTrackRule: { type: 'pnl' }, 
          startDate: new Date().toISOString().split('T')[0] 
      });
  };

  const handleDeleteGoal = (id: string) => {
      setGoals(prev => prev.filter(g => g.id !== id));
      if (selectedGoal?.id === id) setSelectedGoal(null);
  };

  const handleEditGoal = (goal: Goal) => {
      setNewGoal({
          title: goal.title,
          description: goal.description,
          type: goal.type,
          metric: goal.metric,
          targetValue: goal.targetValue,
          startValue: goal.startValue,
          startDate: goal.startDate,
          endDate: goal.endDate,
          autoTrackRule: goal.autoTrackRule,
      });
      setEditingGoalId(goal.id);
      setWizardStep(1); // Start from beginning to verify fields
      setIsWizardOpen(true);
  };

  const handleUpdateGoal = (updatedGoal: Goal) => {
      setGoals(prev => prev.map(g => g.id === updatedGoal.id ? updatedGoal : g));
      setSelectedGoal(updatedGoal); // Keep modal synced
  };



  // --- WIZARD RENDERERS ---

  const renderStep1_Category = () => (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-right-4 duration-300">
          {[
              { id: 'Financial', icon: DollarSign, title: 'Financial Goal', desc: 'Profit targets, account growth, and withdrawal limits.', color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'hover:border-emerald-500' },
              { id: 'Skill', icon: GraduationCap, title: 'Skill Development', desc: 'Win rate, R:R improvement, and strategy execution.', color: 'text-indigo-500', bg: 'bg-indigo-500/10', border: 'hover:border-indigo-500' },
              { id: 'Process', icon: Repeat, title: 'Process & Routine', desc: 'Journaling consistency, plan adherence, and habits.', color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'hover:border-blue-500' },
              { id: 'Risk', icon: Shield, title: 'Risk Management', desc: 'Drawdown limits, max loss per day, and sizing.', color: 'text-rose-500', bg: 'bg-rose-500/10', border: 'hover:border-rose-500' },
          ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                    setNewGoal({ ...newGoal, type: cat.id as GoalType });
                    setWizardStep(2);
                }}
                className={`p-6 rounded-2xl border text-left transition-all hover:shadow-lg hover:-translate-y-1 flex flex-col gap-4 group 
                    bg-card border-border
                 ${cat.border} ${newGoal.type === cat.id ? 'border-indigo-500 ring-1 ring-indigo-500' : ''}`}
              >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${cat.bg} ${cat.color} group-hover:scale-110 transition-transform`}>
                      <cat.icon size={24} />
                  </div>
                  <div>
                      <h3 className="font-bold text-lg mb-1 group-hover:text-white transition-colors">{cat.title}</h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">{cat.desc}</p>
                  </div>
              </button>
          ))}
      </div>
  );

  const renderStep2_Define = () => {
      const isFinancial = newGoal.type === 'Financial';
      const isSkill = newGoal.type === 'Skill';
      const isProcess = newGoal.type === 'Process';
      
      return (
        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
            {/* Dynamic Header based on Type */}
            <div className="p-6 rounded-2xl border flex items-start gap-4 bg-muted/50 border-border">
                <div className={`p-3 rounded-xl ${ 
                    isFinancial ? 'bg-emerald-500/20 text-emerald-500' : 
                    isSkill ? 'bg-indigo-500/20 text-indigo-500' : 
                    isProcess ? 'bg-blue-500/20 text-blue-500' : 'bg-rose-500/20 text-rose-500'
                }`}>
                    {isFinancial && <DollarSign size={24} />}
                    {isSkill && <GraduationCap size={24} />}
                    {isProcess && <Repeat size={24} />}
                    {!isFinancial && !isSkill && !isProcess && <Shield size={24} />}
                </div>
                <div>
                    <h3 className="font-bold text-lg">Define {newGoal.type} Objective</h3>
                    <p className="text-sm opacity-60">Set the specific parameters for this goal.</p>
                </div>
            </div>

            <div className="space-y-4">
                <div>
                    <label className="text-[10px] font-bold uppercase opacity-50 mb-2 block tracking-widest">Goal Title</label>
                    <input 
                        value={newGoal.title || ''}
                        onChange={e => setNewGoal({ ...newGoal, title: e.target.value })}
                        placeholder={isFinancial ? "e.g. Make $10k Profit" : isSkill ? "e.g. Achieve 60% Win Rate" : "e.g. Journal Every Trade"}
                        className="w-full p-4 rounded-xl border outline-none font-bold text-lg bg-card border-border focus:border-indigo-500"
                        autoFocus
                    />
                </div>
                
                <div>
                    <label className="text-[10px] font-bold uppercase opacity-50 mb-2 block tracking-widest">Description (Optional)</label>
                    <textarea 
                        value={newGoal.description || ''}
                        onChange={e => setNewGoal({ ...newGoal, description: e.target.value })}
                        placeholder="Why is this goal important?"
                        className="w-full p-4 rounded-xl border outline-none resize-none h-24 bg-card border-border focus:border-indigo-500"
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-[10px] font-bold uppercase opacity-50 mb-2 block tracking-widest">Start Date</label>
                        <input 
                            type="date"
                            value={newGoal.startDate}
                            onChange={e => setNewGoal({ ...newGoal, startDate: e.target.value })}
                            className="w-full p-3 rounded-xl border outline-none bg-card border-border"
                        />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold uppercase opacity-50 mb-2 block tracking-widest">Deadline</label>
                        <input 
                            type="date"
                            value={newGoal.endDate}
                            onChange={e => setNewGoal({ ...newGoal, endDate: e.target.value })}
                            className="w-full p-3 rounded-xl border outline-none bg-card border-border"
                        />
                    </div>
                </div>
            </div>
        </div>
      );
  };

  const renderStep3_Measure = () => (
      <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
           <div className="p-6 rounded-2xl border flex flex-col gap-6 bg-card border-border shadow-sm">
               <div className="flex items-center gap-3 border-b pb-4 border-dashed border-gray-700/50">
                   <div className="p-2 bg-indigo-500/20 text-indigo-500 rounded-lg"><BarChart size={20} /></div>
                   <h3 className="font-bold">Measurement Config</h3>
               </div>

               {/* Custom Dropdown for Metric Type */}
               <SelectInput 
                  label="What are we tracking?"
                  value={newGoal.autoTrackRule?.type || 'pnl'}
                  onChange={(val) => {
                      const type = val as any;
                      let metric: MetricType = 'count';
                      if (type === 'pnl') metric = 'currency';
                      if (type === 'win_rate' || type === 'drawdown') metric = 'percentage';
                      
                      setNewGoal({ 
                          ...newGoal, 
                          autoTrackRule: { type },
                          metric 
                      });
                  }}
                  options={[
                      { value: 'pnl', label: 'Net Profit (P&L)', icon: DollarSign, description: 'Sum of all realized profit/loss in period.' },
                      { value: 'win_rate', label: 'Win Rate %', icon: Percent, description: 'Percentage of winning trades.' },
                      { value: 'trade_count', label: 'Trade Volume', icon: Hash, description: 'Total number of executed trades.' },
                      { value: 'drawdown', label: 'Max Drawdown', icon: TrendingDown, description: 'Maximum equity decline from peak.' },
                  ]}
               />

               <div className="grid grid-cols-2 gap-6">
                   <div>
                       <label className="text-[10px] font-bold uppercase opacity-50 mb-2 block tracking-widest">Start Value</label>
                       <div className="flex items-center px-4 py-3 rounded-xl border bg-muted border-border">
                           <input 
                                type="number"
                                value={newGoal.startValue}
                                onChange={e => setNewGoal({ ...newGoal, startValue: parseFloat(e.target.value) })}
                                className="w-full bg-transparent outline-none font-mono"
                           />
                       </div>
                   </div>
                   <div>
                       <label className="text-[10px] font-bold uppercase opacity-50 mb-2 block tracking-widest">Target Value</label>
                       <div className="flex items-center px-4 py-3 rounded-xl border focus-within:ring-2 focus-within:ring-indigo-500/50 transition-all bg-muted border-border">
                           <input 
                                type="number"
                                value={newGoal.targetValue}
                                onChange={e => setNewGoal({ ...newGoal, targetValue: parseFloat(e.target.value) })}
                                className="w-full bg-transparent outline-none font-mono font-bold text-lg text-indigo-500"
                           />
                       </div>
                   </div>
               </div>
           </div>
      </div>
  );

  const renderStep4_Launch = () => (
      <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300 flex flex-col items-center">
          
          {/* Ticket Card */}
          <div className="w-full max-w-sm relative rounded-3xl overflow-hidden border shadow-2xl transition-transform hover:scale-[1.02] bg-card border-border">
              
              {/* Ticket Head */}
              <div className={`h-32 relative p-6 flex flex-col justify-between ${ 
                  newGoal.type === 'Financial' ? 'bg-emerald-600' :
                  newGoal.type === 'Skill' ? 'bg-indigo-600' :
                  newGoal.type === 'Process' ? 'bg-blue-600' : 'bg-rose-600'
              }`}>
                   <div className="absolute top-0 right-0 p-10 bg-white/10 rounded-full blur-2xl transform translate-x-10 -translate-y-10" />
                   
                   <div className="flex justify-between items-start relative z-10 text-white">
                       <div className="flex items-center gap-2 font-bold uppercase tracking-widest text-xs opacity-80">
                           <Rocket size={14} /> Ready to {editingGoalId ? 'Update' : 'Launch'}
                       </div>
                       <div className="px-2 py-1 bg-white/20 backdrop-blur rounded text-[10px] font-bold">
                           {newGoal.type}
                       </div>
                   </div>

                   <h2 className="text-2xl font-bold text-white relative z-10 leading-tight">
                       {newGoal.title}
                   </h2>
              </div>

              {/* Ticket Body */}
              <div className="p-8 space-y-6 relative">
                  {/* Perforated Line Visual */}
                  <div className="absolute -top-3 left-0 w-full flex justify-between px-2">
                       {Array.from({length: 12}).map((_, i) => <div key={i} className="w-4 h-6 rounded-full bg-background" />)}
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-4">
                      <div>
                          <span className="text-[10px] font-bold uppercase opacity-40 block mb-1">Target</span>
                          <span className={`text-xl font-mono font-bold ${ 
                              newGoal.type === 'Financial' ? 'text-emerald-500' :
                              newGoal.type === 'Skill' ? 'text-indigo-500' : 'text-blue-500'
                          }`}>
                              {newGoal.targetValue?.toLocaleString()}
                              {newGoal.metric === 'percentage' && '%'}
                          </span>
                      </div>
                      <div className="text-right">
                          <span className="text-[10px] font-bold uppercase opacity-40 block mb-1">Metric</span>
                          <span className="text-sm font-bold">{newGoal.autoTrackRule?.type?.replace('_', ' ').toUpperCase()}</span>
                      </div>
                  </div>
                  
                  <div className="p-4 rounded-xl border text-center bg-muted/50 border-border">
                      <span className="text-[10px] font-bold uppercase opacity-40 block mb-1">Timeline</span>
                      <div className="flex items-center justify-center gap-2 font-medium text-sm">
                          {newGoal.startDate} <ArrowRight size={12} className="opacity-50"/> {newGoal.endDate}
                      </div>
                  </div>
              </div>

              {/* Barcode visual */}
              <div className="h-12 w-full opacity-20 bg-repeat-x bg-foreground" 
                   style={{ maskImage: 'linear-gradient(to bottom, transparent, black)' }}
              />
          </div>

          <p className="text-xs text-center opacity-50 max-w-xs">
              Confirming this ticket will {editingGoalId ? 'update the existing goal' : 'activate auto-tracking based on your journal entries'}.
          </p>
      </div>
  );


  return (
    <div className="w-full h-full overflow-hidden flex flex-col font-sans bg-background text-foreground">
        
        {/* --- Header (Dashboard Mode) --- */}
        {!isWizardOpen && (
            <div className="p-8 pb-0">
                <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight mb-2 flex items-center gap-2">
                             Goals & Targets
                        </h1>
                        <p className="text-sm text-muted-foreground">Track your progress towards trading mastery.</p>
                    </div>
                    <button 
                        onClick={() => {
                            setEditingGoalId(null);
                            setNewGoal({ type: 'Financial', metric: 'currency', autoTrackRule: { type: 'pnl' }, startDate: new Date().toISOString().split('T')[0] });
                            setWizardStep(1);
                            setIsWizardOpen(true);
                        }}
                        className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-indigo-500/20 transition-all active:scale-95"
                    >
                        <Plus size={18} /> New Goal
                    </button>
                </header>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {[ 
                        { label: 'Active Goals', value: trackedGoals.filter(g => g.status === 'active').length, icon: Target, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
                        { label: 'Completion Rate', value: trackedGoals.length > 0 ? `${Math.round((trackedGoals.filter(g => g.status === 'completed').length / trackedGoals.length) * 100)}%` : '0%', icon: Trophy, color: 'text-amber-500', bg: 'bg-amber-500/10' },
                        { label: 'Next Milestone', value: trackedGoals.filter(g => g.status === 'active').length > 0 ? 'Active' : 'None', icon: Flag, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                    ].map((stat, i) => (
                        <div key={i} className="p-5 rounded-2xl border flex items-center gap-4 bg-card/60 backdrop-blur-md border-border shadow-sm">
                             <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color}`}>
                                 <stat.icon size={24} />
                             </div>
                             <div>
                                 <h4 className="text-2xl font-black tracking-tight">{stat.value}</h4>
                                 <p className="text-xs font-bold uppercase tracking-wider opacity-50">{stat.label}</p>
                             </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* --- Content Area --- */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-8 pt-0">
            
            {!isWizardOpen ? (
                // --- Dashboard Grid ---
                trackedGoals.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-20">
                        {trackedGoals.map(goal => {
                            const progress = Math.min(100, Math.max(0, ((goal.currentValue - goal.startValue) / (goal.targetValue - goal.startValue)) * 100));
                            return (
                                <GoalCard 
                                    key={goal.id} 
                                    goal={goal} 
                                    progress={progress} 
                                    onDelete={handleDeleteGoal}
                                    onEdit={handleEditGoal}
                                    onClick={setSelectedGoal}
                                />
                            );
                        })}
                    </div>
                ) : (
                    <div className="h-96 flex flex-col items-center justify-center text-center opacity-40">
                        <Target size={64} className="mb-4 text-indigo-500" />
                        <h3 className="text-xl font-bold">No Goals Set</h3>
                        <p className="max-w-xs mt-2 text-sm">Start by defining a clear financial or skill-based objective.</p>
                    </div>
                )
            ) : (
                // --- Wizard Mode ---
                <div className="max-w-3xl mx-auto py-8">
                    {/* Wizard Steps Indicator */}
                    <div className="flex items-center justify-between mb-12 relative">
                         <div className="absolute left-0 top-1/2 w-full h-0.5 -z-10 bg-muted" />
                         {[1, 2, 3, 4].map(step => {
                             const isActive = step === wizardStep;
                             const isPast = step < wizardStep;
                             return (
                                 <div key={step} className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all border-4 ${
                                     isActive ? 'bg-indigo-600 text-white border-indigo-200 dark:border-indigo-900 scale-110' :
                                     isPast ? 'bg-indigo-600 text-white border-indigo-600' :
                                     'bg-card text-muted-foreground border-border'
                                 }`}>
                                     {isPast ? <Check size={16} /> : step}
                                 </div>
                             )
                         })}
                    </div>

                    <div className="mb-8">
                        <button onClick={() => setIsWizardOpen(false)} className="text-xs font-bold uppercase opacity-50 hover:opacity-100 flex items-center gap-1 mb-2">
                             <ChevronLeft size={14} /> Cancel {editingGoalId ? 'Edit' : 'Goal'}
                        </button>
                        <h2 className="text-3xl font-black tracking-tight">
                            {editingGoalId && wizardStep === 1 && "Edit Objective Type"}
                            {!editingGoalId && wizardStep === 1 && "Choose Objective Type"}
                            {wizardStep === 2 && "Define Parameters"}
                            {wizardStep === 3 && "Measurement"}
                            {wizardStep === 4 && (editingGoalId ? "Review Updates" : "Ready for Launch")}
                        </h2>
                    </div>

                    {/* Step Content */}
                    <div className="min-h-[400px]">
                        {wizardStep === 1 && renderStep1_Category()}
                        {wizardStep === 2 && renderStep2_Define()}
                        {wizardStep === 3 && renderStep3_Measure()}
                        {wizardStep === 4 && renderStep4_Launch()}
                    </div>

                    {/* Wizard Footer Navigation */}
                    {wizardStep > 1 && (
                        <div className="flex justify-between pt-8 border-t border-dashed border-gray-700/50">
                            <button 
                                onClick={() => setWizardStep(s => s - 1)}
                                className="px-6 py-3 rounded-xl font-bold text-sm transition-colors bg-muted hover:bg-muted/80"
                            >
                                Back
                            </button>
                            
                            {wizardStep < 4 ? (
                                <button 
                                    onClick={() => setWizardStep(s => s + 1)}
                                    disabled={!newGoal.title && wizardStep === 2}
                                    className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                >
                                    Continue
                                </button>
                            ) : (
                                <button 
                                    onClick={handleCreateOrUpdateGoal}
                                    className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition-all hover:scale-105"
                                >
                                    <Rocket size={16} /> {editingGoalId ? 'Update Goal' : 'Launch Goal'}
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>

        {/* Detail Modal */}
        {selectedGoal && (
            <GoalDetailModal 
                goal={selectedGoal} 
                onClose={() => setSelectedGoal(null)}
                onUpdate={handleUpdateGoal}
            />
        )}
    </div>
  );
};
export default Goals;
