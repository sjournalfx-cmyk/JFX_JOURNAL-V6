
import WebSocket from 'ws';
import { ProtoHeartbeatEvent, ProtoOAApplicationAuthReq, ProtoOAApplicationAuthRes, ProtoMessage, ProtoErrorRes, ProtoOAPayloadType, ProtoOAGetAccountListByAccessTokenReq, ProtoOAGetAccountListByAccessTokenRes, ProtoOAAccountAuthReq, ProtoOAAccountAuthRes, ProtoOATraderReq, ProtoOATraderRes, ProtoOADealListReq, ProtoOADealListRes } from './proto/ctrader_pb';

const protobuf = require('protobufjs/light'); // Using require for CommonJS compatibility in server environment

const CTRADER_DEMO_WS_URL = 'wss://demo.ctraderapi.com:5035';
const CTRADER_LIVE_WS_URL = 'wss://live1.p.ctrader.com:5035';

export class CTraderWebSocketClient {
  private ws: WebSocket | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private nextClientMsgId = 1;

  constructor(private accountType: 'demo' | 'live') {}

  private generateClientMsgId(): string {
    return (this.nextClientMsgId++).toString();
  }

  public sendCtaderMessage(message: { encode: () => { finish: () => Uint8Array; }; }, payloadType: ProtoOAPayloadType, clientMsgId?: string): void {
    const msgId = clientMsgId || this.generateClientMsgId();
    const protoMessage = ProtoMessage.encode({
      payloadType,
      payload: message.encode().finish(),
      clientMsgId: msgId,
    }).finish();
    this.send(protoMessage);
  }

