export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#122240" />
      <g fill="none" strokeWidth="3" strokeLinecap="round">
        <path d="M16 25V19L9.5 12.5V9" stroke="#ff9a5c" />
        <path d="M16 19L22.5 12.5V9" stroke="#46dca2" />
      </g>
      <circle cx="16" cy="25" r="3" fill="#fff" />
      <circle
        cx="9.5"
        cy="8.5"
        r="2.6"
        fill="#122240"
        stroke="#ff9a5c"
        strokeWidth="2"
      />
      <circle cx="22.5" cy="8.5" r="3.5" fill="#46dca2" />
    </svg>
  );
}
