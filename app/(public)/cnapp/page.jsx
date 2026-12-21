import IlmoraCnapp from "@/legacy-pages/Landing/ilmoracnapp";

export const metadata = {
  title: "ILM ORA CNAPP | Cloud-Native Application Protection",
  description:
    "Explore ILM ORA CNAPP for cloud-native application protection, cloud security, application visibility and risk management.",
  alternates: {
    canonical: "https://ilmora.texora.ai/cnapp",
  },
  openGraph: {
    title: "ILM ORA CNAPP | Cloud-Native Application Protection",
    description:
      "Explore cloud-native application protection and security capabilities with ILM ORA CNAPP.",
    url: "https://ilmora.texora.ai/cnapp",
    type: "website",
  },
};

export default function CnappPage() {
  return <IlmoraCnapp />;
}