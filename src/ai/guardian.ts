import { askLines } from '@/ai/client';
import type { Npc } from '@/entities/Npc';

export interface GuardianContext {
  npcName: string;
  levelId: string;
  levelName: string;
  theme: string;
  hasRelays: boolean;
  deaths: number;
  authoredFallback: string[];
}

export interface GuardianResult {
  lines: string[];
  source: 'ai' | 'fallback';
}

/**
 * Deterministic offline guidance so the game remains complete and responsive
 * when no local/remote LLM gateway is available.
 */
export function buildOfflineFallbackLines(ctx: GuardianContext): string[] {
  if (ctx.deaths >= 2) {
    if (ctx.hasRelays) {
      return [
        `${ctx.levelName} tests your timing — pulse relays with E right before jumping.`,
        'Watch for the amber flicker; it signals 1.5s before bridges fade.',
        'Land at the glowing obelisk to anchor your checkpoint.',
      ];
    }
    return [
      `Take your time in ${ctx.levelName}; hold jump longer for higher arcs.`,
      'Stomp patrolling enemies from above to bounce safely across gaps.',
    ];
  }

  return ctx.authoredFallback.length > 0
    ? ctx.authoredFallback
    : [`Welcome to ${ctx.levelName}. Stay sharp and watch your footing.`];
}

/**
 * Requests contextual NPC dialogue in the background and falls back cleanly
 * to deterministic lines if the AI endpoint is offline or returns nothing.
 */
export async function fetchGuardianLines(ctx: GuardianContext): Promise<GuardianResult> {
  const prompt = [
    `You are ${ctx.npcName}, an ancient guardian in the retro platformer Decodify.`,
    `The player is in stage ${ctx.levelId} "${ctx.levelName}" (theme: ${ctx.theme}).`,
    ctx.hasRelays
      ? 'This stage features Harmonic Relays (press E) that solidify temporary Phase Bridges.'
      : 'This stage features platforming gaps, springs, and patrolling enemies.',
    ctx.deaths >= 2
      ? `The player has fallen ${ctx.deaths} times here; offer encouraging, practical advice.`
      : 'Give atmospheric lore and one concise gameplay tip.',
    'Write 3 short lines (max 12 words each). No quotes, no numbering.',
  ].join(' ');

  const aiLines = await askLines(prompt, {
    system: 'Keep lines under 12 words each. Plain text lines only.',
    temperature: 0.6,
  });

  if (aiLines && aiLines.length > 0) {
    return {
      lines: aiLines.slice(0, 3).map((line) => line.slice(0, 90)),
      source: 'ai',
    };
  }

  return {
    lines: buildOfflineFallbackLines(ctx),
    source: 'fallback',
  };
}

/**
 * Non-blocking helper called from GameScene. Never awaits in the game loop.
 */
export function attachGuardianGuidance(npc: Npc, ctx: GuardianContext): void {
  // Apply immediate deterministic fallback (e.g. death-aware tip) right away.
  const fallback = buildOfflineFallbackLines(ctx);
  if (ctx.deaths >= 2) {
    npc.setLines(fallback);
  }

  void fetchGuardianLines(ctx)
    .then((result) => {
      if (result.source === 'ai' && npc.active) {
        npc.setLines(result.lines);
      }
    })
    .catch(() => {
      // Never leak unhandled rejections if anything unexpected fails.
    });
}
