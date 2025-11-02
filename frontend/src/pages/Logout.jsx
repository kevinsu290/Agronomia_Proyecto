// frontend/src/pages/Logout.jsx
import { useEffect } from "react";
import { clearAuth } from "../services/auth";
import { useNavigate } from "react-router-dom";

export default function Logout(){
  const nav = useNavigate();
  useEffect(()=>{
    clearAuth();
    nav("/login", { replace: true });
  }, [nav]);
  return null;
}
