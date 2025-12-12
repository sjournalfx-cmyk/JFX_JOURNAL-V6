
'use client';

import React, { useState } from 'react';
import ChartGrid from '@/components/ChartGrid';
import { useTheme } from '@/hooks/use-theme';

export default function ChartsPage() {
  const { isDark: isDarkMode } = useTheme();
  const [isFocusMode, setIsFocusMode] = useState(false);

  const handleToggleFocus = () => {
    setIsFocusMode(prev => !prev);
  };

  return (
    <div className="h-full w-full">
      <ChartGrid 
        isDarkMode={isDarkMode} 
        isFocusMode={isFocusMode} 
        onToggleFocus={handleToggleFocus} 
      />
    </div>
  );
}
