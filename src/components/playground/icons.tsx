import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 16, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconUp = (props: IconProps) => <Icon {...props}><path d="M8 12.5v-9M4 7l4-3.5L12 7" /></Icon>;
export const IconDown = (props: IconProps) => <Icon {...props}><path d="M8 3.5v9M4 9l4 3.5L12 9" /></Icon>;
export const IconTrash = (props: IconProps) => (
  <Icon {...props}><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" /></Icon>
);
export const IconPlus = (props: IconProps) => <Icon {...props}><path d="M8 3v10M3 8h10" /></Icon>;
export const IconCopy = (props: IconProps) => (
  <Icon {...props}><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3.5v-1H2.5v8h1" /></Icon>
);
export const IconDownload = (props: IconProps) => <Icon {...props}><path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" /></Icon>;
export const IconCheck = (props: IconProps) => <Icon {...props}><path d="m3.5 8.5 3 3 6-7" /></Icon>;
export const IconPhone = (props: IconProps) => <Icon {...props}><rect x="4.5" y="1.5" width="7" height="13" rx="1.5" /><path d="M7 12.5h2" /></Icon>;
export const IconTablet = (props: IconProps) => <Icon {...props}><rect x="2.5" y="1.5" width="11" height="13" rx="1.5" /><path d="M7 12.5h2" /></Icon>;
export const IconDesktop = (props: IconProps) => (
  <Icon {...props}><rect x="1.5" y="2.5" width="13" height="8.5" rx="1" /><path d="M5.5 14h5M8 11v3" /></Icon>
);
export const IconChevron = (props: IconProps) => <Icon {...props}><path d="m4.5 6 3.5 3.5L11.5 6" /></Icon>;
export const IconBlock = (props: IconProps) => <Icon {...props}><rect x="2.5" y="3.5" width="11" height="9" rx="1.5" /><path d="M5 6.5h6M5 9.5h3.5" /></Icon>;
export const IconSection = (props: IconProps) => (
  <Icon {...props}><rect x="1.5" y="2.5" width="13" height="11" rx="1.5" /><path d="M1.5 6h13" /></Icon>
);
export const IconClose = (props: IconProps) => <Icon {...props}><path d="m4 4 8 8M12 4l-8 8" /></Icon>;
export const IconAlignLeft = (props: IconProps) => <Icon {...props}><path d="M2.5 4h11M2.5 8h7M2.5 12h9" /></Icon>;
export const IconAlignCenter = (props: IconProps) => <Icon {...props}><path d="M2.5 4h11M4.5 8h7M3.5 12h9" /></Icon>;
export const IconAlignRight = (props: IconProps) => <Icon {...props}><path d="M2.5 4h11M6.5 8h7M4.5 12h9" /></Icon>;
export const IconExternal = (props: IconProps) => <Icon {...props}><path d="M6.5 3.5h-3v9h9v-3M9 2.5h4.5V7M13.5 2.5 7.5 8.5" /></Icon>;
