import {
  ActivityHandler,
  TurnContext,
  MessageFactory,
  CardFactory,
  type BotState,
  type StatePropertyAccessor,
  ConversationState,
  UserState,
} from 'botbuilder';
import { v4 as uuidv4 } from 'uuid';
import {
  isDeviceActionIntent,
  MIN_INTENT_CONFIDENCE,
  MAX_CALL_DURATION_SECONDS,
} from '@teams-it-bot/shared';
import type { CallSession, SupportIntent } from '@teams-it-bot/shared';
import type { MCPClient } from '../services/mcp-client.js';
import type { SpeechService } from '../services/speech-service.js';
import { buildDeviceActionCard } from './cards/device-action-card.js';
import { buildInformationalCard } from './cards/informational-card.js';
import { buildEscalationCard } from './cards/escalation-card.js';

interface ConversationData {
  sessionId: string;
  sessionStart: string;
  userId: string;
  userDisplayName: string;
  intentsHandled: Array<{ intent: string; timestamp: string; resolved: boolean }>;
  escalated: boolean;
}

const CONFIRMATION_ACTIONS = new Set(['restart_machine', 'remote_wipe', 'disable_device']);

export class ITSupportBot extends ActivityHandler {
  private conversationDataAccessor: StatePropertyAccessor<ConversationData>;

  constructor(
    private readonly mcpClient: MCPClient,
    private readonly speechService: SpeechService,
    private readonly conversationState: ConversationState,
    private readonly userState: UserState,
  ) {
    super();

    this.conversationDataAccessor =
      conversationState.createProperty<ConversationData>('conversationData');

    // ── Message handler ──────────────────────────────────────────────────────
    this.onMessage(async (context, next) => {
      await this.handleMessage(context);
      await next();
    });

    // ── Member added ─────────────────────────────────────────────────────────
    this.onMembersAdded(async (context, next) => {
      for (const member of context.activity.membersAdded ?? []) {
        if (member.id !== context.activity.recipient.id) {
          await context.sendActivity(
            MessageFactory.text(
              "Hello! I'm your IT Support assistant. I can help you restart your machine, " +
                'reset passwords, troubleshoot VPN, and much more. How can I help you today?',
            ),
          );
        }
      }
      await next();
    });

    // ── Call connected (voice) ───────────────────────────────────────────────
    this.onEventActivity(async (context, next) => {
      if (context.activity.name === 'callConnected') {
        await this.initSession(context);
        await context.sendActivity(
          MessageFactory.text('IT Support, how can I help you today?'),
        );
      }
      if (context.activity.name === 'callDisconnected') {
        await this.finalizeSession(context);
      }
      await next();
    });
  }

  // ── State persistence ───────────────────────────────────────────────────────

  override async run(context: TurnContext): Promise<void> {
    await super.run(context);
    await this.conversationState.saveChanges(context);
    await this.userState.saveChanges(context);
  }

  // ── Core message handler ────────────────────────────────────────────────────

  private async handleMessage(context: TurnContext): Promise<void> {
    const activity = context.activity;

    // Audio attachment – transcribe via Speech Services
    let utterance = activity.text ?? '';
    if (!utterance && activity.attachments?.length) {
      const audioAttachment = activity.attachments.find(
        (a) => a.contentType === 'audio/wav' || a.contentType === 'audio/pcm',
      );
      if (audioAttachment?.contentUrl) {
        const response = await fetch(audioAttachment.contentUrl);
        const buffer = Buffer.from(await response.arrayBuffer());
        const stt = await this.speechService.speechToText(buffer);
        utterance = stt.text;
        if (!utterance) {
          await context.sendActivity("I didn't catch that. Could you please repeat?");
          return;
        }
      }
    }

    if (!utterance.trim()) return;

    const data = await this.getOrCreateSession(context);

    // Check for session timeout
    const elapsed =
      (Date.now() - new Date(data.sessionStart).getTime()) / 1000;
    if (elapsed > MAX_CALL_DURATION_SECONDS) {
      await this.escalateSession(context, data, 'Maximum session duration reached.');
      return;
    }

    // Classify intent via MCP
    let classification;
    try {
      classification = await this.mcpClient.classifyIntent(
        utterance,
        data.userId,
        data.sessionId,
        activity.conversation.id,
      );
    } catch (err) {
      console.error('[Bot] MCP classify_intent failed:', err);
      await context.sendActivity(
        "I'm having trouble processing your request right now. Let me connect you with a live agent.",
      );
      await this.escalateSession(context, data, 'MCP classification error');
      return;
    }

    if (classification.confidence < MIN_INTENT_CONFIDENCE) {
      await this.escalateSession(context, data, 'Low confidence classification');
      return;
    }

    await this.dispatchIntent(context, data, classification.intent, classification);
  }

