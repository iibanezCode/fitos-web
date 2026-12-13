import { cx } from "./classes";
import "./ui.css";
import { AVATAR_TONES, type AvatarSize, type AvatarTone } from "./variants";

/** The initials of a name: the first letter of its first and last words, upper case. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const first = [...words[0]][0];
  const last = words.length > 1 ? [...words[words.length - 1]][0] : "";
  return (first + last).toLocaleUpperCase("es-ES");
}

/** The tone of a name: always the same for the same name, never a status. */
export function avatarTone(name: string): AvatarTone {
  let sum = 0;
  for (const letter of name) sum += letter.codePointAt(0)!;
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

const PIXELS: Record<AvatarSize, number> = { md: 40, lg: 64 };

/**
 * Generated initials on a token fill (DESIGN.md «Page structure»), raised small: 40 px (md) as the
 * face of the profile control and in lists, 64 px (lg) on profiles. The tone follows the name; the
 * initials are computed from it unless the caller gives them (the community contract's own rule).
 * An svg, decorative: the control around it carries the name.
 */
export function Avatar({ name, initials: given, size = "md" }: { name: string; initials?: string; size?: AvatarSize }) {
  const pixels = PIXELS[size];
  return (
    <svg className={cx("ui-avatar", `ui-avatar--${avatarTone(name)}`, `ui-avatar--${size}`)} width={pixels} height={pixels} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <circle className="ui-avatar-fill" cx="20" cy="20" r="20" />
      <text className="ui-avatar-initials" x="20" y="20" textAnchor="middle" dominantBaseline="central">
        {given ?? initials(name)}
      </text>
    </svg>
  );
}
