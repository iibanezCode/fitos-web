// Variant names of the shared components. The prop types derive from these arrays, so the
// catalog (app/catalog) renders every variant. Kept apart from the client components so that
// server modules can read them.
export const BUTTON_VARIANTS = ["primary", "secondary", "tertiary", "danger"] as const;
export type ButtonVariant = (typeof BUTTON_VARIANTS)[number];

/** Raised by default, quiet in list rows, primary (the solid action colour) for the one main icon action, such as sending. */
export const ICON_BUTTON_VARIANTS = ["raised", "quiet", "primary"] as const;
export type IconButtonVariant = (typeof ICON_BUTTON_VARIANTS)[number];

export const CARD_VARIANTS = ["carved", "raised", "flat"] as const;
export type CardVariant = (typeof CARD_VARIANTS)[number];

/** A button row selects (its title and detail are the button); a selected row is raised. */
export const LIST_ROW_VARIANTS = ["plain", "action", "link", "button", "selected"] as const;
export type ListRowVariant = (typeof LIST_ROW_VARIANTS)[number];

export const STAT_SIZES = ["hero", "compact"] as const;
export type StatSize = (typeof STAT_SIZES)[number];

/**
 * Within or over the maximum; over turns the fill to the attention color (the caller's text says so).
 * A goal meter (sessions of the week, the weight goal) is reached at or past its maximum: full, in
 * the action color, never over.
 */
export const METER_VARIANTS = ["within", "over", "reached"] as const;
export type MeterVariant = (typeof METER_VARIANTS)[number];

/** Links navigate (aria-current); buttons switch a view (aria-pressed). */
export const SEGMENTED_VARIANTS = ["buttons", "links"] as const;
export type SegmentedVariant = (typeof SEGMENTED_VARIANTS)[number];

export const BADGE_TONES = ["positive", "estimate", "caution", "neutral", "error", "count"] as const;
export type BadgeTone = (typeof BADGE_TONES)[number];

/** Static for sources and change pills; selectable for filters. */
export const CHIP_VARIANTS = ["static", "selectable"] as const;
export type ChipVariant = (typeof CHIP_VARIANTS)[number];

export const CALLOUT_TONES = ["info", "caution", "error", "estimate"] as const;
export type CalloutTone = (typeof CALLOUT_TONES)[number];

/** The confirming action of a ConfirmDialog: danger when destructive. */
export const CONFIRM_TONES = ["danger", "primary"] as const;
export type ConfirmTone = (typeof CONFIRM_TONES)[number];

/** Fills of the generated avatar, each with text-primary initials; chosen from the name, never a status. */
export const AVATAR_TONES = ["sage", "terracotta", "sand"] as const;
export type AvatarTone = (typeof AVATAR_TONES)[number];

/** Sizes of the avatar: md (40 px) in the top bar and in lists, lg (64 px) on profiles. */
export const AVATAR_SIZES = ["md", "lg"] as const;
export type AvatarSize = (typeof AVATAR_SIZES)[number];

/** What a Timer shows: running (with the static dot), paused, or not started. */
export const TIMER_STATES = ["running", "paused", "idle"] as const;
export type TimerState = (typeof TIMER_STATES)[number];

/** The shape a skeleton follows: a whole page, one card, a list of rows or two lines of text. */
export const SKELETON_VARIANTS = ["page", "card", "list", "lines"] as const;
export type SkeletonVariant = (typeof SKELETON_VARIANTS)[number];
