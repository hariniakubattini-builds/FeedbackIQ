export default function BrandLogo({ size = 34, darkBg = true }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill={darkBg ? '#1F2937' : '#111827'} />
      <path
        d="M9 11C9 9.34315 10.3431 8 12 8H24C25.6569 8 27 9.34315 27 11V20C27 21.6569 25.6569 23 24 23H15L10 27.5V23H12C10.3431 23 9 21.6569 9 20V11Z"
        stroke="#818CF8"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect x="13" y="15" width="2.5" height="4.5" rx="1" fill="#A5B4FC" />
      <rect x="17" y="12.5" width="2.5" height="7" rx="1" fill="#4F46E5" />
      <path
        d="M22.5 11.5L23.2 13.3L25 14L23.2 14.7L22.5 16.5L21.8 14.7L20 14L21.8 13.3L22.5 11.5Z"
        fill="#F59E0B"
      />
    </svg>
  );
}
