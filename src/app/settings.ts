import {audioDefaults,transmissionDefaults,type AudioSettings,type TransmissionSettings} from './morse';
import {STORAGE_KEY} from './storage';
export interface Settings {
  tab:string; generator:TransmissionSettings; receive:TransmissionSettings; audio:AudioSettings;
  key:{speed:number;pause:number;shortZero:boolean;language:'ru'|'en';alphabet:string;count:number;unit:'groups'|'chars'};
  typewriter:{type:string;count:number;unit:'groups'|'chars';layout:'telegraph'|'qwerty'};
  decoder:{frequency:number;threshold:number;auto:boolean;speed:number;language:'ru'|'en';shortZero:boolean};
  referenceLanguage:'ru'|'en';
}
export function defaultSettings():Settings{return {tab:'generator',generator:{...transmissionDefaults},receive:{...transmissionDefaults,count:20},audio:{...audioDefaults},key:{speed:10,pause:2,shortZero:false,language:'ru',alphabet:'ЕТАНИМ СУДК ВРГО ЧШЖХ БЬЙП ЗЩЦЫ ЛФЮЯЭЪ 12345 67890',count:20,unit:'groups'},typewriter:{type:'digits',count:20,unit:'groups',layout:'telegraph'},decoder:{frequency:800,threshold:.25,auto:true,speed:10,language:'ru',shortZero:false},referenceLanguage:'ru'};}
export function loadSettings():Settings{const d=defaultSettings();try{const p=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');if(!p||typeof p!=='object')return d;for(const key of Object.keys(d) as (keyof Settings)[]){if(p[key]!==undefined){if(typeof d[key]==='object'&&p[key]&&typeof p[key]==='object')Object.assign(d[key],p[key]);else if(typeof p[key]===typeof d[key])(d as any)[key]=p[key];}}return d;}catch{return d;}}
