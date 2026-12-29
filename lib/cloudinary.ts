import { createHash } from "node:crypto";
function config() { const cloudName=process.env.CLOUDINARY_CLOUD_NAME, apiKey=process.env.CLOUDINARY_API_KEY, apiSecret=process.env.CLOUDINARY_API_SECRET; if(!cloudName||!apiKey||!apiSecret) throw new Error("Cloudinary environment variables are not configured."); return {cloudName,apiKey,apiSecret}; }
function signature(params: Record<string,string>, secret: string) { const base=Object.keys(params).sort().map(k=>`${k}=${params[k]}`).join("&"); return createHash("sha1").update(base+secret).digest("hex"); }
export async function uploadImage(file: File) {
  const {cloudName,apiKey,apiSecret}=config(); const timestamp=Math.floor(Date.now()/1000).toString(); const folder="bohol-royal-palm/gallery";
  const sig=signature({folder,timestamp},apiSecret); const form=new FormData(); form.set("file",file); form.set("api_key",apiKey); form.set("timestamp",timestamp); form.set("folder",folder); form.set("signature",sig);
  const response=await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,{method:"POST",body:form}); const data=await response.json();
  if(!response.ok) throw new Error(typeof data?.error?.message==="string"?data.error.message:"Cloudinary upload failed.");
  return {publicId:String(data.public_id),secureUrl:String(data.secure_url)};
}
export async function deleteImage(publicId: string) {
  const {cloudName,apiKey,apiSecret}=config(); const timestamp=Math.floor(Date.now()/1000).toString(); const sig=signature({public_id:publicId,timestamp},apiSecret); const form=new FormData(); form.set("public_id",publicId); form.set("api_key",apiKey); form.set("timestamp",timestamp); form.set("signature",sig);
  const response=await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,{method:"POST",body:form}); const data=await response.json(); if(!response.ok || data.result!=="ok" && data.result!=="not found") throw new Error("Cloudinary could not delete the image.");
}
