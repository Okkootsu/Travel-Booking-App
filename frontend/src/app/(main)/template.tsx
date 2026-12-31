export default function MainTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="voyago-page-enter flex flex-1 flex-col">{children}</div>
  );
}
