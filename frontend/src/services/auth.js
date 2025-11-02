// frontend/src/services/auth.js
export function saveAuth(token, user){ localStorage.setItem("auth_token",token); localStorage.setItem("auth_user", JSON.stringify(user)); }
export function getToken(){ return localStorage.getItem("auth_token"); }
export function getUser(){ try{ return JSON.parse(localStorage.getItem("auth_user")||"null"); }catch{return null;} }
export function clearAuth(){ localStorage.removeItem("auth_token"); localStorage.removeItem("auth_user"); }
