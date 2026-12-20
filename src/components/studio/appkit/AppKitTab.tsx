"use client";

import { AppKitEditor } from "./AppKitEditor";
import { AppKitGallery } from "./AppKitGallery";
import { APPKIT_FONT_VARS } from "./fonts";
import type { AppKitStore } from "./useAppKit";
import "./appkit.css";

/** The App Kit tab of Xưởng UI: pick a whole sample app, then assemble it block by block. */
export function AppKitTab({ store }: { store: AppKitStore }) {
  return (
    <div className={`flex min-h-0 flex-1 flex-col ${APPKIT_FONT_VARS}`}>
      {!store.ready ? null : store.view && store.kit ? (
        <AppKitEditor key={store.view.kitId} store={store} kit={store.kit} view={store.view} />
      ) : (
        <AppKitGallery store={store} />
      )}
    </div>
  );
}
