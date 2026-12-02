type TelegramWebApp={ready:()=>void;expand:()=>void;close:()=>void;BackButton?:{show:()=>void;hide:()=>void;onClick:(callback:()=>void)=>void};onEvent?:(name:string,callback:()=>void)=>void;viewportStableHeight?:number};
declare global {interface Window {Telegram?:{WebApp?:TelegramWebApp}}}

/** Progressive Mini App integration. Never stores/logs/sends Telegram initData. */
export function connectTelegram(){
 const init=()=>{
  const app=window.Telegram?.WebApp;if(!app)return;
  app.ready();app.expand();
  const resize=()=>{if(app.viewportStableHeight)document.documentElement.style.setProperty('--tg-stable-height',`${app.viewportStableHeight}px`);};
  resize();app.onEvent?.('viewportChanged',resize);
  app.BackButton?.show();app.BackButton?.onClick(()=>{
   if(document.fullscreenElement){void document.exitFullscreen();return;}
   // Give the current panel a chance to close before returning from the viewer.
   const handled=new CustomEvent('ostazi-anatomy-back',{cancelable:true});
   if(window.dispatchEvent(handled))app.close();
  });
 };
 if(window.Telegram?.WebApp){init();return;}
 // Normal browser previews do not contact Telegram. Telegram supplies these
 // launch parameter names; values are neither read nor copied to any URL.
 if(!/(?:^|[&#?])tgWebApp(?:Data|Version|Platform)=/.test(location.hash+'?'+location.search))return;
 const script=document.createElement('script');script.src='https://telegram.org/js/telegram-web-app.js';script.async=true;script.referrerPolicy='no-referrer';script.addEventListener('load',init,{once:true});document.head.appendChild(script);
}
