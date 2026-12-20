"use client";

import { Fragment } from "react";
import { navItems, type Kit, type KitShell } from "@/lib/appkit";
import { AK_ICONS, BLOCKS, renderBlock } from "@/lib/appkit-blocks";
import { themeVars, type Theme } from "@/lib/appkit-theme";

/** Natural size of the app inside a thumbnail, and of the device frame on the stage. */
export const PREVIEW_SIZE = {
  web: { thumb: { width: 1280, height: 780 }, frame: { width: 1282, height: 782 } },
  phone: { thumb: { width: 402, height: 874 }, frame: { width: 402, height: 874 } },
};

/** What makes the blocks editable on the stage; without it the screen is just the app. */
export interface BlockEditing {
  selected: number | null;
  /** Gap showing the drop line while something is dragged over the screen. */
  dropAt: number | null;
  onSelect: (index: number) => void;
  onDragStart: (index: number, event: React.DragEvent) => void;
  onDragOver: (event: React.DragEvent<HTMLElement>) => void;
  onDragLeave: (event: React.DragEvent<HTMLElement>) => void;
  onDrop: (event: React.DragEvent<HTMLElement>) => void;
  onDragEnd: () => void;
}

function Blocks({ kit, screenIndex, editing }: { kit: Kit; screenIndex: number; editing?: BlockEditing }) {
  const { blocks } = kit.screens[screenIndex];
  if (!editing) {
    return blocks.map((block, i) => <div key={i} className="ak-slot" dangerouslySetInnerHTML={{ __html: renderBlock(block) }} />);
  }
  if (!blocks.length) {
    return <div className={`ak-placeholder${editing.dropAt === 0 ? " ak-over" : ""}`}>Click hoặc kéo khối từ cột trái vào đây</div>;
  }
  return blocks.map((block, i) => {
    const name = BLOCKS[block.type].name;
    const drop = editing.dropAt === i ? " ak-drop-before" : editing.dropAt === blocks.length && i === blocks.length - 1 ? " ak-drop-after" : "";
    return (
      <div
        key={i}
        data-block={i}
        data-label={name}
        role="group"
        aria-label={`Khối ${i + 1}: ${name}`}
        aria-current={editing.selected === i || undefined}
        tabIndex={0}
        draggable
        onFocus={() => editing.onSelect(i)}
        onDragStart={(e) => editing.onDragStart(i, e)}
        onDragEnd={editing.onDragEnd}
        className={`ak-w${editing.selected === i ? " ak-sel" : ""}${drop}`}
      >
        <div className="ak-inner" inert dangerouslySetInnerHTML={{ __html: renderBlock(block) }} />
      </div>
    );
  });
}

/** Icons are constants from the block library, never typed text. */
const Icon = ({ name }: { name: keyof typeof AK_ICONS }) => <span className="ak-ico" dangerouslySetInnerHTML={{ __html: AK_ICONS[name] }} />;

function BrandMark({ shell }: { shell: KitShell }) {
  return <i className="ak-mark-box">{typeof shell.mark === "string" ? <Icon name={shell.mark} /> : shell.mark.letter}</i>;
}

function NavExtras({ meta }: { meta: KitShell["nav"][number] | undefined }) {
  return (
    <>
      {meta?.badge && <span className="ak-nav-badge">{meta.badge}</span>}
      {meta?.alert && <span className="ak-nav-dot" />}
    </>
  );
}

