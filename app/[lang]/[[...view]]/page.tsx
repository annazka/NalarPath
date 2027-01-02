import Lab from "../../lab";
export const dynamicParams = false;
export function generateStaticParams() {
  return ["id", "en"].flatMap((lang) =>
    [[], ["demo"], ["guru"], ["practice"],["school"],["scan"],["example"]].map((view) => ({ lang, view })),
  );
}
export default function Page() {
  return <Lab />;
}
