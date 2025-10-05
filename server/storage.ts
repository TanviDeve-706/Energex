import { 
  users,
  energyOffers,
  energyTransactions,
  energyGeneration,
  notifications,
  type User, 
  type InsertUser, 
  type EnergyOffer, 
  type InsertEnergyOffer,
  type EnergyTransaction,
  type InsertEnergyTransaction,
  type EnergyGeneration,
  type InsertEnergyGeneration,
  type Notification,
  type InsertNotification
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByWalletAddress(walletAddress: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<Omit<User, 'id' | 'createdAt'>>): Promise<User>;
  updateUserWallet(id: string, walletAddress: string): Promise<User>;
  updateUserBalance(id: string, newBalance: string): Promise<User>;

  // Energy offer methods
  getEnergyOffers(limit?: number): Promise<EnergyOffer[]>;
  getEnergyOffer(id: string): Promise<EnergyOffer | undefined>;
  getOffersBySeller(sellerId: string): Promise<EnergyOffer[]>;
  createEnergyOffer(offer: InsertEnergyOffer): Promise<EnergyOffer>;
  updateOfferStatus(id: string, isActive: boolean): Promise<EnergyOffer>;

  // Transaction methods
  getTransactions(userId?: string, limit?: number): Promise<EnergyTransaction[]>;
  createTransaction(transaction: InsertEnergyTransaction): Promise<EnergyTransaction>;
  updateTransactionStatus(id: string, status: string, transactionHash?: string, blockNumber?: number): Promise<EnergyTransaction>;

  // Energy generation methods
  getEnergyGeneration(userId: string): Promise<EnergyGeneration | undefined>;
  updateEnergyGeneration(userId: string, generation: InsertEnergyGeneration): Promise<EnergyGeneration>;

  // Notification methods
  getNotifications(userId: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationAsRead(id: string): Promise<Notification>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByWalletAddress(walletAddress: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.walletAddress, walletAddress));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser & { ethBalance?: string }): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        ...insertUser,
        walletAddress: insertUser.walletAddress || null,
        userType: insertUser.userType || "consumer",
        ethBalance: insertUser.ethBalance || "0",
      })
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<Omit<User, 'id' | 'createdAt'>>): Promise<User> {
    const [user] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    
    if (!user) throw new Error("User not found");
    return user;
  }

  async updateUserWallet(id: string, walletAddress: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ walletAddress })
      .where(eq(users.id, id))
      .returning();
    
    if (!user) throw new Error("User not found");
    return user;
  }

  async updateUserBalance(id: string, newBalance: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ethBalance: newBalance })
      .where(eq(users.id, id))
      .returning();
    
    if (!user) throw new Error("User not found");
    return user;
  }

  async getEnergyOffers(limit = 50): Promise<EnergyOffer[]> {
    const offers = await db
      .select({
        id: energyOffers.id,
        sellerId: energyOffers.sellerId,
        energyAmount: energyOffers.energyAmount,
        pricePerKwh: energyOffers.pricePerKwh,
        energyType: energyOffers.energyType,
        location: energyOffers.location,
        isActive: energyOffers.isActive,
        contractAddress: energyOffers.contractAddress,
        transactionHash: energyOffers.transactionHash,
        createdAt: energyOffers.createdAt,
      })
      .from(energyOffers)
      .innerJoin(users, eq(energyOffers.sellerId, users.id))
      .where(and(
        eq(energyOffers.isActive, true),
        eq(users.userType, 'prosumer')
      ))
      .orderBy(desc(energyOffers.createdAt))
      .limit(limit);
    return offers;
  }

  async getEnergyOffer(id: string): Promise<EnergyOffer | undefined> {
    const [offer] = await db
      .select({
        id: energyOffers.id,
        sellerId: energyOffers.sellerId,
        energyAmount: energyOffers.energyAmount,
        pricePerKwh: energyOffers.pricePerKwh,
        energyType: energyOffers.energyType,
        location: energyOffers.location,
        isActive: energyOffers.isActive,
        contractAddress: energyOffers.contractAddress,
        transactionHash: energyOffers.transactionHash,
        createdAt: energyOffers.createdAt,
      })
      .from(energyOffers)
      .innerJoin(users, eq(energyOffers.sellerId, users.id))
      .where(and(
        eq(energyOffers.id, id),
        eq(users.userType, 'prosumer')
      ));
    return offer || undefined;
  }

  async getOffersBySeller(sellerId: string): Promise<EnergyOffer[]> {
    const offers = await db
      .select()
      .from(energyOffers)
      .where(eq(energyOffers.sellerId, sellerId));
    return offers;
  }

  async createEnergyOffer(insertOffer: InsertEnergyOffer): Promise<EnergyOffer> {
    const [offer] = await db
      .insert(energyOffers)
      .values({
        ...insertOffer,
        location: insertOffer.location || null,
        isActive: true,
        contractAddress: null,
        transactionHash: null,
      })
      .returning();
    return offer;
  }

  async updateOfferStatus(id: string, isActive: boolean): Promise<EnergyOffer> {
    const [offer] = await db
      .update(energyOffers)
      .set({ isActive })
      .where(eq(energyOffers.id, id))
      .returning();
    
    if (!offer) throw new Error("Offer not found");
    return offer;
  }

  async getTransactions(userId?: string, limit = 50): Promise<EnergyTransaction[]> {
    if (userId) {
      const transactions = await db
        .select()
        .from(energyTransactions)
        .where(or(
          eq(energyTransactions.buyerId, userId),
          eq(energyTransactions.sellerId, userId)
        ))
        .orderBy(desc(energyTransactions.createdAt))
        .limit(limit);
      return transactions;
    }

    const transactions = await db
      .select()
      .from(energyTransactions)
      .orderBy(desc(energyTransactions.createdAt))
      .limit(limit);
    
    return transactions;
  }

  async createTransaction(insertTransaction: InsertEnergyTransaction): Promise<EnergyTransaction> {
    const [transaction] = await db
      .insert(energyTransactions)
      .values({
        ...insertTransaction,
        status: "pending",
        transactionHash: insertTransaction.transactionHash || null,
        blockNumber: insertTransaction.blockNumber || null,
      })
      .returning();
    return transaction;
  }

  async updateTransactionStatus(
    id: string, 
    status: string, 
    transactionHash?: string, 
    blockNumber?: number
  ): Promise<EnergyTransaction> {
    const [transaction] = await db
      .update(energyTransactions)
      .set({
        status,
        transactionHash: transactionHash || null,
        blockNumber: blockNumber || null,
      })
      .where(eq(energyTransactions.id, id))
      .returning();
    
    if (!transaction) throw new Error("Transaction not found");
    return transaction;
  }

  async getEnergyGeneration(userId: string): Promise<EnergyGeneration | undefined> {
    const [generation] = await db
      .select()
      .from(energyGeneration)
      .where(eq(energyGeneration.userId, userId));
    return generation || undefined;
  }

  async updateEnergyGeneration(userId: string, insertGeneration: InsertEnergyGeneration): Promise<EnergyGeneration> {
    const existing = await this.getEnergyGeneration(userId);
    
    if (existing) {
      const [updated] = await db
        .update(energyGeneration)
        .set({
          ...insertGeneration,
          userId,
        })
        .where(eq(energyGeneration.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(energyGeneration)
        .values({
          ...insertGeneration,
          userId,
        })
        .returning();
      return created;
    }
  }

  async getNotifications(userId: string): Promise<Notification[]> {
    const notifs = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
    return notifs;
  }

  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const [notification] = await db
      .insert(notifications)
      .values(insertNotification)
      .returning();
    return notification;
  }

  async markNotificationAsRead(id: string): Promise<Notification> {
    const [notification] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id))
      .returning();
    
    if (!notification) throw new Error("Notification not found");
    return notification;
  }
}

export const storage = new DatabaseStorage();