"use client";

import { useState } from "react";

/**
 * Looks for a logo file at /public/logo.svg (or .png) so you can drop your
 * own brand asset in without touching any component code. If it's not
 * there (404), this falls back to the coral "G" mark automatically -
 * nothing breaks either way.
 *
 * We deliberately do NOT ship GrowEasy's actual logo file here - it's a
 * real company's trademarked asset, so pulling it down and redistributing
 * it isn't something we do automatically. To use the real one: download it
 * yourself from https://groweasy.ai and save it as `frontend/public/logo.svg`
 * (or change the extension below to .png) - it'll show up immediately.
 */
export function Logo({ size = 32 }: { size?: number }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        style={{ height: size, width: size }}
        className="rounded-lg bg-brand-500 flex items-center justify-center text-white font-bold shrink-0"
      >
        G
      </div>
    );
  }

  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src="/logo.jfif"
      alt="GrowEasy"
      style={{ height: size, width: size }}
      className="rounded-lg object-contain shrink-0 bg-brand-500"
      onError={() => setImgFailed(true)}
    />
  );
}