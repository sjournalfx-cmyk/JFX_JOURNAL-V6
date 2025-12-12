
import { NextRequest, NextResponse } from 'next/server';
import { CTraderWebSocketClient } from '@/lib/ctrader/websocket';
import { ProtoOATraderAccount } from '@/lib/ctrader/proto/ctrader_pb';
import { getUserTokens, refreshAccessToken } from '@/lib/ctrader/token-store';
import { getAuthenticatedUser } from '@/lib/firebase/server';

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUser(req);

  if (!userId) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  let wsClient: CTraderWebSocketClient | null = null;
  try {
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

    wsClient = new CTraderWebSocketClient('live'); // Assuming 'live' for now, could be dynamic
    await wsClient.connect();
    await wsClient.applicationAuth(clientId, clientSecret);
    const accountListRes = await wsClient.getAccountList(tokens.accessToken);

    const accounts: ProtoOATraderAccount[] = accountListRes.account || [];
    const simplifiedAccounts = accounts.map(account => ({
      ctidTraderAccountId: account.ctidTraderAccountId,
      brokerName: account.brokerName,
      accountNumber: account.accountNumber,
      isLive: account.isLive,
    }));

    return NextResponse.json({ accounts: simplifiedAccounts });
  } catch (error) {
    console.error('Error fetching cTrader accounts:', error);
    return new NextResponse('Failed to fetch cTrader accounts.', { status: 500 });
  } finally {
    if (wsClient) {
      wsClient.disconnect();
    }
  }
}
