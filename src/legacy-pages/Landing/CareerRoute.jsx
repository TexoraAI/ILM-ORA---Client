"use client";

import { useSearchParams } from "@/lib/routerCompat";
import Platforms from "./platforms";
import AllCareerTracks from "./AllCareerTracks";
import DevelopmentEngineeringPlatform from "../Landing/DevelopmentEngineeringPlatform";

// /career                    -> All Career Tracks directory (navbar "All Career Tracks")
// /career?platform=dev       -> Development Engineering Platform (naya page)
// /career?platform=ai|cx     -> existing Platforms page (unchanged)
// /career?track=<id>         -> existing Platforms page with that track opened
export default function CareerRoute(props) {
  const [searchParams] = useSearchParams();
  const platform = searchParams.get("platform");
  const track = searchParams.get("track");

  if (platform === "dev") {
    return <DevelopmentEngineeringPlatform {...props} />;
  }

  if (platform || track) {
    return <Platforms {...props} />;
  }

  return <AllCareerTracks {...props} />;
}