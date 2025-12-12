
import { Progress } from '@/components/ui/progress';

interface LongShortRatioProps {
  longRatio: number;
  shortRatio: number;
  longTrades: number;
  shortTrades: number;
}

export function LongShortRatio({ longRatio, shortRatio, longTrades, shortTrades }: LongShortRatioProps) {
  return (
    <div className="h-full flex flex-col justify-center">
      <div className="flex justify-between mb-1">
        <span className="text-sm font-semibold">{longRatio.toFixed(0)}%</span>
        <span className="text-sm font-semibold">{shortRatio.toFixed(0)}%</span>
      </div>
      <Progress value={longRatio} className="h-2" />
      <div className="flex justify-between mt-1">
        <span className="text-xs text-muted-foreground">{longTrades} Longs</span>
        <span className="text-xs text-muted-foreground">{shortTrades} Shorts</span>
      </div>
    </div>
  );
}
