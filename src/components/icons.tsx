/**
 * Icons exported from the discover. Figma file (Iconly Pro set).
 *
 * Paths are the exact bytes from Figma — do not redraw them by hand. Fills are
 * switched to `currentColor` so a single icon adapts to whichever colour the
 * flooded page is using.
 *
 * Each icon keeps its designed viewBox (16, 24 or 32) because the set is not
 * drawn on one grid: the transport controls are 24, the accents 16, the play
 * glyph 32. Sizing is applied by the caller, per the design.
 */

type IconProps = { className?: string };

const evenOdd = { fillRule: "evenodd", clipRule: "evenodd" } as const;

export function PlayIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden className={className}>
      <path
        {...evenOdd}
        d="M23.4348 19.9194C20.6628 22.43 17.1988 24.6887 13.3868 26.2247C10.1428 27.5034 7.42543 25.9087 7.02676 22.7114C6.54143 17.998 6.55209 13.486 7.02676 9.27404C7.46143 5.95137 10.4548 4.54071 13.3868 5.77537C17.1402 7.31271 20.5068 9.39937 23.4348 12.0807C25.9362 14.346 25.9948 17.566 23.4348 19.9194Z"
      />
    </svg>
  );
}

/**
 * "Pause - Iconly Pro", from the `player` component set (11:2).
 *
 * Two stadium bars — the radius is exactly half the width, so the ends are
 * semicircles rather than rounded corners. Earlier this icon was drawn by hand
 * on the assumption the file only ever showed the play state; the redesigned
 * component set carries the real one, and it is taller and wider than the guess.
 */
export function PauseIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden className={className}>
      <rect x="6.4" y="4.6665" width="7.085" height="22.6667" rx="3.5427" />
      <rect x="18.5" y="4.6665" width="7.085" height="22.6667" rx="3.5427" />
    </svg>
  );
}

export function BackwardIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path
        {...evenOdd}
        d="M3.07084 9.76868C4.63384 8.34069 6.58784 7.05368 8.73884 6.17868C10.5678 5.45168 12.0998 6.35968 12.3258 8.17968C12.5988 10.8627 12.5928 13.4317 12.3258 15.8287C12.0798 17.7207 10.3908 18.5227 8.73884 17.8207C6.62084 16.9457 4.72184 15.7577 3.07084 14.2307C1.65984 12.9407 1.62584 11.1087 3.07084 9.76868Z"
      />
      <path
        {...evenOdd}
        d="M12.5421 9.76868C14.1051 8.34069 16.0601 7.05368 18.2101 6.17868C20.0391 5.45168 21.5711 6.35968 21.7971 8.17968C22.0701 10.8627 22.0641 13.4317 21.7971 15.8287C21.5511 17.7207 19.8641 18.5227 18.2101 17.8207C16.0921 16.9457 14.1941 15.7577 12.5421 14.2307C11.1321 12.9407 11.0971 11.1087 12.5421 9.76868Z"
      />
    </svg>
  );
}

export function ForwardIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path
        {...evenOdd}
        d="M20.929 9.76868C19.366 8.34069 17.412 7.05368 15.261 6.17868C13.432 5.45168 11.9 6.35968 11.674 8.17968C11.401 10.8627 11.407 13.4317 11.674 15.8287C11.92 17.7207 13.609 18.5227 15.261 17.8207C17.379 16.9457 19.278 15.7577 20.929 14.2307C22.34 12.9407 22.374 11.1087 20.929 9.76868Z"
      />
      <path
        {...evenOdd}
        d="M11.4573 9.76868C9.89431 8.34069 7.93931 7.05368 5.78931 6.17868C3.96031 5.45168 2.42831 6.35968 2.20231 8.17968C1.92931 10.8627 1.93531 13.4317 2.20231 15.8287C2.44831 17.7207 4.13531 18.5227 5.78931 17.8207C7.90731 16.9457 9.80531 15.7577 11.4573 14.2307C12.8673 12.9407 12.9023 11.1087 11.4573 9.76868Z"
      />
    </svg>
  );
}

