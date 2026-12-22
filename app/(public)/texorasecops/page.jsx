import TexoraSecOps from "@/legacy-pages/Landing/texorasecops";

export const metadata = {
  alternates: { canonical: "https://ilmora.texora.ai/texorasecops" },
    title: "Texora SecOps",
  description: "One live view of sign-ins, file transfers and platform health, with every action audited.",
};

export default function Page() {
  return <TexoraSecOps />;
}