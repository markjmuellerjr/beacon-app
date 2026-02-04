"use client";

import PhoneMockup from "@/components/iPhoneMockup";
import { SampleHomeScreen } from "@/components/mockup-screens";

export function HeroPhoneMockup() {
  return (
    <PhoneMockup label="Home screen – map, Beacon & Record">
      <SampleHomeScreen />
    </PhoneMockup>
  );
}
