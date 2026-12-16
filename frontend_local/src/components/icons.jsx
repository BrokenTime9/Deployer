const make = (children) =>
  function Icon({ size = 16, ...props }) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        {children}
      </svg>
    );
  };

export const GridIcon = make(
  <>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </>,
);
export const PlusIcon = make(<path d="M12 5v14M5 12h14" />);
export const ExternalIcon = make(<path d="M14 4h6v6M10 14L20 4M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />);
export const CopyIcon = make(
  <>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
  </>,
);
export const CheckIcon = make(<path d="M5 12.5l4.5 4.5L19 7.5" />);
export const RefreshIcon = make(<path d="M21 12a9 9 0 1 1-3-6.7M21 4v5h-5" />);
export const MenuIcon = make(<path d="M4 7h16M4 12h16M4 17h16" />);
export const CloseIcon = make(<path d="M6 6l12 12M18 6L6 18" />);
export const XIcon = CloseIcon;
export const ChevronLeftIcon = make(<path d="M15 5l-7 7 7 7" />);
export const AlertIcon = make(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5V13M12 16.5h.01" />
  </>,
);
export const CircleIcon = make(<circle cx="12" cy="12" r="6.5" />);
export const SquareIcon = make(<rect x="6" y="6" width="12" height="12" rx="2.5" />);
export const SpinnerIcon = make(<path d="M12 3a9 9 0 0 1 9 9" />);
export const PlayIcon = make(<path d="M8 5.5v13l11-6.5z" />);
export const StopIcon = make(<rect x="6.5" y="6.5" width="11" height="11" rx="2" />);
export const RestartIcon = RefreshIcon;
export const TrashIcon = make(<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" />);
