// 화면 코드는 이 파일만 가져다 쓴다. 데이터가 어디에 저장되는지는 여기서 정한다.
// 미리보기: store-demo.js (브라우저 저장)
// 운영: store-supabase.js 를 같은 함수 이름으로 만들어 아래에서 바꿔 끼운다.
import { CONFIG } from './config.js';
import * as demoStore from './store-demo.js';

const impl = demoStore; // CONFIG.mode === 'supabase' 일 때 store-supabase.js 로 교체

export const isDemo = CONFIG.mode === 'demo';
export const auth = impl.auth;
export const instructors = impl.instructors;
export const requests = impl.requests;
export const lectures = impl.lectures;
export const members = impl.members;
export const mails = impl.mails;
export const stats = impl.stats;
export const favorites = impl.favorites;
export const videos = impl.videos;
export const demo = impl.demo;
