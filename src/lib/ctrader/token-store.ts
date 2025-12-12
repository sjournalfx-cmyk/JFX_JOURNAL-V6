
import { doc, setDoc, getDoc, Timestamp } from 'firebase/firestore';
import { getFirebaseServices } from '@/lib/firebase/config';
import { collection, query, where, getDocs } from 'firebase/firestore';

interface CTraderTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenIssuedAt: number;
}

/**
 * Securely stores cTrader tokens for a given user.
 * @param userId The ID of the authenticated user.
 * @param tokens The cTrader access and refresh tokens.
 */
export async function storeUserTokens(userId: string, tokens: CTraderTokens): Promise<void> {
  try {
    const { db } = getFirebaseServices();
    const userDocRef = doc(db, 'users', userId);
    await setDoc(userDocRef, { ctraderTokens: tokens }, { merge: true });
    console.log(`cTrader tokens stored for user ${userId}.`);
  } catch (error) {
    console.error(`Error storing cTrader tokens for user ${userId}:`, error);
    throw new Error('Failed to store cTrader tokens.');
  }
}

/**
 * Retrieves securely stored cTrader tokens for a given user.
 * @param userId The ID of the authenticated user.
 * @returns The cTrader tokens, or null if not found.
 */
export async function getUserTokens(userId: string): Promise<CTraderTokens | null> {
  if (!userId || typeof userId !== 'string') {
    throw new Error('Valid userId is required to retrieve tokens.');
  }

  try {
    const { db } = getFirebaseServices();
    if (!db) {
      throw new Error('Firebase database not initialized.');
    }
    
    const userDocRef = doc(db, 'users', userId);
    const docSnap = await getDoc(userDocRef);

    if (docSnap.exists()) {
      const userData = docSnap.data();
      if (userData && userData.ctraderTokens) {
        const tokens = userData.ctraderTokens as CTraderTokens;
        // Validate token structure
        if (tokens.accessToken && tokens.refreshToken && tokens.expiresIn && tokens.tokenIssuedAt) {
          return tokens;
        }
      }
    }
    return null;
  } catch (error: any) {
    console.error(`Error retrieving cTrader tokens for user ${userId}:`, error);
    throw new Error(`Failed to retrieve cTrader tokens: ${error?.message || 'Unknown error'}`);
  }
}

/**
 * Refreshes the cTrader access token using the refresh token.
 * @param userId The ID of the authenticated user.
 * @param currentRefreshToken The current refresh token.
 * @returns The new access and refresh tokens.
 */
export async function refreshAccessToken(userId: string, currentRefreshToken: string): Promise<CTraderTokens> {
  const clientId = process.env.NEXT_PUBLIC_CTRADER_CLIENT_ID;
  const clientSecret = process.env.CTRADER_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('cTrader client ID or secret is not configured.');
  }

  try {
    const response = await fetch('https://openapi.ctrader.com/apps/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: currentRefreshToken,
        client_id: clientId,
        client_secret: clientSecret,
      }).toString(),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Failed to refresh token: ${errorData.error_description || response.statusText}`);
    }

    const data = await response.json();
    const newTokens: CTraderTokens = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in,
      tokenIssuedAt: Date.now(),
    };
    await storeUserTokens(userId, newTokens);
    return newTokens;
  } catch (error) {
    console.error(`Error refreshing access token for user ${userId}:`, error);
    throw error;
  }
}
