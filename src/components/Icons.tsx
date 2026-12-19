import React from "react";

export function ArrowDarkIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      preserveAspectRatio="none"
      overflow="visible"
      width="22.5"
      height="22.5"
      viewBox="0 0 22.5 22.5"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M17.8127 11.25H4.68768M14.0627 7.49999L17.8127 11.25L14.0627 15"
        strokeWidth="1.875"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="#080808"
      />
    </svg>
  );
}

export function ArrowLightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      preserveAspectRatio="none"
      overflow="visible"
      width="22.5"
      height="22.5"
      viewBox="0 0 22.5 22.5"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M17.8127 11.2499H4.68768M14.0627 7.4999L17.8127 11.2499L14.0627 14.9999"
        strokeWidth="1.875"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="#F1F1F1"
      />
    </svg>
  );
}

export function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      preserveAspectRatio="none"
      overflow="visible"
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="18" fill="white" />
      <path
        d="M15 24L21 18L15 12"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="black"
      />
    </svg>
  );
}

export function SnippetsMask({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      preserveAspectRatio="none"
      overflow="visible"
      width="1440"
      height="810"
      viewBox="0 0 1440 810"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M1440 810H0V0H1440V810ZM544 64C535.163 64 528 71.1634 528 80V730C528 738.837 535.163 746 544 746H896C904.837 746 912 738.837 912 730V80C912 71.1634 904.837 64 896 64H544Z"
        fill="white"
        fillOpacity="0.5"
      />
    </svg>
  );
}

export function VolumeOnIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M11 5L6 9H2V15H6L11 19V5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.54 8.46C16.4774 9.39764 17.004 10.6692 17.004 11.995C17.004 13.3208 16.4774 14.5924 15.54 15.53"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.07 4.93C20.9447 6.80528 21.9979 9.34836 21.9979 12C21.9979 14.6516 20.9447 17.1947 19.07 19.07"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function VolumeOffIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M11 5L6 9H2V15H6L11 19V5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M23 9L17 15M17 9L23 15"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
