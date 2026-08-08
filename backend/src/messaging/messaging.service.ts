import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { MessageSender, Prisma } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { StartConversationDto } from './dto/start-conversation.dto';

/** Contexte d'un utilisateur authentifié (HTTP ou WebSocket) */
export interface Actor {
  id: string;
  role: 'ADMIN' | 'VENDEUR' | 'CLIENT';
}

@Injectable()
export class MessagingService {
  private readonly logger = new Logger(MessagingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Conversations accessibles à l'acteur :
   * - Vendeur : toutes celles de ses boutiques
   * - Client : celles qu'il a initiées (userId)
   */
  async findConversations(actor: Actor) {
    const where: Prisma.ConversationWhereInput =
      actor.role === 'CLIENT'
        ? { userId: actor.id }
        : { boutique: { ownerId: actor.id } };

    return this.prisma.conversation.findMany({
      where,
      include: {
        boutique: { select: { id: true, name: true, slug: true } },
        _count: { select: { messages: true } },
      },
      orderBy: { lastMessageAt: 'desc' },
    });
  }

  /** Historique paginé (pagination par curseur : avant la date donnée) */
  async getMessages(
    actor: Actor,
    conversationId: string,
    cursor?: string,
    limit = 30,
  ) {
    await this.assertAccess(actor, conversationId);
    const where: Prisma.MessageWhereInput = {
      conversationId,
      ...(cursor ? { createdAt: { lt: new Date(cursor) } } : {}),
    };
    return this.prisma.message.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 100),
      select: {
        id: true,
        senderRole: true,
        sender: { select: { id: true, name: true } },
        content: true,
        readAt: true,
        createdAt: true,
      },
    });
  }

  /** Un client ouvre une conversation avec une boutique */
  async startConversation(
    actor: Actor,
    boutiqueId: string,
    dto: StartConversationDto,
  ) {
    const boutique = await this.prisma.boutique.findFirst({
      where: { id: boutiqueId, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!boutique) throw new NotFoundException('Boutique introuvable');

    // Réutilise une conversation existante du même client avec la boutique
    const existing = actor.role === 'CLIENT'
      ? await this.prisma.conversation.findFirst({
          where: { boutiqueId, userId: actor.id },
        })
      : null;
    if (existing) return existing;

    const conversation = await this.prisma.conversation.create({
      data: {
        boutiqueId,
        userId: actor.role === 'CLIENT' ? actor.id : null,
        clientName: dto.clientName,
        clientPhone: dto.clientPhone,
        lastMessageAt: new Date(),
      },
      include: { boutique: { select: { id: true, name: true, slug: true } } },
    });

    if (dto.firstMessage) {
      await this.addMessage(actor, conversation.id, dto.firstMessage);
    }
    return conversation;
  }

  /**
   * Persiste un message (historique garanti même si le destinataire est hors
   * ligne) puis le renvoie prêt à diffuser sur le WebSocket.
   *
   * Quand c'est un CLIENT qui écrit, le VENDEUR reçoit une notification
   * (cloche du dashboard) — jamais pour ses propres messages.
   */
  async addMessage(actor: Actor, conversationId: string, content: string) {
    await this.assertAccess(actor, conversationId);
    const conversation = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date() },
      include: {
        boutique: { select: { ownerId: true, id: true } },
      },
    });

    const message = await this.prisma.message.create({
      data: {
        conversationId,
        senderRole:
          actor.role === 'CLIENT' ? MessageSender.CLIENT : MessageSender.VENDEUR,
        senderId: actor.id,
        content,
      },
      select: {
        id: true,
        senderRole: true,
        sender: { select: { id: true, name: true } },
        content: true,
        readAt: true,
        createdAt: true,
      },
    });

    // Notification vendeur (fire-and-forget, jamais bloquant) : uniquement
    // quand le client écrit — le vendeur ne se notifie pas lui-même.
    if (actor.role === 'CLIENT') {
      void this.notifySellerNewMessage(conversation, content);
    }


    return {
      message,
      conversation: { id: conversation.id, boutiqueId: conversation.boutiqueId },
    };
  }

  /** Notification vendeur : nouveau message client (cloche du dashboard) */
  private async notifySellerNewMessage(
    conversation: {
      boutiqueId: string;
      boutique: { ownerId: string };
      clientName: string | null;
    },
    content: string,
  ) {
    try {
      await this.notificationsService.create(conversation.boutiqueId, {
        type: 'new_message',
        title: `Nouveau message de ${conversation.clientName ?? 'un client'}`,
        message: this.truncateMessage(content),
      });
    } catch (err) {
      this.logger.error(
        `[notifications] échec création nouveau message : ${(err as Error).message}`,
      );
    }
  }

  /** Tronque un message à 80 caractères SANS couper un emoji (code points) */
  private truncateMessage(content: string): string {
    const chars = Array.from(content);
    return chars.length > 80 ? `${chars.slice(0, 80).join('')}…` : content;
  }

  /** Marque les messages d'une conversation comme lus */
  async markRead(actor: Actor, conversationId: string) {
    await this.assertAccess(actor, conversationId);
    await this.prisma.message.updateMany({
      where: {
        conversationId,
        senderRole:
          actor.role === 'CLIENT' ? MessageSender.VENDEUR : MessageSender.CLIENT,
        readAt: null,
      },
      data: { readAt: new Date() },
    });
    return { success: true };
  }

  // ===== Helpers =====

  private async assertAccess(actor: Actor, conversationId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { boutique: { select: { ownerId: true } } },
    });
    if (!conversation) throw new NotFoundException('Conversation introuvable');
    const isVendeur = conversation.boutique.ownerId === actor.id;
    const isClient = conversation.userId === actor.id;
    if (!isVendeur && !isClient) {
      throw new ForbiddenException('Accès refusé à cette conversation');
    }
  }

}
