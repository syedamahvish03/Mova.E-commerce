import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

const base = (props: P) => ({
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.3,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  ...props,
});

export const IconSearch = (p: P) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

export const IconBag = (p: P) => (
  <svg {...base(p)}>
    <path d="M5.5 8h13l-.9 12.2a1.6 1.6 0 0 1-1.6 1.5H8a1.6 1.6 0 0 1-1.6-1.5L5.5 8Z" />
    <path d="M8.5 8V6.8a3.5 3.5 0 0 1 7 0V8" />
  </svg>
);

export const IconHeart = (p: P & { filled?: boolean }) => {
  const { filled, ...rest } = p;
  return (
    <svg {...base(rest)} fill={filled ? "currentColor" : "none"}>
      <path d="M12 20.3s-7.3-4.4-9-8.6C1.6 8.3 3.6 5.4 6.7 5.4c1.9 0 3.4 1 4.3 2.5l1 1.7 1-1.7c.9-1.5 2.4-2.5 4.3-2.5 3.1 0 5.1 2.9 3.7 6.3-1.7 4.2-9 8.6-9 8.6Z" />
    </svg>
  );
};

export const IconUser = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="8.4" r="3.6" />
    <path d="M4.8 20c.9-3.4 3.7-5.2 7.2-5.2s6.3 1.8 7.2 5.2" />
  </svg>
);

export const IconMenu = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h16M4 12h16M4 17h10" />
  </svg>
);

export const IconClose = (p: P) => (
  <svg {...base(p)}>
    <path d="m6 6 12 12M18 6 6 18" />
  </svg>
);

export const IconArrow = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 12h15M13.5 6.5 19 12l-5.5 5.5" />
  </svg>
);

export const IconArrowUpRight = (p: P) => (
  <svg {...base(p)}>
    <path d="M7 17 17 7M9 7h8v8" />
  </svg>
);

export const IconChevron = (p: P) => (
  <svg {...base(p)}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export const IconCheck = (p: P) => (
  <svg {...base(p)}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

export const IconMinus = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 12h14" />
  </svg>
);

export const IconPlus = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const IconStar = (p: P & { filled?: boolean }) => {
  const { filled, ...rest } = p;
  return (
    <svg {...base(rest)} fill={filled ? "currentColor" : "none"}>
      <path d="m12 4.5 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 9.8l5-.7L12 4.5Z" />
    </svg>
  );
};

export const IconFilter = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 6h16M7 12h10M10 18h4" />
  </svg>
);

export const IconRuler = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 9h6M3 15h4M11 3l10 10-7 7L4 10l7-7Z" />
  </svg>
);

export const IconCompare = (p: P) => (
  <svg {...base(p)}>
    <path d="M8 5v14M16 5v14M5.5 8h5M13.5 16h5" />
  </svg>
);

export const IconGift = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 10h16v11H4V10ZM3 6.5h18V10H3V6.5ZM12 6.5V21M12 6.5C8.5 6.5 6.5 4 6.5 3c0-1 1-2 2-1.5 1.8.9 2 3.4 3.5 5Zm0 0C15.5 6.5 17.5 4 17.5 3c0-1-1-2-2-1.5-1.8.9-2 3.4-3.5 5Z" />
  </svg>
);

export const IconTruck = (p: P) => (
  <svg {...base(p)}>
    <path d="M2.5 6h11v10h-11V6ZM13.5 9.5H18l3 3v3.5h-7.5V9.5Z" />
    <circle cx="6.5" cy="18" r="1.8" />
    <circle cx="16.5" cy="18" r="1.8" />
  </svg>
);

export const IconRefresh = (p: P) => (
  <svg {...base(p)}>
    <path d="M20 8A8 8 0 1 0 21 14" />
    <path d="M20 3v5h-5" />
  </svg>
);

export const IconLock = (p: P) => (
  <svg {...base(p)}>
    <rect x="5" y="10.5" width="14" height="9.5" />
    <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" />
  </svg>
);

