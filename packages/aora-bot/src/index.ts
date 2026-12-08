export { AORA_BOT_STYLE_ID, aoraBotStyleCssr, useAoraBotStyle } from './components/aora-bot/aora-bot.cssr'
export { default as AoraBot } from './components/aora-bot/AoraBot.vue'
export { default as AoraBotAppearanceProvider } from './components/aora-bot/AoraBotAppearanceProvider.vue'
export type {
  AoraBotAppearance,
  AoraBotEmits,
  AoraBotInstance,
  AoraBotProps,
  UseAoraBotOptions,
  UseAoraBotReturns,
} from './components/aora-bot/types'
export { AORA_BADGE_STYLE_ID, aoraBadgeStyleCssr, useAoraBadgeStyle } from './components/badge/badge.cssr'
export { default as Badge } from './components/badge/Badge.vue'
export { BADGE_MAX } from './components/badge/types'
export type { BadgeProps, StatusTone } from './components/badge/types'
export { AORA_CHARACTER_STYLE_ID, aoraCharacterStyleCssr, useAoraCharacterStyle } from './components/character/character.cssr'
export { default as Character } from './components/character/Character.vue'
export { default as CharacterGroup } from './components/character/CharacterGroup.vue'
export { GROUP_MAX_VISIBLE, groupMetrics, groupMetricsForPx, layoutCharacterGroup, participantsFromMembers, STACK_OVERLAP } from './components/character/group'
export type { Participants, StackLayout, StackLayoutOptions, StackMetrics } from './components/character/group'
export {
  agentColor,
  agentFace,
  agentNose,
  agentShape,
  CHARACTER_SIZES,
  characterStateForAgent,
  hasPicture,
  isGroup,
} from './components/character/identity'
export type { AgentActivity, AgentLike, CharacterSize } from './components/character/identity'
export type { CharacterGroupProps, CharacterProps } from './components/character/types'
export { useAoraBot } from './composables/use-aora-bot'

export { useAoraBotAppearance } from './composables/use-aora-bot-appearance'

export type {
  AutoPauseOptions,
  CastId,
  CharacterController,
  CharacterOptions,
  CharacterState,
  ColorId,
  EmotionId,
  FaceStyle,
  FaceTune,
  HudSpec,
  InkPaint,
  NoseId,
  Pose,
  PoseHome,
  ShapeId,
  StyleId,
  StyleVariant,
} from '@aora-bot/engine'
