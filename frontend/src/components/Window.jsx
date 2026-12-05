// A little retro "desktop window": title bar + body.
// `tone` changes the title bar colour, like different book spines on a shelf.

export default function Window({ title, icon, tone = "espresso", className = "", actions, children }) {
  return (
    <section className={`window ${className}`}>
      <header className={`window-bar tone-${tone}`}>
        <span className="window-title">
          {icon && <span className="window-icon" aria-hidden="true">{icon}</span>}
          {title}
        </span>
        {actions ? (
          <span className="window-actions">{actions}</span>
        ) : (
          <span className="window-dots" aria-hidden="true">
            <i /><i /><i />
          </span>
        )}
      </header>
      <div className="window-body">{children}</div>
    </section>
  );
}
