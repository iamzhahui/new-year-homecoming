"use client";

import {Opening} from "./Opening";
import "./station.css";
import "./opening.css";
import "../../station-ui/station-ui.css";

// This route and the nine-station Suspense boundary can use the same artwork
// without importing the village controller or waiting for the Three.js chunk.
export default function HongcunArrival({en=false,onClose}){
  const t=s=>s.split("|")[en?1:0]||s.split("|")[0];
  return <div className="hc" lang={en?"en":"zh-CN"}><Opening t={t} leave={onClose}/></div>;
}
