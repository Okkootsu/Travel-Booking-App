export default function AdminTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="voyago-page-enter">{children}</div>;
}
