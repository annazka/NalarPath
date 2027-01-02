import "@fontsource-variable/plus-jakarta-sans/index.css";
import "./style.css";
import "./lens.css";
export const metadata = {
  title: "MathLens · Math Lab",
  description: "Explore everyday objects in 3D and learn math step by step.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
