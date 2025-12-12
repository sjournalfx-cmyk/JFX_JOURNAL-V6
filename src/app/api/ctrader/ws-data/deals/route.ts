
import { NextRequest, NextResponse } from 'next/server';
import { CTraderWebSocketClient } from '@/lib/ctrader/websocket';
import { ProtoOADeal } from '@/lib/ctrader/proto/ctrader_pb';
import { getUserTokens, refreshAccessToken } from '@/lib/ctrader/token-store';
import { getAuthenticatedUser } from '@/lib/firebase/server';

export async function GET(req: NextRequest) {
  const ctidTraderAccountId = req.nextUrl.searchParams.get('accountId');
  const fromTimestamp = req.nextUrl.searchParams.get('fromTimestamp');
  const toTimestamp = req.nextUrl.searchParams.get('toTimestamp');

  if (!ctidTraderAccountId || !fromTimestamp || !toTimestamp) {
    return new NextResponse('Account ID, fromTimestamp, and toTimestamp are required.', { status: 400 });
  }

  // Validate and parse numeric parameters
  const accountId = parseInt(ctidTraderAccountId, 10);
  const fromTs = parseInt(fromTimestamp, 10);
  const toTs = parseInt(toTimestamp, 10);

  if (isNaN(accountId) || isNaN(fromTs) || isNaN(toTs)) {
    return new NextResponse('Invalid numeric parameters provided.', { status: 400 });
  }

  if (fromTs >= toTs) {
    return new NextResponse('fromTimestamp must be less than toTimestamp.', { status: 400 });
  }

  const userId = await getAuthenticatedUser(req);

  if (!userId) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  let tokens = await getUserTokens(userId);

  if (!tokens || !tokens.accessToken) {
    return new NextResponse('cTrader tokens not found for user.', { status: 404 });
  }

  // Check if token is expired and refresh if needed
  const tokenAge = Date.now() - tokens.tokenIssuedAt;
  const tokenExpiryMs = tokens.expiresIn * 1000;
  if (tokenAge >= tokenExpiryMs - 60000) { // Refresh if less than 1 minute remaining
    try {
      tokens = await refreshAccessToken(userId, tokens.refreshToken);
    } catch (refreshError) {
      console.error('Failed to refresh token:', refreshError);
      return new NextResponse('cTrader token expired and refresh failed. Please reconnect.', { status: 401 });
    }
  }

  const clientId = process.env.NEXT_PUBLIC_CTRADER_CLIENT_ID;
  const clientSecret = process.env.CTRADER_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return new NextResponse('cTrader client ID or secret is not configured.', { status: 500 });
  }

  let wsClient: CTraderWebSocketClient | null = null;
  try {
    wsClient = new CTraderWebSocketClient('live'); // Assuming 'live' for now, could be dynamic
    await wsClient.connect();
    await wsClient.applicationAuth(clientId, clientSecret);
    await wsClient.accountAuth(accountId, tokens.accessToken);

    const dealListRes = await wsClient.getDealList(accountId, fromTs, toTs);

    const deals: ProtoOADeal[] = dealListRes.deal || [];
    const simplifiedDeals = deals.map(deal => ({
      dealId: deal.dealId,
      symbol: deal.symbol,
      volume: deal.volume,
      profit: deal.profit,
      closeTimestamp: deal.closeTimestamp,
    }));

    return NextResponse.json({ deals: simplifiedDeals });
  } catch (error) {
    console.error(`Error fetching cTrader deals for account ${ctidTraderAccountId}:`, error);
    return new NextResponse(`Failed to fetch cTrader deals for account ${ctidTraderAccountId}.`, { status: 500 });
  } finally {
    if (wsClient) {
      wsClient.disconnect();
    }
  }
}
