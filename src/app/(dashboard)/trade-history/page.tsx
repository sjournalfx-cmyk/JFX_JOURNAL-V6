'use client'

import dynamic from 'next/dynamic'

const TradeHistoryPage = dynamic(() => import('@/components/TradeHistoryPage'), { ssr: false })

export default function TradeHistoryPageRoute() {
  return <TradeHistoryPage />
}