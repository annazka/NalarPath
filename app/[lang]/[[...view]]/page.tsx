import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { createHash } from "node:crypto";
import { database } from "../../api/school/database";
import Lab from "../../lab";
import Landing from "../../landing";
import Welcome from "../../welcome";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const id = (await params).lang === "id";
  return {
    title: id
      ? "NalarPath · Pindai benda untuk belajar matematika"
      : "NalarPath · Scan an object to learn math",
    description: id
      ? "Foto benda sehari-hari, jelajahi model 3D, lalu ikuti perhitungan di papan tulis dan coba soal latihan."
      : "Take a photo of an everyday object, explore its 3D model, then follow the whiteboard steps and try a practice problem.",
  };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; view?: string[] }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { lang, view = [] } = await params;
  const path = view[0] || "";
  const pages = ["dashboard", "practice", "scan", "example", "demo", "school"];
  if (
    !["id", "en"].includes(lang) ||
    view.length > 1 ||
    !["", "login", "signup", ...pages].includes(path)
  )
    notFound();
  const token = (await cookies()).get("np")?.value;
  const user = token
    ? await (
        await database()
      )(
        "SELECT id,name,expires FROM users JOIN sessions ON users.id=uid WHERE token=? AND expires>? AND role='student'",
      ).get(createHash("sha256").update(token).digest("hex"), Date.now())
    : null;
  const base = "/" + lang + "/";
  if (!path) return <Landing lang={lang} signed={!!user} />;
  if (path === "login" || path === "signup") {
    const next = (await searchParams).next;
    const dest = pages.includes(next) ? next : "dashboard";
    if (user) redirect(base + dest + "/");
    return <Welcome lang={lang} mode={path} dest={dest} />;
  }
  if (!user) redirect(base + "login/?next=" + path);
  return (
    <Lab
      lang={lang}
      uid={Number(user.id)}
      name={String(user.name)}
      expires={Number(user.expires)}
    />
  );
}
