import { createElement as h } from "react";

// Keep this entry independent of WebGL and the game bundle. The station HTML,
// the router fallback and the first client paint all use the same artwork.
export const illustration = "/places/guangzhou/kapok-lantern.webp";
const wash = "data:image/webp;base64,UklGRsIBAABXRUJQVlA4ILYBAADwCQCdASowABsAPsVKoUwnpCMiNVv8APAYiWwAnTLCRx+BSf8GB7G6rDBrSiNALaUnBKj2qoXXigUnQkW7O1RcGrKi0xv9qrogLLOrcw1RQxI8KOOJaS/gAP7zZ1krCTd4DT+5REcM27t6TKpVUiDKCoUZxd+4DAAKhKiH5p0iSyKcC5aqdxM2ZpCVggctZp5JLw7n0k1qSaGzUhqE3Y23oktLF6GewWYEBaiDlhm6jCCtqiEa1MmyvLdZ9nu9/In0I0GH4KLZREOVM0NZAJnMt4Br7tkzrI5D3XmDWL4Kf+ost4fzFYdnGuRd1caKUK0jd+E/1y1pELJVRJstDUYoF07AxYpbP6OZQIPrvRFRBsQh7oIWN/ck1r4Y1iVjLJII46tAeY0UOUCdxt87XpCQ1MN4oERCJhyrBSBoRwsG5Y/uu7NcDh8Rns6qFhtqlkmCk6fXpZY+JOXwGAXlHo9FWeRyU8bcwV+QGcgEkxeaJEW6GdeNCIiLalZF/8vibGu7Hmp9Pln76D1W1yJ40RcDK9hfDQc3xmTs9zn1iapQPVrQpJ1Ca8+OtcwUGvo5P7d3vTuAAAA=";
export const portrait = "/places/guangzhou/kapok-lantern-tall.webp";
const portraitWash = "data:image/webp;base64,UklGRngBAABXRUJQVlA4IGwBAADwCACdASobADAAPulcpk2pJSOiNVgIASAdCWwAnTLLxEdCqQc9VpnO8+vr34XMXHLkvd/WfGxmEGJzcaIWhA59BIbnACNMQI1VqXG5EyU1qAD+8XQDf+F09BXlyFf9V7+AhVTrTiAHh/IRftNN3HCKjq3ODSWn1PzAnsD2YRFtUFR1NHX1Zo7qDEl8vtqZW2Na92VJ2/ZCATc9daQgymcYSZbS7UulLMfHG7JEakcU0v7nDokCPLczSy+P6Pxqvh9ApGCpEdRb1B75Kvj8ItBo0xe0pLRkvWO91b1BaFaV4Qh/jRWeqNd6YsNrWZQ8hxQZOGvstWyP+qV7E6N+eHRclOyAaLHS7YMBPKEjZbB/XDk8Gvg8ig9JxVD/bJtRkLRzPGnph/xJkq6owooNZvCMm2+BS2FFCFjh3MxJR9IWdI8Tvr4cTVxYnaPLoULthQfiwV1AO+z/onhSTF0T977PlPNrUBdL2Uof0AAA";
// The station and the atlas own their progress, retry and exit controls.
// This layer provides the artwork independently of either set of controls.
const css = `
.gz-opening,.gz-station:has(> .gz-loading) {
  position:fixed;inset:0;overflow:hidden;background:#102f37;color:#fff2d1;box-sizing:border-box;
  display:grid;grid-template-columns:min(35vw,470px) auto;grid-template-rows:1fr repeat(4,auto) 1fr;
  padding:0 6.6vw;font:15px/1.5 "PingFang SC",system-ui,sans-serif;text-align:left;
}
.gz-loading{display:contents}
.gz-arrival{position:fixed;inset:0;z-index:40;isolation:isolate;background:#102f37;pointer-events:none}
.gz-arrival:before,.gz-arrival:after{content:"";position:absolute;inset:0}
.gz-arrival:before{background:url("${illustration}") 55% 48%/cover no-repeat,url("${wash}") 55% 48%/cover no-repeat}
.gz-arrival:after{background:linear-gradient(90deg,#041d29c9,rgba(6,32,38,.55) 21%,transparent 43%),linear-gradient(0deg,#091b2444,transparent 32%)}
.gz-loading > *,.gz-opening-letter {grid-column:1;z-index:41;position:relative;text-shadow:0 2px 10px #07181e8a}
.gz-loading .gz-bloom{grid-row:2;width:28px;height:28px;align-self:center}
.gz-loading h1,.gz-station .gz-loading h1{grid-row:2;align-self:center;padding-left:36px;margin:0;font-size:clamp(13px,1.19vw,18px);font-weight:600;line-height:1.5;letter-spacing:.15em;color:#f9d292}
.gz-opening-letter{grid-row:3}
.gz-opening-letter h2,.gz-station .gz-opening-letter h2{font:800 clamp(32px,5.45vw,92px)/1.24 "Kaiti SC","STKaiti","Songti SC",serif;letter-spacing:.057em;margin:.21em 0 .3em;color:#fff2cf}
.gz-opening-letter p,.gz-station .gz-opening-letter p{margin:0;line-height:1.65;font-size:clamp(14px,1.31vw,21px);letter-spacing:.045em;color:#fff2d1}
.gz-loading progress{grid-row:4;appearance:none;display:block;width:min(100%,290px);margin:clamp(24px,5vh,63px) 0 10px;
  height:4px;overflow:hidden;border-radius:8px;border:0;background:#ffe0a94d;accent-color:#ffda7c}
.gz-loading progress::-webkit-progress-bar{background:transparent}
.gz-loading progress::-webkit-progress-value{background:linear-gradient(90deg,#ec5931,#ffda7c);transition:width .3s ease}
.gz-loading progress::-moz-progress-bar{background:linear-gradient(90deg,#ec5931,#ffda7c)}
.gz-loading span{grid-row:5;font:500 13px/1.5 system-ui;color:#f4dcb5;letter-spacing:.06em}
.gz-loading p,.gz-station .gz-loading p{grid-row:4;margin:14px 0;color:#ffe1af}
.gz-loading .gz-solid{grid-row:5;justify-self:start}
.gz-station .gz-loading button:not(.gz-solid){position:fixed;top:max(16px,env(safe-area-inset-top));right:max(16px,env(safe-area-inset-right));border:1px solid #ffe2af88;color:#fff4da;background:#082536b8;border-radius:40px}
.gz-opening-letter[lang=en] h2,.gz-station .gz-opening-letter[lang=en] h2{font-size:clamp(26px,4.4vw,78px);letter-spacing:-.02em;line-height:1}
.gz-station .nyh-arrival{background:transparent}
.gz-station .nyh-arrival ~ .gz-opening-letter{display:none}
@media(min-aspect-ratio:6/5) {
 .gz-station .nyh-arrival{align-items:center}
 .gz-station .nyh-arrival-copy{padding:7vh 0 4vh 5vw;max-width:38vw}
 .gz-station .nyh-arrival h1{font-size:min(4.9vw,8.9vh)}
 .gz-station .nyh-arrival-road{max-width:100%}
}
@media(max-height:430px) and (orientation:landscape){
 .gz-station .nyh-arrival-copy{padding-top:54px}
 .gz-station .nyh-arrival h1{margin-block:6px}
 .gz-station .nyh-arrival p{font-size:13px;line-height:1.36;margin:5px 0 9px}
}
@media(max-aspect-ratio:6/5){
 .gz-opening,.gz-station:has(> .gz-loading){grid-template-columns:100%;grid-template-rows:1fr repeat(4,auto);padding:0 7vw max(6dvh,env(safe-area-inset-bottom))}
 .gz-arrival:before{background-position:59% 48%}
 .gz-arrival:after{background:linear-gradient(0deg,#061d29f7 0%,#061d29bf 22%,transparent 53%)}
 .gz-opening-letter h2,.gz-station .gz-opening-letter h2{font-size:clamp(33px,10.2vw,67px);margin:.12em 0}
 .gz-opening-letter[lang=en] h2,.gz-station .gz-opening-letter[lang=en] h2{font-size:clamp(28px,8vw,52px)}
 .gz-loading progress{width:100%;margin:25px 0 10px}
}
@media(max-aspect-ratio:4/5){
 .gz-arrival:before{background:url("${portrait}") 44% 51%/cover no-repeat,url("${portraitWash}") 44% 51%/cover no-repeat}
 .gz-arrival:after{background:linear-gradient(0deg,#051b277d,#061d2933 21%,transparent 41%)}
}
@media(max-height:680px) and (orientation:portrait){
 .gz-opening,.gz-station:has(> .gz-loading){padding-bottom:max(3.5dvh,env(safe-area-inset-bottom))}
 .gz-loading progress{margin:12px 0 5px}
}
@media(max-height:460px){
 .gz-opening-letter h2,.gz-station .gz-opening-letter h2{font-size:4.8vw}
 .gz-opening-letter p,.gz-station .gz-opening-letter p,.gz-loading h1,.gz-station .gz-loading h1{font-size:12px}
 .gz-loading progress{margin:14px 0 6px}
}
.gz-arrival.gz-entered{opacity:0;transition:opacity .55s ease}
@media(prefers-reduced-motion:reduce){.gz-arrival,.gz-loading progress{transition:none!important}}
`;