/** One screen of a kit with its navigation. */
export function ScreenView({ kit, screenIndex, editing }: { kit: Kit; screenIndex: number; editing?: BlockEditing }) {
  const screen = kit.screens[screenIndex];
  const nav = navItems(kit, screenIndex);
  const main = (
    <div
      className={`ak-main${screen.chrome ? "" : " ak-bare"}`}
      onDragOver={editing?.onDragOver}
      onDragLeave={editing?.onDragLeave}
      onDrop={editing?.onDrop}
    >
      <Blocks kit={kit} screenIndex={screenIndex} editing={editing} />
    </div>
  );

  const shell = kit.shell;
  // A phone keeps its status bar on full-page screens; only the tab bar goes.
  if (!screen.chrome && kit.layout !== "phone") return main;
  if (kit.layout === "side") {
    const foot = shell?.footByScreen?.[screen.id] ?? shell?.foot;
    return (
      <div className={`ak-layout-side${shell ? " ak-shell" : ""}`}>
        <div className="ak-sidenav">
          <div className="ak-brand">
            {shell ? <BrandMark shell={shell} /> : <i />}
            {shell?.brand ?? "Orbit"}
          </div>
          {nav.map((n, i) => {
            const meta = shell?.nav[i];
            return (
              <Fragment key={n.label}>
                {meta?.group && <span className="ak-navgroup">{meta.group}</span>}
                <button type="button" className={`ak-navitem${n.active ? " ak-on" : ""}`} data-go={n.target}>
                  {meta?.icon ? <Icon name={meta.icon} /> : <em />}
                  {n.label}
                  <NavExtras meta={meta} />
                </button>
              </Fragment>
            );
          })}
          {shell?.now && (
            <button type="button" className="ak-side-now" data-go={shell.now.to}>
              <i>
                <Icon name="play" />
              </i>
              <span>
                <b>{shell.now.title}</b>
                <small>{shell.now.sub}</small>
              </span>
            </button>
          )}
          {foot && (
            <div className="ak-navfoot">
              <div>
                <b>{foot.title}</b>
                <span>{foot.value}</span>
              </div>
              <div className="ak-prog-track">
                <div className={`ak-prog-fill${foot.tone ? ` ak-${foot.tone}` : ""}`} style={{ width: `${foot.percent}%` }} />
              </div>
              <small>{foot.note}</small>
            </div>
          )}
        </div>
        {main}
      </div>
    );
  }
  if (kit.layout === "top") {
    return (
      <div className={`ak-layout-top${shell ? " ak-shell" : ""}`}>
        <div className="ak-topnav">
          <button type="button" className="ak-brandlink" data-go={kit.screens[0].id}>
            {shell ? <BrandMark shell={shell} /> : <span />}
            {shell?.brand ?? "Orbit"}
          </button>
          {shell
            ? nav.map((n, i) => (
                <button key={n.label} type="button" className={`ak-toplink${n.active ? " ak-on" : ""}`} data-go={n.target}>
                  {n.label}
                  <NavExtras meta={shell.nav[i]} />
                </button>
              ))
            : kit.nav.map((n) => (
                <span key={n} className="ak-mute">
                  {n}
                </span>
              ))}
          <button type="button" className="ak-btn ak-end" data-go={shell?.action?.to}>
            {shell?.action?.label ?? "Dùng thử"}
          </button>
        </div>
        {main}
      </div>
    );
  }
  return (
    <div className={`ak-layout-phone${shell ? " ak-shell" : ""}`}>
      <div className="ak-status">
        <span>9:41</span>
        {shell && <i className="ak-island" aria-hidden />}
        <span>{shell ? "5G 100%" : "●●● ▮"}</span>
      </div>
      {main}
      {screen.chrome && (
        <div className="ak-tabbar">
          {nav.map((n, i) => {
            const mark = shell?.nav[i]?.icon;
            return (
              <button key={n.label} type="button" className={`ak-tab${n.active ? " ak-on" : ""}`} data-go={n.target}>
                {mark ? <Icon name={mark} /> : <i />}
                {n.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AppSurface({ theme, className = "", style, children }: { theme: Theme; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  return (
    <div className={`ak-app ${className}`} style={{ ...(themeVars(theme) as React.CSSProperties), ...style }}>
      {children}
    </div>
  );
}

export function DeviceShell({ kit, screenIndex, theme, editing }: { kit: Kit; screenIndex: number; theme: Theme; editing?: BlockEditing }) {
  const screen = kit.screens[screenIndex];
  const app = (
    // Keyed by screen so each one starts scrolled to the top, while edits keep the scroll position.
    <AppSurface key={screen.id} theme={theme} className={editing ? "ak-edit" : ""}>
      <ScreenView kit={kit} screenIndex={screenIndex} editing={editing} />
    </AppSurface>
  );
  if (kit.platform === "phone") {
    return (
      <div className="ak-frame-phone">
        <div className="ak-screen">{app}</div>
      </div>
    );
  }
  return (
    <div className="ak-frame-web">
      <div className="ak-chrome">
        <i />
        <i />
        <i />
        <span>
          orbit.app/{kit.shell ? `${kit.id}/` : ""}
          {screen.id}
        </span>
      </div>
      <div className="ak-viewport">{app}</div>
    </div>
  );
}