  public connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const url = this.accountType === 'demo' ? CTRADER_DEMO_WS_URL : CTRADER_LIVE_WS_URL;
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        console.log(`cTrader WebSocket connected to ${url}`);
        this.startHeartbeat();
        resolve();
      };

      this.ws.onmessage = (event) => {
        const buffer = new Uint8Array(event.data as ArrayBuffer);
        const decodedMessage = ProtoMessage.decode(buffer);

        // Handle incoming Protobuf messages
        // This is a generic handler, specific responses will be handled by their respective Promise-based methods.
        console.log('Received message:', decodedMessage);
      };

      this.ws.onerror = (error) => {
        console.error('cTrader WebSocket error:', error);
        reject(error);
      };

      this.ws.onclose = () => {
        console.log('cTrader WebSocket disconnected.');
        this.stopHeartbeat();
      };
    });
  }

  public disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.stopHeartbeat();
  }

  private startHeartbeat(): void {
    this.stopHeartbeat(); // Ensure no multiple heartbeats
    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        const heartbeat = ProtoHeartbeatEvent.create({});
        this.sendCtaderMessage(heartbeat, ProtoOAPayloadType.PROTO_OA_HEARTBEAT_EVENT);
      }
    }, 10000); // Send heartbeat every 10 seconds
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  public send(message: Uint8Array): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(message);
    } else {
      console.warn('WebSocket not open. Cannot send message.');
    }
  }

  public async applicationAuth(clientId: string, clientSecret: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.ws) {
        return reject(new Error('WebSocket not connected.'));
      }

      const authReq = ProtoOAApplicationAuthReq.create({
        clientId,
        clientSecret,
      });

      const clientMsgId = this.generateClientMsgId();
      this.sendCtaderMessage(authReq, ProtoOAPayloadType.PROTO_OA_APPLICATION_AUTH_REQ, clientMsgId);

      const messageHandler = (event: WebSocket.MessageEvent) => {
        const buffer = new Uint8Array(event.data as ArrayBuffer);
        const decodedMessage = ProtoMessage.decode(buffer);

        if (decodedMessage.clientMsgId === clientMsgId) {
          if (decodedMessage.payloadType === ProtoOAPayloadType.PROTO_OA_APPLICATION_AUTH_RES) {
            console.log('Application authorized successfully.');
            this.ws?.off('message', messageHandler);
            resolve();
          } else if (decodedMessage.payloadType === ProtoOAPayloadType.ERROR_RES) {
            const errorRes = ProtoErrorRes.decode(decodedMessage.payload);
            console.error('Application authorization failed:', errorRes);
            this.ws?.off('message', messageHandler);
            reject(new Error(`cTrader Application Auth Error: ${errorRes.description}`));
          }
        }
      };

      this.ws.on('message', messageHandler);
    });
  }

  public async accountAuth(ctidTraderAccountId: number, accessToken: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.ws) {
        return reject(new Error('WebSocket not connected.'));
      }

      const accountAuthReq = ProtoOAAccountAuthReq.create({
        ctidTraderAccountId,
        accessToken,
      });

      const clientMsgId = this.generateClientMsgId();
      this.sendCtaderMessage(accountAuthReq, ProtoOAPayloadType.PROTO_OA_ACCOUNT_AUTH_REQ, clientMsgId);

      const messageHandler = (event: WebSocket.MessageEvent) => {
        const buffer = new Uint8Array(event.data as ArrayBuffer);
        const decodedMessage = ProtoMessage.decode(buffer);

        if (decodedMessage.clientMsgId === clientMsgId) {
          if (decodedMessage.payloadType === ProtoOAPayloadType.PROTO_OA_ACCOUNT_AUTH_RES) {
            console.log(`Account ${ctidTraderAccountId} authorized successfully.`);
            this.ws?.off('message', messageHandler);
            resolve();
          } else if (decodedMessage.payloadType === ProtoOAPayloadType.ERROR_RES) {
            const errorRes = ProtoErrorRes.decode(decodedMessage.payload);
            console.error(`Account ${ctidTraderAccountId} authorization failed:`, errorRes);
            this.ws?.off('message', messageHandler);
            reject(new Error(`cTrader Account Auth Error: ${errorRes.description}`));
          }
        }
      };

      this.ws.on('message', messageHandler);
    });
  }

  public async sendAndAwaitResponse(message: { encode: () => { finish: () => Uint8Array; }; }, requestPayloadType: ProtoOAPayloadType, responsePayloadType: ProtoOAPayloadType, timeout: number = 30000): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.ws) {
        return reject(new Error('WebSocket not connected.'));
      }

      const clientMsgId = this.generateClientMsgId();
      
      // Set up timeout
      const timeoutId = setTimeout(() => {
        this.ws?.off('message', messageHandler);
        reject(new Error(`Request timeout after ${timeout}ms for ${requestPayloadType}`));
      }, timeout);

      const messageHandler = (event: WebSocket.MessageEvent) => {
        try {
          const buffer = new Uint8Array(event.data as ArrayBuffer);
          const decodedMessage = ProtoMessage.decode(buffer);

          if (decodedMessage.clientMsgId === clientMsgId) {
            clearTimeout(timeoutId);
            this.ws?.off('message', messageHandler);
            if (decodedMessage.payloadType === responsePayloadType) {
              resolve(decodedMessage.payload);
            } else if (decodedMessage.payloadType === ProtoOAPayloadType.ERROR_RES) {
              const errorRes = ProtoErrorRes.decode(decodedMessage.payload);
              reject(new Error(`cTrader API Error for ${requestPayloadType}: ${errorRes.description}`));
            } else {
              reject(new Error(`Unexpected response payload type: ${decodedMessage.payloadType}`));
            }
          }
        } catch (error: any) {
          clearTimeout(timeoutId);
          this.ws?.off('message', messageHandler);
          reject(new Error(`Failed to decode message: ${error?.message || 'Unknown error'}`));
        }
      };

      try {
        this.sendCtaderMessage(message, requestPayloadType, clientMsgId);
        this.ws.on('message', messageHandler);
      } catch (error: any) {
        clearTimeout(timeoutId);
        reject(new Error(`Failed to send message: ${error?.message || 'Unknown error'}`));
      }
    });
  }

  public async getDealList(ctidTraderAccountId: number, fromTimestamp: number, toTimestamp: number): Promise<ProtoOADealListRes> {
    if (!this.ws) {
      throw new Error('WebSocket not connected.');
    }

    const allDeals: any[] = []; // Array to accumulate deals
    const ONE_WEEK_MILLIS = 604800000;
    const RATE_LIMIT_DELAY = 200; // 5 requests per second (1000ms / 5 = 200ms delay)

    let currentFrom = fromTimestamp;

    while (currentFrom < toTimestamp) {
      const currentTo = Math.min(currentFrom + ONE_WEEK_MILLIS, toTimestamp);

      const dealListReq = ProtoOADealListReq.create({
        ctidTraderAccountId,
        fromTimestamp: currentFrom,
        toTimestamp: currentTo,
      });

      try {
        const responsePayload = await this.sendAndAwaitResponse(
          dealListReq,
          ProtoOAPayloadType.PROTO_OA_DEAL_LIST_REQ,
          ProtoOAPayloadType.PROTO_OA_DEAL_LIST_RES
        );
        const dealListRes = ProtoOADealListRes.decode(responsePayload);
        allDeals.push(...dealListRes.deal);
        console.log(`Received ${dealListRes.deal.length} deals for ${ctidTraderAccountId} from ${currentFrom} to ${currentTo}`);
      } catch (error) {
        console.error(`Error fetching deals for account ${ctidTraderAccountId}:`, error);
        throw error;
      }

      currentFrom = currentTo;
      if (currentFrom < toTimestamp) {
        await new Promise(res => setTimeout(res, RATE_LIMIT_DELAY)); // Apply throttling
      }
    }

    return ProtoOADealListRes.create({ deal: allDeals });
  }

  public async getTrader(ctidTraderAccountId: number): Promise<ProtoOATraderRes> {
    return new Promise((resolve, reject) => {
      if (!this.ws) {
        return reject(new Error('WebSocket not connected.'));
      }

      const traderReq = ProtoOATraderReq.create({
        ctidTraderAccountId,
      });

      const clientMsgId = this.generateClientMsgId();
      this.sendCtaderMessage(traderReq, ProtoOAPayloadType.PROTO_OA_TRADER_REQ, clientMsgId);

      const messageHandler = (event: WebSocket.MessageEvent) => {
        const buffer = new Uint8Array(event.data as ArrayBuffer);
        const decodedMessage = ProtoMessage.decode(buffer);

        if (decodedMessage.clientMsgId === clientMsgId) {
          if (decodedMessage.payloadType === ProtoOAPayloadType.PROTO_OA_TRADER_RES) {
            const traderRes = ProtoOATraderRes.decode(decodedMessage.payload);
            console.log(`Trader details for account ${ctidTraderAccountId} received:`, traderRes);
            this.ws?.off('message', messageHandler);
            resolve(traderRes);
          } else if (decodedMessage.payloadType === ProtoOAPayloadType.ERROR_RES) {
            const errorRes = ProtoErrorRes.decode(decodedMessage.payload);
            console.error(`Get trader details for account ${ctidTraderAccountId} failed:`, errorRes);
            this.ws?.off('message', messageHandler);
            reject(new Error(`cTrader Get Trader Error: ${errorRes.description}`));
          }
        }
      };

      this.ws.on('message', messageHandler);
    });
  }

  public async getAccountList(accessToken: string): Promise<ProtoOAGetAccountListByAccessTokenRes> {
    return new Promise((resolve, reject) => {
      if (!this.ws) {
        return reject(new Error('WebSocket not connected.'));
      }

      const accountListReq = ProtoOAGetAccountListByAccessTokenReq.create({
        accessToken,
      });

      const clientMsgId = this.generateClientMsgId();
      this.sendCtaderMessage(accountListReq, ProtoOAPayloadType.PROTO_OA_GET_ACCOUNTS_BY_ACCESS_TOKEN_REQ, clientMsgId);

      const messageHandler = (event: WebSocket.MessageEvent) => {
        const buffer = new Uint8Array(event.data as ArrayBuffer);
        const decodedMessage = ProtoMessage.decode(buffer);

        if (decodedMessage.clientMsgId === clientMsgId) {
          if (decodedMessage.payloadType === ProtoOAPayloadType.PROTO_OA_GET_ACCOUNTS_BY_ACCESS_TOKEN_RES) {
            const accountListRes = ProtoOAGetAccountListByAccessTokenRes.decode(decodedMessage.payload);
            console.log('Account list received:', accountListRes);
            this.ws?.off('message', messageHandler);
            resolve(accountListRes);
          } else if (decodedMessage.payloadType === ProtoOAPayloadType.ERROR_RES) {
            const errorRes = ProtoErrorRes.decode(decodedMessage.payload);
            console.error('Get account list failed:', errorRes);
            this.ws?.off('message', messageHandler);
            reject(new Error(`cTrader Get Account List Error: ${errorRes.description}`));
          }
        }
      };

      this.ws.on('message', messageHandler);
    });
  }
}
