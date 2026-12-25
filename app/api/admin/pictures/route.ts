import { NextRequest, NextResponse } from "next/server";
import { addGalleryImage, deleteGalleryImage, findGalleryImage, getContent, getLandingImages, getPosts, validSession } from "@/lib/admin";
import { deleteImage, uploadImage } from "@/lib/cloudinary";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
async function authorized(request: NextRequest) { return validSession(request.cookies.get("owner_session")?.value); }
export async function POST(request: NextRequest) {
 if(!(await authorized(request))) return NextResponse.json({error:"Unauthorized"},{status:401});
 const file=(await request.formData()).get("picture"); if(!(file instanceof File)||!(["image/jpeg","image/png","image/webp"].includes(file.type))||file.size>8*1024*1024) return NextResponse.json({error:"Choose a JPG, PNG, or WebP image up to 8 MB."},{status:400});
 try { const uploaded=await uploadImage(file); await addGalleryImage(uploaded.publicId,uploaded.secureUrl); return NextResponse.json({ok:true,picture:uploaded.secureUrl,pictures:(await getContent()).pictures}); } catch(error) { return NextResponse.json({error:error instanceof Error?error.message:"Image upload failed."},{status:500}); }
}
export async function DELETE(request: NextRequest) {
 if(!(await authorized(request))) return NextResponse.json({error:"Unauthorized"},{status:401}); const body=await request.json().catch(()=>null); const src=body?.src; if(typeof src!=="string"||!src.startsWith("https://res.cloudinary.com/")) return NextResponse.json({error:"Invalid image."},{status:400});
 try {
  const image=await findGalleryImage(src);
  if(!image) return NextResponse.json({error:"Image not found."},{status:404});
  const content=await getContent();
  const [landingImages, posts]=await Promise.all([getLandingImages(content.pictures),getPosts()]);
  if(Object.values(landingImages).includes(src)||posts.some((post)=>post.image===src)) return NextResponse.json({error:"This photo is in use. Clear or replace it on the landing page or in its post before deleting it."},{status:409});
  await deleteImage(image.public_id);
  await deleteGalleryImage(src);
  return NextResponse.json({ok:true,pictures:(await getContent()).pictures});
 } catch(error) { return NextResponse.json({error:error instanceof Error?error.message:"Image deletion failed."},{status:500}); }
}
