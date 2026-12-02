export type Locale='en'|'ar';
export const UI_TRANSLATIONS:Readonly<Record<string,string>>;
export function translateUi(value:string,locale?:Locale):string;
export function viewerErrorText(message:string,locale?:Locale):string;
