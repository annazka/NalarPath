import "@fontsource-variable/bricolage-grotesque/index.css";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import "./style.css";
import "./lens.css";
export const metadata = {
  title: "NalarPath",
  description: "Turn a photo of an everyday object into a 3D math lesson with a step-by-step whiteboard and practice questions.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
