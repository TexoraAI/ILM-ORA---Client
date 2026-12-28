"use client";
import * as api from "../api/internApi";
import { KraView } from "../ui/KraBox";
import { Box, Loaded } from "../ui/data";
import { PageHeader } from "../ui/parts";

export default function MyKra() {
  return (
    <>
      <PageHeader title="My KRA" />
      <Box>
        <Loaded k="my-kra" load={async () => api.getKra(await api.getMyUserId())}>{(kra) => <KraView kra={kra} />}</Loaded>
      </Box>
    </>
  );
}
