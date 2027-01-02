import "@fontsource-variable/bricolage-grotesque/index.css";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import "./style.css";
import "./lens.css";
export const metadata = {
  title: "NalarPath",
  description: "Trace a math answer back to the step worth checking.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
