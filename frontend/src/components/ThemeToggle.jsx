import { useTheme } from "../theme";

export default function ThemeToggle(){
  const { theme, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      aria-label="Cambiar tema"
      className="btn-ghost rounded-full w-9 h-9 flex items-center justify-center"
      title={theme === "dark" ? "Cambiar a claro" : "Cambiar a oscuro"}
    >
      {theme === "dark" ? (
        <svg width="18" height="18" viewBox="0 0 24 24" className="text-yellow-300"><path fill="currentColor" d="M6.76 4.84l-1.8-1.79L3.17 4.84l1.79 1.79l1.8-1.79m10.48 0l1.79-1.79l1.79 1.79l-1.79 1.79l-1.79-1.79M12 2h-0v3h0V2m0 17h0v3h0v-3m8.66-7H22v0h-3v0h3M5 12H2v0h3v0m13.66 5.66l1.79 1.79l-1.79 1.79l-1.79-1.79l1.79-1.79M6.34 17.66L4.55 19.45l1.79 1.79l1.79-1.79l-1.79-1.79M12 6a6 6 0 0 1 0 12a6 6 0 1 1 0-12Z"/></svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" className="text-gray-700"><path fill="currentColor" d="M12 2a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1m0 16a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1m10-6a1 1 0 0 1-1 1h-2a1 1 0 1 1 0-2h2a1 1 0 0 1 1 1M5 12a1 1 0 0 1-1 1H2a1 1 0 1 1 0-2h2a1 1 0 0 1 1 1m13.66 6.66a1 1 0 0 1 0 1.41l-1.41 1.41a1 1 0 1 1-1.41-1.41l1.41-1.41a1 1 0 0 1 1.41 0M7.76 6.34a1 1 0 0 1 0 1.41L6.34 9.16A1 1 0 1 1 4.93 7.76L6.34 6.34a1 1 0 0 1 1.41 0m10.9 1.42a1 1 0 0 1-1.41 0L15.84 6.34a1 1 0 0 1 1.41-1.41l1.41 1.41a1 1 0 0 1 0 1.41M7.76 17.66l-1.41 1.41a1 1 0 0 1-1.41-1.41l1.41-1.41a1 1 0 1 1 1.41 1.41ZM12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8"/></svg>
      )}
    </button>
  );
}