export const IconSpark = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.5c.7 4.2 2.6 6.1 6.8 6.8-4.2.7-6.1 2.6-6.8 6.8-.7-4.2-2.6-6.1-6.8-6.8 4.2-.7 6.1-2.6 6.8-6.8Z" />
    <path d="M19 15.5c.3 1.8 1.1 2.6 2.9 2.9-1.8.3-2.6 1.1-2.9 2.9-.3-1.8-1.1-2.6-2.9-2.9 1.8-.3 2.6-1.1 2.9-2.9Z" />
  </svg>
);

export const IconEye = (p: P) => (
  <svg {...base(p)}>
    <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="2.8" />
  </svg>
);

export const IconEyeOff = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 4l16 16" />
    <path d="M9.9 5.9A8.7 8.7 0 0 1 12 5.8c6 0 9.5 6.2 9.5 6.2a17.6 17.6 0 0 1-3.2 3.9M6.6 6.9C3.9 8.8 2.5 12 2.5 12s3.5 6.2 9.5 6.2c1.3 0 2.5-.3 3.5-.8" />
    <path d="M9.9 9.9a2.9 2.9 0 0 0 4.1 4.1" />
  </svg>
);

export const IconMap = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 4.5 3.5 7v12.5L9 17l6 2.5 5.5-2.5V4.5L15 7 9 4.5Z" />
    <path d="M9 4.5V17M15 7v12.5" />
  </svg>
);

export const IconGrid = (p: P) => (
  <svg {...base(p)}>
    <rect x="4" y="4" width="6.5" height="6.5" />
    <rect x="13.5" y="4" width="6.5" height="6.5" />
    <rect x="4" y="13.5" width="6.5" height="6.5" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" />
  </svg>
);

export const IconPackage = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3 4.5 6.5v11L12 21l7.5-3.5v-11L12 3Z" />
    <path d="M4.5 6.5 12 10l7.5-3.5M12 10v11" />
  </svg>
);

export const IconTag = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.5 4h8l9 9-8.5 8.5-9-9V4Z" />
    <circle cx="8" cy="8.2" r="1.4" />
  </svg>
);

export const IconLayers = (p: P) => (
  <svg {...base(p)}>
    <path d="m12 3.5 9 4.5-9 4.5-9-4.5 9-4.5Z" />
    <path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" />
  </svg>
);

export const IconGear = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6" />
  </svg>
);

export const IconStore = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 9.5 5.5 5h13L20 9.5M4 9.5v10h16v-10M4 9.5c0 1.2 1 2 2.2 2S8.5 10.7 8.5 9.5C8.5 10.7 9.5 11.5 10.8 11.5S13 10.7 13 9.5c0 1.2 1 2 2.2 2s2.3-.8 2.3-2M9.5 19.5v-5h5v5" />
  </svg>
);

export const IconSignOut = (p: P) => (
  <svg {...base(p)}>
    <path d="M14 8V5.5H4.5v13H14V16M10 12h10M16.5 8.5 20 12l-3.5 3.5" />
  </svg>
);

export const IconEdit = (p: P) => (
  <svg {...base(p)}>
    <path d="m4 16.5-.8 3.3 3.3-.8L18 7.5 15.5 5 4 16.5Z" />
    <path d="m13.5 7 3 3" />
  </svg>
);

export const IconCopy = (p: P) => (
  <svg {...base(p)}>
    <rect x="8.5" y="8.5" width="11" height="11" />
    <path d="M5.5 14.5H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h8A1.5 1.5 0 0 1 14.5 5v.5" />
  </svg>
);

export const IconTrash = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 6.5h15M9 6.5V4.8A1.3 1.3 0 0 1 10.3 3.5h3.4A1.3 1.3 0 0 1 15 4.8v1.7M6.5 6.5l.8 13a1.3 1.3 0 0 0 1.3 1.2h6.8a1.3 1.3 0 0 0 1.3-1.2l.8-13M10 10.5v6M14 10.5v6" />
  </svg>
);

export const IconUpload = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 15.5v-11M7.5 9 12 4.5 16.5 9M4.5 19.5h15" />
  </svg>
);
