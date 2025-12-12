import { FirestoreDataConverter, DocumentData, QueryDocumentSnapshot, Timestamp, serverTimestamp } from 'firebase/firestore';
import { UserProfile, Trade, Note, TableData, Diagram } from '@/lib/types';

const toDate = (timestamp: any): Date | undefined => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  if (typeof timestamp === 'string') {
    return new Date(timestamp);
  }
  return undefined;
};

export const userProfileConverter: FirestoreDataConverter<UserProfile> = {
  toFirestore(profile: UserProfile): DocumentData {
    const { uid, ...data } = profile;
    return data;
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options): UserProfile {
    const data = snapshot.data(options);
    return {
      uid: snapshot.id,
      email: data.email,
      displayName: data.displayName,
      photoURL: data.photoURL,
      username: data.username,
      country: data.country,
      currency: data.currency,
      accountBalance: data.accountBalance,
      defaultSymbol: data.defaultSymbol,
      tradingPlan: data.tradingPlan,
      riskManagementStrategy: data.riskManagementStrategy,
      hasCompletedOnboarding: data.hasCompletedOnboarding,
      hasCompletedAnalyticsTour: data.hasCompletedAnalyticsTour,
      hasCompletedDashboardTour: data.hasCompletedDashboardTour,
      hasCompletedJournalTour: data.hasCompletedJournalTour,
      hasCompletedBacktestingTour: data.hasCompletedBacktestingTour,
      hasCompletedSettingsTour: data.hasCompletedSettingsTour,
      analyticsLayout: data.analyticsLayout,
      achievements: data.achievements,
      lastLogin: toDate(data.lastLogin),
      plan: data.plan,
      createdAt: toDate(data.createdAt),
      updatedAt: toDate(data.updatedAt),
      aiCreditsLastRefill: toDate(data.aiCreditsLastRefill),
    };
  },
};

export const tradeConverter: FirestoreDataConverter<Trade> = {
  toFirestore(trade: Trade): DocumentData {
    const { id, ...data } = trade;
    return data;
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options): Trade {
    const data = snapshot.data(options);
    return {
      ...data,
      id: snapshot.id,
      dateTime: toDate(data.dateTime),
      createdAt: toDate(data.createdAt),
      updatedAt: toDate(data.updatedAt),
    } as Trade;
  },
};


export const noteConverter: FirestoreDataConverter<Note> = {
  toFirestore(note: Note): DocumentData {
    const { id, ...data } = note;
    return data;
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options): Note {
    const data = snapshot.data(options);
    return {
      ...data,
      id: snapshot.id,
      createdAt: toDate(data.createdAt),
      updatedAt: toDate(data.updatedAt),
    } as Note;
  },
};

export const tableConverter: FirestoreDataConverter<TableData> = {
  toFirestore(table: TableData): DocumentData {
    const { id, ...data } = table;
    // We don't want to save Date objects directly, convert to Timestamps or strings
    return {
      ...data,
      createdAt: table.createdAt ? Timestamp.fromDate(new Date(table.createdAt)) : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options): TableData {
    const data = snapshot.data(options);
    return {
      ...data,
      id: snapshot.id,
      createdAt: data.createdAt ? (data.createdAt as Timestamp).toDate() : new Date(),
      updatedAt: data.updatedAt ? (data.updatedAt as Timestamp).toDate() : new Date(),
    } as TableData;
  },
};

export const diagramConverter: FirestoreDataConverter<Diagram> = {
  toFirestore(diagram: Diagram): DocumentData {
    const { id, ...data } = diagram;
    return {
      ...data,
      createdAt: diagram.createdAt ? Timestamp.fromDate(new Date(diagram.createdAt)) : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options): Diagram {
    const data = snapshot.data(options);
    return {
      ...data,
      id: snapshot.id,
      createdAt: data.createdAt ? (data.createdAt as Timestamp).toDate() : new Date(),
      updatedAt: data.updatedAt ? (data.updatedAt as Timestamp).toDate() : new Date(),
    } as Diagram;
  },
};