/** "Replay-2" in Figma — used for the repeat toggle. */
export function RepeatIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className={className}>
      <path
        {...evenOdd}
        d="M8.11093 9.88799C8.30613 10.0833 8.30613 10.3999 8.11087 10.5951L6.7072 11.9987L8.11087 13.4019C8.30613 13.5971 8.3062 13.9137 8.11093 14.1091C7.91573 14.3043 7.59913 14.3044 7.4038 14.1091L5.6465 12.3523C5.55271 12.2585 5.50001 12.1314 5.5 11.9987C5.49999 11.8661 5.55268 11.7389 5.64646 11.6451L7.4038 9.88799C7.59907 9.69272 7.91567 9.69272 8.11093 9.88799Z"
      />
      <path
        {...evenOdd}
        d="M7.88987 1.8887C8.08507 1.6934 8.40167 1.69334 8.59701 1.88857L10.3543 3.64524C10.4481 3.739 10.5008 3.86618 10.5008 3.99881C10.5009 4.13144 10.4481 4.25863 10.3544 4.35241L8.59707 6.10974C8.40181 6.305 8.08521 6.305 7.88994 6.10974C7.69467 5.91448 7.69467 5.59789 7.88994 5.40263L9.29367 3.99892L7.89001 2.59581C7.69474 2.40058 7.69467 2.084 7.88987 1.8887Z"
      />
      <path
        {...evenOdd}
        d="M1.5 8C1.5 5.51525 3.51447 3.5 6 3.5H10C10.2761 3.5 10.5 3.72386 10.5 4C10.5 4.27614 10.2761 4.5 10 4.5H6C4.06687 4.5 2.5 6.06742 2.5 8C2.5 9.1142 3.02197 10.1049 3.83636 10.7475C4.05315 10.9185 4.09025 11.2329 3.91921 11.4497C3.74817 11.6665 3.43377 11.7036 3.21697 11.5325C2.17403 10.7097 1.5 9.43513 1.5 8Z"
      />
      <path
        {...evenOdd}
        d="M12.0808 4.5497C12.2518 4.33291 12.5662 4.29581 12.783 4.46685C13.826 5.28968 14.5 6.56429 14.5 7.9994C14.5 10.4849 12.4855 12.4994 10 12.4994H6C5.72386 12.4994 5.5 12.2755 5.5 11.9994C5.5 11.7233 5.72386 11.4994 6 11.4994H10C11.9332 11.4994 13.5 9.9326 13.5 7.9994C13.5 6.8852 12.978 5.89445 12.1637 5.25194C11.9469 5.0809 11.9097 4.76649 12.0808 4.5497Z"
      />
    </svg>
  );
}

export function ShuffleIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className={className}>
      <path
        {...evenOdd}
        d="M13.2719 3.84701L13.3123 3.84701C13.5885 3.84701 13.8123 4.07087 13.8123 4.34701C13.8123 4.62315 13.5885 4.84701 13.3123 4.84701C12.2989 4.84701 11.3305 4.85413 10.4492 5.25803C9.60047 5.64699 8.7664 6.44031 8.137 8.17027C7.4528 10.0519 6.64733 11.0945 5.66669 11.634C4.72329 12.1529 3.69716 12.1527 2.74102 12.1525C2.72272 12.1525 2.70444 12.1525 2.6862 12.1525C2.41005 12.1525 2.1862 11.9287 2.1862 11.6525C2.1862 11.3764 2.41005 11.1525 2.6862 11.1525C3.70702 11.1525 4.48592 11.1422 5.1847 10.7578C5.86431 10.384 6.55303 9.60007 7.1972 7.82853C7.89667 5.90597 8.889 4.87303 10.0325 4.34895C11.1283 3.84679 12.3006 3.84691 13.2719 3.84701Z"
      />
      <path
        {...evenOdd}
        d="M11.2793 2.31382C11.4746 2.11851 11.791 2.11851 11.9863 2.31366L13.6673 3.99433C13.7611 4.08808 13.8138 4.21536 13.8138 4.348C13.8138 4.48066 13.7611 4.60794 13.6673 4.70168L11.9863 6.3817C11.8835 6.48456 11.7467 6.53323 11.612 6.52769C11.4915 6.52281 11.3717 6.47414 11.2793 6.38186C11.084 6.18655 11.084 5.86998 11.2793 5.67466L12.6068 4.34784L11.2793 3.02102C11.084 2.82571 11.084 2.50914 11.2793 2.31382Z"
      />
      <path
        {...evenOdd}
        d="M13.2719 12.1527H13.3123C13.5885 12.1527 13.8123 11.9289 13.8123 11.6527C13.8123 11.3766 13.5885 11.1527 13.3123 11.1527C12.2989 11.1527 11.3305 11.1456 10.4492 10.7417C9.60047 10.3527 8.7664 9.55941 8.137 7.82948C7.4528 5.94789 6.64733 4.90518 5.66669 4.36574C4.72329 3.84678 3.69716 3.84699 2.74102 3.84718C2.72272 3.84718 2.70444 3.84718 2.6862 3.84718C2.41005 3.84718 2.1862 4.07104 2.1862 4.34718C2.1862 4.62333 2.41005 4.84718 2.6862 4.84718C3.70702 4.84718 4.48592 4.85752 5.1847 5.24192C5.86431 5.61576 6.55303 6.39964 7.1972 8.17121C7.89667 10.0937 8.889 11.1267 10.0325 11.6508C11.1283 12.1529 12.3006 12.1528 13.2719 12.1527Z"
      />
      <path
        {...evenOdd}
        d="M11.2793 13.686C11.4746 13.8813 11.791 13.8813 11.9863 13.6862L13.6673 12.0055C13.7611 11.9118 13.8138 11.7844 13.8138 11.6518C13.8138 11.5192 13.7611 11.3919 13.6673 11.2981L11.9863 9.6181C11.8835 9.51524 11.7467 9.46657 11.612 9.4721C11.4915 9.47704 11.3717 9.5257 11.2793 9.61797C11.084 9.8133 11.084 10.1298 11.2793 10.3252L12.6068 11.652L11.2793 12.9788C11.084 13.1741 11.084 13.4907 11.2793 13.686Z"
      />
    </svg>
  );
}

