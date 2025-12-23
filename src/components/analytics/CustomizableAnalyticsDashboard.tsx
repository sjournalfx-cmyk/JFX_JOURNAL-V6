

'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Responsive, WidthProvider } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { Button } from '@/components/ui/button';
import { useUserDataStore } from '@/store/useUserDataStore';
import { updateUserProfile } from '@/lib/storage/profile-storage-service';
import { useToast } from '@/hooks/use-toast';
import { ANALYTICS_WIDGET_MAP, AnalyticsWidgetConfig } from '@/lib/analytics-widgets';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { PlusIcon, ResetIcon, Cross1Icon, QuestionMarkCircledIcon } from '@radix-ui/react-icons';
import { Trash2, Lock, Unlock } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import NoDataMessage from '@/components/ui/no-data-message';
import { UserProfile, Trade, PerformanceMetrics, DailyBias } from '@/lib/types';
import { Layout } from 'react-grid-layout';

import Tour, { TourHandle } from '../tour/Tour';
import { analyticsTourSteps } from '@/lib/tour-steps';
import { cn } from '@/lib/utils';

const ResponsiveGridLayout = WidthProvider(Responsive);

interface CustomizableAnalyticsDashboardProps {
  trades: Trade[];
  currency: string;
  filteredTrades: Trade[];
  uniqueStrategies: string[];
  uniquePairs: string[];
  metrics: PerformanceMetrics | null;
  winningTrades: number;
  losingTrades: number;
  performanceByPairData: Array<{ symbol: string; profit: number; loss: number; net: number; }>;
  winLossBySetupData: Array<{ name: string; wins: number; losses: number; trades: Trade[] }>;
  weeklyPnlData: Array<{ name: string; pnl: number; drawdown: number; trades: Trade[] }>;
  dailyBias: DailyBias[];
  onUpdateBias: (bias: DailyBias) => void;
}

// Default layout for new users - a well-organized grid
const DEFAULT_LAYOUT: Layout[] = Object.values(ANALYTICS_WIDGET_MAP).map(widget => ({
  i: widget.id,
  ...widget.defaultLayout,
}));

