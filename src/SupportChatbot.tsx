import {useEffect} from 'react';

// This component is mounted only for the synthetic public demo. The hosted
// support service receives no private workspace records, cookies or API keys.
const SCRIPT_ID='equicollect-noupe-support';
const SCRIPT_URL='https://www.noupe.com/embed/01a2b65298607000849d98933fa67c79e18a.js';

export default function SupportChatbot(){
 useEffect(()=>{
  // Keep one embed across React StrictMode's development effect replay.
  if(document.getElementById(SCRIPT_ID))return;
  const script=document.createElement('script');
  script.id=SCRIPT_ID;
  script.src=SCRIPT_URL;
  script.async=true;
  document.body.appendChild(script);
 },[]);
 return null;
}