  // ── Intent dispatch ─────────────────────────────────────────────────────────

  private async dispatchIntent(
    context: TurnContext,
    data: ConversationData,
    intent: SupportIntent,
    classification: { intent: SupportIntent; confidence: number; entities: Array<{ type: string; value: string; startIndex: number; endIndex: number }> },
  ): Promise<void> {
    if (isDeviceActionIntent(intent)) {
      if (CONFIRMATION_ACTIONS.has(intent)) {
        // Send confirmation Adaptive Card before executing high-risk actions
        const confirmCard = buildDeviceActionCard(intent, 'pending');
        await context.sendActivity(
          MessageFactory.attachment(CardFactory.adaptiveCard(confirmCard)),
        );
        // The user's next message ("confirm" / "cancel") is handled in subsequent turns
        return;
      }

      try {
        const deviceEntity = classification.entities.find((e) => e.type === 'deviceId');
        const result = await this.mcpClient.executeDeviceAction(
          intent,
          deviceEntity?.value ?? 'my_device',
          data.userId,
          data.userId,
          data.sessionId,
        );

        const card = buildDeviceActionCard(intent, result.success ? 'success' : 'error', result.message);
        await context.sendActivity(
          MessageFactory.attachment(CardFactory.adaptiveCard(card)),
        );
        data.intentsHandled.push({ intent, timestamp: new Date().toISOString(), resolved: result.success });
      } catch (err) {
        console.error('[Bot] Device action failed:', err);
        await context.sendActivity("I wasn't able to complete that action. A support ticket has been created.");
        data.intentsHandled.push({ intent, timestamp: new Date().toISOString(), resolved: false });
      }
    } else {
      try {
        const response = await this.mcpClient.getInformationalResponse(
          intent,
          data.userId,
          data.sessionId,
          classification.entities,
        );
        const card = buildInformationalCard(response);
        await context.sendActivity(
          MessageFactory.attachment(CardFactory.adaptiveCard(card)),
        );
        if (response.escalationRequired) {
          await this.escalateSession(context, data, 'Escalation required by knowledge base');
          return;
        }
        data.intentsHandled.push({ intent, timestamp: new Date().toISOString(), resolved: true });
      } catch (err) {
        console.error('[Bot] Informational response failed:', err);
        await context.sendActivity("I'm having trouble finding that information right now. Let me get you a live agent.");
        await this.escalateSession(context, data, 'Informational handler error');
      }
    }

    await this.conversationDataAccessor.set(context, data);
  }

  // ── Session management ──────────────────────────────────────────────────────

  private async getOrCreateSession(context: TurnContext): Promise<ConversationData> {
    let data = await this.conversationDataAccessor.get(context);
    if (!data || !data.sessionId) {
      data = await this.initSession(context);
    }
    return data;
  }

  private async initSession(context: TurnContext): Promise<ConversationData> {
    const userId =
      context.activity.from.aadObjectId ??
      context.activity.from.id ??
      'unknown';
    const data: ConversationData = {
      sessionId: uuidv4(),
      sessionStart: new Date().toISOString(),
      userId,
      userDisplayName: context.activity.from.name ?? '',
      intentsHandled: [],
      escalated: false,
    };
    await this.conversationDataAccessor.set(context, data);
    return data;
  }

  private async finalizeSession(context: TurnContext): Promise<void> {
    const data = await this.conversationDataAccessor.get(context);
    if (!data) return;

    try {
      await this.mcpClient.logCallEvent({
        sessionId: data.sessionId,
        userId: data.userId,
        userDisplayName: data.userDisplayName,
        conversationId: context.activity.conversation.id,
        startTime: new Date(data.sessionStart),
        endTime: new Date(),
        status: 'completed',
        intentsHandled: data.intentsHandled.map((h) => ({
          intent: h.intent as SupportIntent,
          timestamp: new Date(h.timestamp),
          resolved: h.resolved,
        })),
        escalated: data.escalated,
      });
    } catch (err) {
      console.error('[Bot] Failed to log call session:', err);
    }
  }

  private async escalateSession(
    context: TurnContext,
    data: ConversationData,
    reason: string,
  ): Promise<void> {
    data.escalated = true;
    data.intentsHandled.push({
      intent: 'general_it_help',
      timestamp: new Date().toISOString(),
      resolved: false,
    });
    await this.conversationDataAccessor.set(context, data);

    const card = buildEscalationCard(reason);
    await context.sendActivity(
      MessageFactory.attachment(CardFactory.adaptiveCard(card)),
    );
  }
}
