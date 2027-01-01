import "@fontsource-variable/plus-jakarta-sans/index.css";
import "./style.css";
export const metadata = {
  title: "NalarPath · Math Lab",
  description:
    "Temukan langkah yang membuatmu ragu dengan latihan matematika visual.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