/**
 * "Songs wave" in Figma — the now-playing marker.
 *
 * `playing` sets the bars dancing, on the curves transcribed from Daniel's
 * Iconly Lottie export. The motion lives in `globals.css`; the classes below are
 * what bind each bar to its own curve.
 *
 * Bars carry an explicit class rather than being matched by `:nth-child`,
 * because the paths are in the exported drawing order — centre, then outward
 * alternately — while the curves are numbered left to right. Writing the mapping
 * on each path keeps it readable instead of hiding it in a selector index.
 */
export function SongsWaveIcon({ className, playing }: IconProps & { playing?: boolean }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden
      className={playing ? `dc-wave-bars ${className ?? ""}` : className}
    >
      <g className="dc-wave-group">
        <path className="dc-wave-b3" d="M16.0005 29.1763C15.2645 29.1763 14.6672 28.5789 14.6672 27.8429V4.15755C14.6672 3.42155 15.2645 2.82422 16.0005 2.82422C16.7365 2.82422 17.3339 3.42155 17.3339 4.15755V27.8429C17.3339 28.5789 16.7365 29.1763 16.0005 29.1763Z" />
        <path className="dc-wave-b2" d="M10.0212 24.9272C9.28522 24.9272 8.68789 24.3299 8.68789 23.5939V8.59115C8.68789 7.85515 9.28522 7.25781 10.0212 7.25781C10.7572 7.25781 11.3546 7.85515 11.3546 8.59115V23.5939C11.3546 24.3299 10.7572 24.9272 10.0212 24.9272Z" />
        <path className="dc-wave-b4" d="M20.6434 23.4077C20.6434 24.1437 21.2407 24.741 21.9767 24.741C22.7127 24.741 23.31 24.1437 23.31 23.4077V8.40501C23.31 7.66768 22.7127 7.07168 21.9767 7.07168C21.2407 7.07168 20.6434 7.66768 20.6434 8.40501V23.4077Z" />
        <path className="dc-wave-b5" d="M27.956 19.9512C27.22 19.9512 26.6227 19.3539 26.6227 18.6179V13.0033C26.6227 12.2673 27.22 11.6699 27.956 11.6699C28.692 11.6699 29.2893 12.2673 29.2893 13.0033V18.6179C29.2893 19.3539 28.692 19.9512 27.956 19.9512Z" />
        <path className="dc-wave-b1" d="M2.71055 18.9967C2.71055 19.7327 3.30788 20.3301 4.04388 20.3301C4.77988 20.3301 5.37721 19.7327 5.37721 18.9967V13.3807C5.37721 12.6448 4.77988 12.0475 4.04388 12.0475C3.30788 12.0475 2.71055 12.6448 2.71055 13.3807V18.9967Z" />
      </g>
    </svg>
  );
}

