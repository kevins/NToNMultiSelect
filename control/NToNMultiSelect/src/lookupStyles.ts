/*
 * Design = Lookup: the look of the new native model-driven lookup. The classes start with nlk- and the custom properties
 * with --nlk-, so that this sheet and the sheets of other controls never style each other's elements when they are on
 * one form. A few rules are added for what only this control has: values being
 * saved, the Select all row, the error with its Dismiss button, and the grey hint under the field. The chip's x also
 * reaches 2px over the end of the name (.nlk-chip-del::before, nothing drawn), so that it is a 24 x 24 px target.
 * A rule that gives a button a margin starts with ".nlk " (as .nlk .nlk-row-more and .nlk .nlk-dismiss do): otherwise
 * ".nlk button{margin:0}", which is more specific than one class, takes the margin away.
 *
 * Like the Classic design (see styles.ts), the CSS is injected from code once per page rather than shipped as a PCF css
 * resource, because some environments send code components to the form without their resources.
 */
const CSS = `
.nlk{position:relative;width:100%;min-width:0;color:var(--nlk-fg,#242424);font-size:14px;line-height:20px;text-align:start}
.nlk *,.nlk *::before,.nlk *::after{box-sizing:border-box}
.nlk [hidden]{display:none!important}
.nlk button,.nlk input{font-family:inherit;margin:0}

.nlk-box{position:relative;display:flex;flex-direction:column;width:100%;min-height:32px;background:var(--nlk-bg,#f5f5f5);border-radius:4px}
.nlk-box::after{content:"";pointer-events:none;position:absolute;left:0;right:0;bottom:0;height:4px;border-radius:0 0 4px 4px;clip-path:inset(calc(100% - 2px) 0 0);transition:transform 200ms;transform:scaleX(0)}
.nlk-box:focus-within::after{border-bottom:2px solid var(--nlk-underline,#0f6cbd);transform:scaleX(1)}
.nlk-box.nlk-readonly::after{content:none}
.nlk-line{display:flex;width:100%;min-height:32px}
.nlk-chips{flex:1 1 auto;min-width:0;display:flex;flex-wrap:wrap;list-style:none;margin:0;padding-block:0 4px;padding-inline:0 4px;overflow:hidden;max-height:32px}
.nlk-all .nlk-chips{max-height:284px;overflow-y:auto}
.nlk-chip{display:flex;overflow:hidden;align-items:center;flex:0 0 auto;max-width:100%;height:24px;margin-block:4px 0;margin-inline:4px 2px;border-radius:4px;background:var(--nlk-chip,#ebf3fc);color:var(--nlk-link,#115ea3);transition:background-color 50ms}
.nlk-chip:hover{background:var(--nlk-chip-hover,#cfe4fa)}
.nlk-chip:has(:focus-visible):focus-within{outline:2px solid var(--nlk-focus,#000);outline-offset:-2px}
.nlk-chip.nlk-saving{opacity:.6}
.nlk-chip-icon{display:flex;padding-inline:6px 4px}
.nlk .nlk-chip-link,.nlk .nlk-chip-link:visited,.nlk .nlk-chip-link:hover{overflow:hidden;padding:0 4px;color:var(--nlk-link,#115ea3);cursor:pointer;text-decoration:underline;outline:none}
.nlk .nlk-chip-link.nlk-plain{cursor:default;text-decoration:none}
.nlk-chip-text{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:20px}
.nlk-chip-del{position:relative;display:flex;align-items:center;height:100%;padding-block:0;padding-inline:4px 8px;border:0;border-radius:4px;background:transparent;color:inherit;cursor:pointer}
.nlk-chip-del::before{content:"";position:absolute;inset-block:0;inset-inline:-2px 0}
.nlk-btn{display:flex;align-items:center;justify-content:center;flex:none;height:32px;padding:0 6px;border:0;border-radius:4px;background:transparent;color:var(--nlk-fg3,#616161);font:inherit;cursor:pointer}
.nlk-plus{align-self:center;color:var(--nlk-fg,#242424)}
.nlk-plus>*{pointer-events:none}
.nlk-plus.nlk-end{align-self:flex-end}
.nlk-btn:hover,.nlk-chip-del:hover{color:var(--nlk-brand,#0f6cbd)}
.nlk-btn:active,.nlk-chip-del:active{color:var(--nlk-brand-pressed,#115ea3)}
.nlk-btn:focus-visible,.nlk-chip-del:focus-visible,.nlk-row:focus-visible,.nlk-cmd:focus-visible,.nlk-row-more:focus-visible{outline:2px solid var(--nlk-focus,#000);outline-offset:-2px}
.nlk-search>i{display:flex;justify-content:center;width:20px}
.nlk-inputrow{display:flex;align-items:center;min-height:32px;padding-inline-start:10px}
.nlk .nlk-input{flex:1 1 auto;width:100%;min-width:0;height:32px;padding-block:0;padding-inline:2px 8px;border:0!important;border-radius:0;font-weight:400;letter-spacing:normal;outline:none;box-shadow:none;background:transparent;color:var(--nlk-fg,#242424);font-size:14px;line-height:20px}
.nlk .nlk-input::placeholder{color:var(--nlk-fg4,#707070);opacity:1;text-overflow:ellipsis}
.nlk .nlk-input.nlk-dash{color:var(--nlk-fg4,#707070)}
.nlk .nlk-input::-ms-clear{display:none}
.nlk-on-hover:not(:hover):not(:focus-within):not(.nlk-active):not(.nlk-hold) .nlk-inputrow,
.nlk-on-click:not(:focus-within):not(.nlk-active):not(.nlk-hold) .nlk-inputrow{min-height:0;height:0;overflow:hidden}
.nlk-btn.nlk-corner{display:none}
.nlk-on-hover .nlk-btn.nlk-corner,.nlk-on-click .nlk-btn.nlk-corner{display:flex;visibility:hidden;margin-inline-start:auto;align-self:flex-end}
.nlk-on-hover:not(:hover):not(:focus-within):not(.nlk-active):not(.nlk-hold) .nlk-btn.nlk-corner,
.nlk-on-click:not(:focus-within):not(.nlk-active):not(.nlk-hold) .nlk-btn.nlk-corner{visibility:visible}
.nlk-empty-ro{height:32px}

.nlk-g{display:inline-flex;align-items:center;justify-content:center;flex:none;width:14px;height:14px;font-style:normal}
.nlk-g svg{width:100%;height:100%;fill:currentColor}
.nlk-g.nlk-font{font-family:"Dyn CRM Symbol";font-size:14px;font-weight:400;line-height:14px}
.nlk-g.nlk-x{width:10px;height:10px}
.nlk-g.nlk-x svg{stroke:currentColor;stroke-width:70}
.nlk-g.nlk-x.nlk-font{font-size:10px;font-weight:700;line-height:10px}
.nlk-img img{display:block;width:14px;height:14px}

.nlk-pop{position:fixed;inset:auto;z-index:1000;display:flex;flex-direction:column;height:auto;margin:0;margin-top:1px;border:0;padding:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;background:var(--nlk-surface,#fff);color:var(--nlk-fg,#242424);border-radius:4px;box-shadow:0 0 2px var(--nlk-shadow-ambient,rgba(0,0,0,.12)),0 8px 16px var(--nlk-shadow-key,rgba(0,0,0,.14));font-size:14px;line-height:20px;text-align:start}
.nlk-head{display:flex;flex:none;flex-wrap:wrap;min-height:32px;margin:4px;border-radius:4px;background:var(--nlk-head,#fafafa)}
.nlk-head-text{display:flex;align-items:center;min-width:0;padding-inline-start:8px;color:var(--nlk-fg,#242424);font-size:14px;line-height:16px;cursor:default}
.nlk-head-clip{display:-webkit-box;min-width:0;overflow:hidden;overflow-wrap:anywhere;line-height:20px;-webkit-box-orient:vertical;-webkit-line-clamp:3}
.nlk-head-note{display:flex;align-items:center;min-width:0;margin-inline-start:auto;padding:0 8px;color:var(--nlk-fg3,#616161);font-size:12px;line-height:16px;white-space:nowrap;cursor:default}
.nlk-results{display:flex;flex-direction:column;overflow:auto;background:var(--nlk-surface,#fff)}
.nlk-head[hidden]+.nlk-results{padding-top:4px}
.nlk-list{flex:1 1 auto;max-height:225px;margin:0 4px;padding:0;list-style:none;overflow-x:hidden;overflow-y:auto;background:var(--nlk-surface,#fff)}
.nlk-list::after{content:"";display:block;height:4px}
.nlk-row{display:flex;flex-shrink:0;align-items:center;min-height:48px;overflow:hidden;border-radius:4px;outline:none;cursor:pointer;transition:background-color 50ms}
.nlk-row:hover{background:var(--nlk-surface-hover,#f5f5f5)}
.nlk-row[tabindex="0"]:hover{background:var(--nlk-surface-selected,#ebebeb)}
.nlk-row.nlk-saving{opacity:.6}
.nlk-row-icon{display:flex;justify-content:center;align-items:center;flex-shrink:0;width:32px;color:var(--nlk-fg,#242424)}
.nlk-row.nlk-noicon .nlk-row-info{padding-inline-start:8px}
.nlk-row-info{display:flex;flex-direction:column;justify-content:center;flex-grow:1;min-width:0;padding:6px 0}
.nlk-row-info>span{white-space:normal;overflow-wrap:break-word;color:var(--nlk-fg3,#616161);font-size:12px;line-height:16px}
.nlk-row-info>span:first-child{color:var(--nlk-fg,#242424);font-size:14px;line-height:20px}
.nlk-row-info b{font-weight:700}
.nlk-row.nlk-all-row{min-height:36px}
.nlk-row-count{flex:none;padding:0 8px;color:var(--nlk-fg3,#616161);font-size:12px;line-height:16px;white-space:nowrap}
.nlk .nlk-row-more{display:flex;align-items:center;justify-content:center;flex:none;width:30px;height:30px;margin-inline-end:4px;padding:8px;border:0;border-radius:4px;background:transparent;color:var(--nlk-fg,#242424);cursor:pointer}
.nlk-row-more:hover{color:var(--nlk-brand,#0f6cbd)}
.nlk-row-more:active{color:var(--nlk-brand-pressed,#115ea3)}
.nlk-row-check{display:flex;align-items:center;justify-content:center;flex:none;width:32px}
.nlk-cb{display:flex;align-items:center;justify-content:center;width:16px;height:16px;overflow:hidden;border:1px solid var(--nlk-stroke-accessible,#616161);border-radius:2px;color:var(--nlk-inverted,#fff);transition:background .2s cubic-bezier(.4,0,.23,1),border-color .2s cubic-bezier(.4,0,.23,1)}
.nlk-cb .nlk-tick{opacity:0}
.nlk-row:hover .nlk-cb{border-color:var(--nlk-stroke-accessible-hover,#575757)}
.nlk-row:hover .nlk-cb .nlk-tick{opacity:1;color:color-mix(in srgb,var(--nlk-stroke-accessible,#616161),var(--nlk-stroke-accessible-hover,#575757))}
.nlk-cb.nlk-sel{background:var(--nlk-check,#0f6cbd)}
.nlk-cb.nlk-sel .nlk-tick,.nlk-row:hover .nlk-cb.nlk-sel .nlk-tick{opacity:1;color:var(--nlk-inverted,#fff)}
.nlk-row:hover .nlk-cb.nlk-sel{background:var(--nlk-check-hover,#115ea3);border-color:var(--nlk-check-hover,#115ea3)}
.nlk-row[aria-disabled="true"]{cursor:default}
.nlk-row[aria-disabled="true"]:hover{background:transparent}
.nlk-row[aria-disabled="true"] .nlk-row-icon,.nlk-row[aria-disabled="true"] .nlk-row-info>span{color:var(--nlk-disabled,#bdbdbd)}
.nlk-row[aria-disabled="true"] .nlk-cb{border-color:var(--nlk-stroke-disabled,#e0e0e0)}
.nlk-row[aria-disabled="true"] .nlk-cb .nlk-tick{opacity:0}
.nlk-msg{padding:8px;color:var(--nlk-fg,#242424);font-size:14px;line-height:32px;overflow-wrap:anywhere;cursor:default}
.nlk-list>.nlk-msg{padding:0 8px;line-height:32px}
.nlk-foot{display:flex;justify-content:space-between;flex:none;box-sizing:border-box;min-height:43px;margin:0;padding:8px 10px;border-top:1px solid var(--nlk-stroke,#d1d1d1);list-style:none;background:var(--nlk-surface,#fff)}
.nlk-cmd{display:flex;align-items:center;min-height:26px;overflow:hidden;padding:0;border:0;border-radius:4px;background:transparent;color:var(--nlk-fg,#242424);font-size:12px;line-height:24px;text-decoration:none;cursor:pointer;transition:background-color 50ms}
.nlk-cmd>i{box-sizing:border-box;width:30px;margin-bottom:2px;padding:0 8px;color:var(--nlk-fg2,#424242)}
.nlk-cmd>span{padding-inline-end:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nlk-cmd:hover{background:var(--nlk-surface-hover,#f5f5f5)}
.nlk-cmd:hover>i{color:var(--nlk-brand,#0f6cbd)}
.nlk-cmd:hover>span{text-decoration:underline}
.nlk-hidden{visibility:hidden}
.nlk-load>span{padding-inline-start:10px}
.nlk-load.nlk-hidden{display:none}
.nlk-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;white-space:nowrap;clip-path:inset(50%)}
.nlk-note{display:flex;align-items:flex-start;gap:8px;padding-top:2px;color:var(--nlk-error,#bc2f32);font-size:12px;line-height:16px}
.nlk-note>span{min-width:0;overflow-wrap:anywhere}
.nlk .nlk-dismiss{flex:none;margin-inline-start:auto;padding:0;border:0;background:none;color:inherit;font:inherit;text-decoration:underline;cursor:pointer}
.nlk-dismiss:focus-visible{border-radius:2px;outline:2px solid var(--nlk-focus,#000)}
.nlk-caption{padding-top:2px;color:var(--nlk-fg3,#616161);font-size:12px;line-height:16px}

/* On paper, the values as at rest: the search row stays while the window is without the focus, which the print dialog takes. */
@media print{.nlk-on-hover .nlk-inputrow,.nlk-on-click .nlk-inputrow{display:none}}

@media (prefers-reduced-motion:reduce){.nlk *,.nlk *::after,.nlk-pop *{transition:none!important}}

@media (forced-colors:active){
.nlk-box,.nlk-chip,.nlk-pop{outline:1px solid CanvasText;outline-offset:-1px}
.nlk-box:not(.nlk-readonly):focus-within{outline-width:3px}
.nlk-chip:hover{outline-color:Highlight}
.nlk :focus-visible,.nlk-chip:has(:focus-visible):focus-within{outline-color:Highlight}
.nlk-btn:hover,.nlk-chip-del:hover,.nlk-row-more:hover,.nlk-cmd:hover,.nlk-cmd:hover>i{color:Highlight}
.nlk-cb.nlk-sel,.nlk-row:hover .nlk-cb.nlk-sel{forced-color-adjust:none;background:Highlight;border-color:Highlight}
.nlk-cb.nlk-sel .nlk-tick,.nlk-row:hover .nlk-cb.nlk-sel .nlk-tick{color:Canvas}
.nlk-row:not([aria-disabled="true"]):hover .nlk-cb:not(.nlk-sel){border-color:Highlight}
.nlk-row:not([aria-disabled="true"]):hover .nlk-cb:not(.nlk-sel) .nlk-tick{color:Highlight}
.nlk-row[aria-disabled="true"] .nlk-row-icon,.nlk-row[aria-disabled="true"] .nlk-row-info>span{color:GrayText}
.nlk-row[aria-disabled="true"] .nlk-cb{border-color:GrayText}
}
`;

/** Raise with every change of the CSS: a page that already holds an older copy's sheet would keep it (see ensureLookupStyles). */
const STYLE_ID = "ntnms-lookup-styles-v10";

export function ensureLookupStyles(doc: Document = document): void {
    if (doc.getElementById(STYLE_ID)) {
        return;
    }
    const style = doc.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    (doc.head || doc.documentElement).appendChild(style);
}
