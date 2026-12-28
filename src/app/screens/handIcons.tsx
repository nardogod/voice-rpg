const PATHS = {
  bag: "M7 9V7a5 5 0 0 1 10 0v2M5 9h14l1 11H4L5 9zM9 13h6",
  menu: "M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v5H4zM14 15h6v5h-6z",
  chat: "M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5",
  mic: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6",
  story: "M5 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H5zM19 4h-4a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h4z",
  skills: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6L12 16.4 6.600 19.400l1.300-6L3.400 9.300l6-.7z",
  spells: "M12 2v5M12 17v5M2 12h5M17 12h5M5.500 5.500l3 3M15.500 15.500l3 3M18.500 5.500l-3 3M8.500 15.500l-3 3",
  items: "M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10",
  bestiary: "M12 12c3 0 5 2.500 5 5s-2 3-5 3-5-.5-5-3 2-5 5-5zM6 8.500v1M10 5v1M14 5v1M18 8.500v1",
  crawls: "M4 21V10a8 8 0 0 1 16 0v11M8 21v-9M12 21V8M16 21v-9M4 14h16",
  hunt: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l4 2",
  map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14",
  people: "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-4 2.500-6 6-6s6 2 6 6M16 4.500a3.500 3.500 0 0 1 0 6M17.500 14c2.500.7 3.500 2.700 3.500 6",
  news: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4",
  account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.500 3.500-7 8-7s8 2.500 8 7",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4",
  full: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  swap: "M7 4L3 8l4 4M3 8h13M17 12l4 4-4 4M21 16H8",
  hand: "M8 12V6a1.500 1.500 0 0 1 3 0v5V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8c0 4-2 7-6 7-3 0-4.500-1.500-6-4l-2-4c-.6-1.400 1-2.300 2-1.200z",
  talk: "M4 4h16v11H11l-5 5v-5H4z",
  target: "M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v5M12 17v5M2 12h5M17 12h5",
  close: "M5 5l14 14M19 5L5 19",
} as const;
export type HandIconId = keyof typeof PATHS;
export const HandIcon = ({ id }: { id: HandIconId }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="hand-icon"><path d={PATHS[id]} fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