/** Stroked rather than filled — the only icon in the set drawn that way. */
export function ShareIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M6.74707 2.33333H5.34422C3.49374 2.33333 2.33333 3.64359 2.33333 5.49785V10.5021C2.33333 12.3564 3.48807 13.6667 5.34422 13.6667H10.6545C12.5113 13.6667 13.6667 12.3564 13.6667 10.5021V9.40593" />
      <path d="M10.6172 2.33333H13.6665V5.38263M13.6665 2.33333L8.91276 7.08707" />
    </svg>
  );
}

/**
 * "Volume high - Iconly Pro", from the `player` component set (11:2) — wedge
 * plus two rounded bars, on the 32 grid like the other player glyphs. The paths
 * are Figma's own geometry, each placed by the offset its vector carries in the
 * frame.
 *
 * The muted form is the one thing here with no counterpart in the file: the set
 * only draws the high state. The wedge is kept as-is and the two bars are
 * swapped for a cross, so the two forms share a silhouette.
 */
export function VolumeIcon({ className, muted }: IconProps & { muted?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden className={className}>
      <g transform="translate(2.3 5.3)">
        <path d="M10.9143 20.66C11.6036 21.0907 12.3569 21.308 13.1129 21.308C13.7609 21.308 14.4116 21.148 15.0276 20.828C16.4303 20.0974 17.3543 18.6427 17.4369 17.0427C17.7463 12.8027 17.7463 8.50403 17.4383 4.27073C17.3396 2.6494 16.4063 1.1934 15.0009 0.469396C13.6769 -0.213271 12.1876 -0.149271 10.9143 0.648062L6.91162 3.1494C6.56628 3.36673 6.06362 3.4574 5.56228 3.49606C5.11696 3.52862 4.73778 3.5421 4.40607 3.55389L4.38228 3.55473C3.18396 3.59738 2.39278 3.62556 1.34895 4.4934C-0.0137175 5.6334 -0.00571753 8.20137 0.000949137 10.2654L0.000949137 11.0334C-0.00571753 13.1 -0.0123843 15.6734 1.35295 16.8147C2.39962 17.6774 3.18762 17.7067 4.37962 17.7507L4.39796 17.7514C4.73358 17.7632 5.11678 17.7767 5.61828 17.8134C6.06895 17.8134 6.57695 17.948 6.91162 18.1574L10.9143 20.66Z" />
      </g>
      {muted ? (
        <path
          d="M23.5 12.5L29 18M29 12.5L23.5 18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : (
        <>
          <g transform="translate(23.2 10.5)">
            <path d="M1 11.0026C0.448 11.0026 0 10.5546 0 10.0026L0 0.999999C0 0.447999 0.448 0 1 0C1.552 0 2 0.447999 2 0.999999L2 10.0026C2 10.5546 1.552 11.0026 1 11.0026Z" />
          </g>
          <g transform="translate(27.7 7.6)">
            <path d="M0 15.8907C0 16.4427 0.448 16.8907 1 16.8907C1.552 16.8907 2 16.4427 2 15.8907L2 1C2 0.448 1.552 0 1 0C0.448 0 0 0.448 0 1L0 15.8907Z" />
          </g>
        </>
      )}
    </svg>
  );
}

export function MenuIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path
        {...evenOdd}
        d="M20 20H4C3.448 20 3 19.553 3 19C3 18.447 3.448 18 4 18H20C20.552 18 21 18.447 21 19C21 19.553 20.552 20 20 20Z"
      />
      <path
        {...evenOdd}
        d="M20 13H4C3.448 13 3 12.553 3 12C3 11.447 3.448 11 4 11H20C20.552 11 21 11.447 21 12C21 12.553 20.552 13 20 13Z"
      />
      <path
        {...evenOdd}
        d="M20 6H4C3.448 6 3 5.553 3 5C3 4.447 3.448 4 4 4H20C20.552 4 21 4.447 21 5C21 5.553 20.552 6 20 6Z"
      />
    </svg>
  );
}