export function Blossom({size=28,ink="currentColor"}) {
  const petals=[0,72,144,216,288];
  return h("svg",{"aria-hidden":true,className:"gz-bloom",width:size,height:size,viewBox:"-20 -20 40 40"},
    petals.map(a=>h("path",{key:a,transform:`rotate(${a})`,d:"M0-2C-9-7-7-18-2-17L0-15 2-17C8-18 9-7 0-2",fill:ink})),
    h("circle",{r:3.4,fill:"#ebb754"}),
    petals.map(a=>h("circle",{key:a,transform:`rotate(${a})`,cy:-6,r:1.05,fill:"#ffdd8e"})));
}

export function MarketArt({en,ready}) {
  return [
    h("style",{key:"style"},css),
    h("div",{key:"art",className:"gz-arrival"+(ready?" gz-entered":""),"aria-hidden":true}),
    !ready&&h("div",{key:"letter",className:"gz-opening-letter",lang:en?"en":"zh-CN"},
      h("h2",null,en?"The Kapok Lantern":"木棉灯谜"),
      h("p",null,en?"Find five petals to light Grandma’s lantern.":"行花街，替阿嫲点一盏木棉灯。"))
  ];
}

// Static HTML before the interactive station and the renderer have loaded.
export default function Arrival({en=false,onRetry,onBack}={}) {
  const status=en?"Opening the market":"正在布置花街";
  return h("div",{className:onRetry?"gz-station gz-opening":"gz-opening",lang:en?"en":"zh-CN"},
    h("div",{className:"gz-loading"},
      h(Blossom,{ink:"#db5d37"}),
      h("h1",null,en?"Yuexiu Flower Market":"广州 · 越秀迎春花市"),
      onRetry?h("p",{role:"alert"},en?"Couldn’t load the street. Check your connection and retry.":"未能载入，请检查网络。"):
        h("progress",{value:0,max:1,"aria-label":status}),
      onRetry?h("button",{type:"button",className:"gz-solid",onClick:onRetry},en?"Retry":"重新入街"):
        h("span",null,status+" · 0%"),
      onBack&&h("button",{type:"button",onClick:onBack},en?"Back to China":"返回九站")),
    h(MarketArt,{en}));
}
