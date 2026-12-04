export { default as Badge } from './components/badge/Badge.vue'
export { default as Character } from './components/character/Character.vue'
export { default as CharacterGroup } from './components/character/CharacterGroup.vue'
export { default as AoraBot } from './components/core/AoraBot.vue'
export { default as AoraBotAppearanceProvider } from './components/core/AoraBotAppearanceProvider.vue'
export { useAoraBot } from './composables/use-aora-bot'
export { useAoraBotAppearance } from './composables/use-aora-bot-appearance'
export { AORA_BADGE_STYLE_ID, aoraBadgeStyleCssr, useAoraBadgeStyle } from './styles/badge'
export { AORA_CHARACTER_STYLE_ID, aoraCharacterStyleCssr, useAoraCharacterStyle } from './styles/character'
export { AORA_BOT_STYLE_ID, aoraBotStyleCssr, useAoraBotStyle } from './styles/core'
export { BADGE_MAX } from './types/badge'
export type { BadgeProps, StatusTone } from './types/badge'
export type { CharacterGroupProps, CharacterProps } from './types/character'
export type {
  AoraBotAppearance,
  AoraBotEmits,
  AoraBotInstance,
  AoraBotProps,
  UseAoraBotOptions,
  UseAoraBotReturns,
} from './types/core'
export { GROUP_MAX_VISIBLE, groupMetrics, groupMetricsForPx, layoutCharacterGroup, participantsFromMembers, STACK_OVERLAP } from './utils/character/group'
export type { Participants, StackLayout, StackLayoutOptions, StackMetrics } from './utils/character/group'
export {
  agentColor,
  agentFace,
  agentNose,
  agentShape,
  CHARACTER_SIZES,
  characterStateForAgent,
  hasPicture,
  isGroup,
} from './utils/character/identity'

export type { AgentActivity, AgentLike, CharacterSize } from './utils/character/identity'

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
