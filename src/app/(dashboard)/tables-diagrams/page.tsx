
'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import TableEditor from '@/components/TableEditor';
import DiagramEditor from '@/components/DiagramEditor';
import { useTheme } from '@/hooks/use-theme';

type Tab = 'tables' | 'diagrams';

export default function TablesDiagramsPage(): JSX.Element {
    const [activeTab, setActiveTab] = useState<Tab>('tables');
    const { isDark: isDarkMode } = useTheme();

    const renderContent = (): JSX.Element | null => {
        switch (activeTab) {
            case 'tables':
                return <TableEditor />;
            case 'diagrams':
                return <DiagramEditor isDarkMode={isDarkMode} />;
            default:
                return null;
        }
    };
    
    return (
        <div className="p-4 sm:p-6 lg:p-8 h-full flex flex-col">
            <div className="flex-shrink-0 mb-6">
                <div className="mt-4 flex space-x-2 border-b">
                    <Button
                        variant={activeTab === 'tables' ? 'ghost' : 'ghost'}
                        onClick={() => setActiveTab('tables')}
                        className={`font-semibold ${activeTab === 'tables' ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`}
                    >
                        Tables
                    </Button>
                    <Button
                        variant={activeTab === 'diagrams' ? 'ghost' : 'ghost'}
                        onClick={() => setActiveTab('diagrams')}
                        className={`font-semibold ${activeTab === 'diagrams' ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`}
                    >
                        Diagrams
                    </Button>
                </div>
            </div>
            <div className="flex-grow">
                {renderContent()}
            </div>
        </div>
    );
}