const CustomizableAnalyticsDashboard: React.FC<CustomizableAnalyticsDashboardProps> = ({
  trades,
  currency,
  filteredTrades,
  uniqueStrategies,
  uniquePairs,
  metrics,
  winningTrades,
  losingTrades,
  performanceByPairData,
  winLossBySetupData,
  weeklyPnlData,
  dailyBias,
  onUpdateBias,
}) => {
  const { profile, setProfile } = useUserDataStore();
  const [isEditMode, setIsEditMode] = useState(false);
  const [isAddWidgetDialogOpen, setIsAddWidgetDialogOpen] = useState(false);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [isTourIconBlinking, setIsTourIconBlinking] = useState(false);
  const tourRef = useRef<TourHandle>(null);
  const { toast } = useToast();

  const [isLayoutLocked, setIsLayoutLocked] = useState(false);


  const initialLayout = useMemo(() => {
    if (!profile?.analyticsLayout) {
      // New users get a well-designed default layout
      return DEFAULT_LAYOUT;
    }
    const userLayout = profile.analyticsLayout;
    return Object.keys(userLayout).map(widgetId => ({
      ...userLayout[widgetId],
      i: widgetId
    }));
  }, [profile?.analyticsLayout]);

  const [layout, setLayout] = useState<Layout[]>(initialLayout);

  // Sync layout when initialLayout changes (e.g., when profile loads from storage on reload)
  useEffect(() => {
    // Always sync if initialLayout has content and is different from current layout
    if (initialLayout.length > 0) {
      const initialLayoutStr = JSON.stringify(initialLayout.map(l => ({ i: l.i, x: l.x, y: l.y, w: l.w, h: l.h })).sort((a, b) => a.i.localeCompare(b.i)));
      const currentLayoutStr = JSON.stringify(layout.map(l => ({ i: l.i, x: l.x, y: l.y, w: l.w, h: l.h })).sort((a, b) => a.i.localeCompare(b.i)));

      if (initialLayoutStr !== currentLayoutStr) {
        setLayout(initialLayout);
      }
    }
  }, [initialLayout]);

  useEffect(() => {
    // Only show add widget dialog if profile is loaded and has no layout at all (truly new user)
    if (profile && profile.analyticsLayout === undefined && layout.length === DEFAULT_LAYOUT.length) {
      // This is a new user who just got the default layout - don't auto-open dialog
      setIsEditMode(false);
      setIsAddWidgetDialogOpen(false);
    }
  }, [profile]);

  useEffect(() => {
    if (!isAddWidgetDialogOpen && profile && profile.analyticsLayout === undefined && layout.length > 0) {
      // User has added their first widget and closed the dialog
      setIsTourIconBlinking(true);
    }
  }, [isAddWidgetDialogOpen, profile, layout.length]);

  useEffect(() => {
    // Force a resize event after mount to ensure charts render correctly
    // This fixes the issue where widgets are squashed on initial load or page switch
    const timer = setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 100);

    return () => clearTimeout(timer);
  }, []);


  const onLayoutChange = (newLayout: Layout[]) => {
    setLayout(newLayout);
  };

  const handleAddWidget = (widgetId: string) => {
    const widgetConfig = ANALYTICS_WIDGET_MAP[widgetId];
    if (widgetConfig) {
      // Find the next available y position
      const maxY = layout.reduce((max, item) => Math.max(max, item.y + item.h), 0);
      const newLayoutItem: Layout = {
        i: widgetConfig.id,
        ...widgetConfig.defaultLayout,
        y: maxY, // Position the new widget at the bottom
        x: 0,     // Start at the left edge
      };
      setLayout((prevLayout) => [...prevLayout, newLayoutItem]);
      toast({ title: 'Widget Added', description: `${widgetConfig.title} added to dashboard.` });
    }
  };

  const handleRemoveWidget = (e: React.MouseEvent, widgetId: string) => {
    e.stopPropagation();
    setLayout(prevLayout => prevLayout.filter(item => item.i !== widgetId));
    const widgetConfig = ANALYTICS_WIDGET_MAP[widgetId];
    toast({ title: 'Widget Removed', description: `${widgetConfig.title} removed from dashboard.` });
  };

  const handleResetLayout = () => {
    const defaultLayout = Object.values(ANALYTICS_WIDGET_MAP).map(widget => ({
      i: widget.id,
      ...widget.defaultLayout,
    }));
    setLayout(defaultLayout);
    toast({ title: 'Layout Reset', description: 'Dashboard layout has been reset to default.' });
    setIsResetDialogOpen(false);
  };

  const handleSaveLayout = async () => {
    if (profile) {
      try {
        const layoutObject = layout.reduce((acc: Record<string, Omit<Layout, 'i'>>, item) => {
          const { i, x, y, w, h, ...rest } = item;
          const cleanRest = {
            x, y, w, h,
            ...Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined))
          };
          acc[i] = cleanRest;
          return acc;
        }, {});
        await updateUserProfile(profile.uid, { analyticsLayout: layoutObject });
        setProfile({ ...profile, analyticsLayout: layoutObject });
        toast({ title: 'Success', description: 'Layout saved successfully!' });
        setIsEditMode(false);
      } catch (error) {
        console.error("Save layout error:", error);
        toast({ title: 'Error', description: 'Failed to save layout. There might be an issue with the layout data.', variant: 'destructive' });
      }
    }
  };

  const handleTourStart = () => {
    setIsTourIconBlinking(false);
    tourRef.current?.start();
  };

  const layouts = useMemo(() => {
    const currentLayout = layout.length > 0 ? layout : initialLayout;
    return {
      lg: currentLayout,
      sm: currentLayout.map((l, i) => ({
        ...l,
        x: 0,
        y: i,
        w: 1,
        h: l.h,
      }))
    };
  }, [layout, initialLayout]);

  if (trades.length === 0 && layout.length === 0) {
    return (
      <div className="mt-10">
        <NoDataMessage
          message="No Trading Data Yet. Add your first trade to unlock your personalized analytics dashboard."
        />
      </div>
    );
  }

  return (
    <div>
      <Tour ref={tourRef} steps={analyticsTourSteps} tourFlag="hasCompletedAnalyticsTour" />
      <div className="flex justify-end gap-2 mb-4">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                onClick={handleTourStart}
                className={cn('h-10 w-10', isTourIconBlinking && 'animate-blink')}
              >
                <QuestionMarkCircledIcon className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Show me how to use the dashboard</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        {isEditMode && (
          <>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={() => setIsLayoutLocked(!isLayoutLocked)} className="h-10 w-10">
                    {isLayoutLocked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isLayoutLocked ? 'Unlock Layout' : 'Lock Layout'}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <AlertDialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="flex items-center gap-1 reset-layout-button h-10">
                  <ResetIcon className="h-4 w-4" /> Reset Layout
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will reset your dashboard layout to the default configuration. You can save this change to make it permanent.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleResetLayout}>Reset</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <AlertDialog open={isAddWidgetDialogOpen} onOpenChange={setIsAddWidgetDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="flex items-center gap-1 add-widget-button h-10">
                  <PlusIcon className="h-4 w-4" /> Add Widget
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Add New Widget</AlertDialogTitle>
                  <AlertDialogDescription>
                    Select a widget to add to your dashboard.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto">
                  {Object.values(ANALYTICS_WIDGET_MAP).map((widgetConfig: AnalyticsWidgetConfig) => {
                    const isWidgetInLayout = layout.some(item => item.i === widgetConfig.id);
                    return (
                      <Card key={widgetConfig.id} className="flex flex-col">
                        <CardHeader>
                          <CardTitle className="text-base">{widgetConfig.title}</CardTitle>
                          <CardDescription className="text-sm">{widgetConfig.description}</CardDescription>
                        </CardHeader>
                        <div className="p-4 pt-0 mt-auto">
                          {isWidgetInLayout ? (
                            <Button
                              variant="destructive"
                              onClick={(e) => handleRemoveWidget(e, widgetConfig.id)}
                              className="w-full flex items-center gap-1"
                            >
                              <Trash2 className="h-4 w-4" /> Remove
                            </Button>
                          ) : (
                            <Button
                              onClick={() => handleAddWidget(widgetConfig.id)}
                              className="w-full"
                            >
                              Add
                            </Button>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => setIsAddWidgetDialogOpen(false)}>Done</AlertDialogCancel>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
        <Button onClick={() => { setIsEditMode(!isEditMode); setIsLayoutLocked(false); }} className="edit-layout-button h-10">
          {isEditMode ? 'Done Editing' : 'Edit Layout'}
        </Button>
        {isEditMode && <Button onClick={handleSaveLayout} className="save-layout-button h-10">Save Layout</Button>}
      </div>
      <ResponsiveGridLayout
        className="layout"
        layouts={layouts}
        breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
        cols={{ lg: 12, md: 10, sm: 1, xs: 1, xxs: 1 }}
        rowHeight={30}
        isDraggable={isEditMode && !isLayoutLocked}
        isResizable={isEditMode && !isLayoutLocked}
        onLayoutChange={onLayoutChange}
        preventCollision={true}
        compactType={null}
        draggableHandle=".drag-handle"
        onResize={() => {
          // Trigger window resize event to update charts
          window.dispatchEvent(new Event('resize'));
        }}
      >
        {layout.map((item) => {
          const widgetConfig = ANALYTICS_WIDGET_MAP[item.i];
          if (!widgetConfig) return null;

          const WidgetComponent = widgetConfig.component;

          const widgetProps = {
            trades,
            currency,
            filteredTrades,
            uniqueStrategies,
            uniquePairs,
            metrics,
            winningTrades,
            losingTrades,
            performanceByPairData,
            winLossBySetupData,
            weeklyPnlData,
            profile,
            NoDataMessage,
            dailyBias,
            onUpdateBias,
          };

          return (
            <div key={item.i} data-grid={item} className="react-grid-item" style={{ overflow: 'hidden' }}>
              <Card className="h-full flex flex-col overflow-hidden">
                <CardHeader
                  className={`flex flex-row items-center justify-between p-4 drag-handle shrink-0 ${isEditMode && !isLayoutLocked ? 'cursor-move' : ''}`}>
                  <CardTitle className="text-base">{widgetConfig.title}</CardTitle>
                  <div className="flex items-center gap-2">
                    {isEditMode && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={(e) => handleRemoveWidget(e, item.i)}
                        onMouseDown={(e) => e.stopPropagation()}
                      >
                        <Cross1Icon className="h-4 w-4" />
                      </Button>
                    )}
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button onMouseDown={(e) => e.stopPropagation()}>
                            <QuestionMarkCircledIcon className="h-4 w-4 text-muted-foreground" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent><p>{widgetConfig.description}</p></TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </CardHeader>
                <div className="flex-1 overflow-hidden min-h-0">
                  <WidgetComponent {...widgetProps} />
                </div>
              </Card>
            </div>
          );
        })}
      </ResponsiveGridLayout>
    </div>
  );
};

export default CustomizableAnalyticsDashboard;
