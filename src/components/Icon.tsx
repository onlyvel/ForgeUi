export default function Icon({ children }: { children: string }) {
  return <span className="ui-icon" aria-hidden="true">{children}</span>;
}
