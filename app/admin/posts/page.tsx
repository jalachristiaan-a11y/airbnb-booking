"use client";

import { useState, type FormEvent } from "react";
import { FileText, ImagePlus, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { useAdminData } from "../AdminShell";
import type { SitePost } from "@/lib/types";

type PostDraft = Omit<SitePost, "id" | "updatedAt">;

const emptyDraft: PostDraft = { title: "", excerpt: "", body: "", image: "", published: false };

export default function PostsPage() {
  const { content, setContent, posts, setPosts, refresh } = useAdminData();
  const [draft, setDraft] = useState<PostDraft>(emptyDraft);
  const [editingId, setEditingId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function edit(post: SitePost) {
    setEditingId(post.id);
    setDraft({ title: post.title, excerpt: post.excerpt, body: post.body, image: post.image, published: post.published });
    setError("");
    setNotice("");
  }

  function reset() {
    setEditingId("");
    setDraft(emptyDraft);
  }

  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("picture", file);
      const response = await fetch("/api/admin/pictures", { method: "POST", body: form });
      const data = (await response.json()) as { error?: string; picture?: string; pictures?: string[] };
      const picture = data.picture;
      if (!response.ok || typeof picture !== "string" || !data.pictures) throw new Error(data.error ?? "Could not upload this photo.");
      setContent({ ...content, pictures: data.pictures });
      setDraft((value) => ({ ...value, image: picture }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not upload this photo.");
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/posts", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, ...(editingId ? { id: editingId } : {}) }),
      });
      const data = (await response.json()) as { error?: string; posts?: SitePost[] };
      if (!response.ok || !data.posts) throw new Error(data.error ?? "Could not save this post.");
      setPosts(data.posts);
      await refresh();
      reset();
      setNotice(editingId ? "Post updated." : "Post created.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this post.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/posts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = (await response.json()) as { error?: string; posts?: SitePost[] };
      if (!response.ok || !data.posts) throw new Error(data.error ?? "Could not delete this post.");
      setPosts(data.posts);
      await refresh();
      if (editingId === id) reset();
      setNotice("Post deleted.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this post.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-6">
    <section className="rounded-2xl bg-blue-950 p-6 text-white sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-amber-200">Share resort news</p>
      <h2 className="mt-2 text-2xl font-semibold">Posts</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100/80">Write updates for visitors. Keep posts as drafts until you are ready to publish them on the landing page.</p>
    </section>

    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">{notice}</p>}

    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
      <section className="space-y-4">
        <div className="flex items-center justify-between"><h3 className="text-lg font-semibold">All posts</h3><span className="text-sm text-stone-500">{posts.length} total</span></div>
        {posts.length ? posts.map((post) => <article key={post.id} className="flex gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          {post.image ? <img src={post.image} alt="" className="size-24 shrink-0 rounded-xl bg-stone-100 object-cover" /> : <div className="grid size-24 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-800"><FileText className="size-7" /></div>}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h4 className="font-semibold text-stone-800">{post.title}</h4><span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${post.published ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"}`}>{post.published ? "Published" : "Draft"}</span></div>
            <p className="mt-1 line-clamp-2 text-sm text-stone-500">{post.excerpt}</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => edit(post)} className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"><Pencil className="size-3.5" />Edit</button>
              <button type="button" disabled={busy} onClick={() => void remove(post.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"><Trash2 className="size-3.5" />Delete</button>
            </div>
          </div>
        </article>) : <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center"><FileText className="mx-auto size-9 text-blue-800" /><p className="mt-3 font-semibold">No posts yet</p><p className="mt-1 text-sm text-stone-500">Create a draft or publish your first update.</p></div>}
      </section>

      <form onSubmit={save} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between"><h3 className="text-lg font-semibold">{editingId ? "Edit post" : "Create a post"}</h3>{editingId ? <button type="button" onClick={reset} className="text-sm font-medium text-blue-900">New post</button> : <Plus className="size-5 text-blue-800" />}</div>
        <label className="block text-sm font-medium text-stone-700">Title
          <input value={draft.title} maxLength={120} required onChange={(event) => setDraft({ ...draft, title: event.target.value })} className="mt-1.5 min-h-11 w-full rounded-lg border border-stone-300 px-3 text-sm" />
        </label>
        <label className="block text-sm font-medium text-stone-700">Short introduction
          <textarea value={draft.excerpt} maxLength={240} rows={2} onChange={(event) => setDraft({ ...draft, excerpt: event.target.value })} className="mt-1.5 w-full resize-y rounded-lg border border-stone-300 p-3 text-sm" />
        </label>
        <label className="block text-sm font-medium text-stone-700">Post details
          <textarea value={draft.body} maxLength={5000} rows={6} onChange={(event) => setDraft({ ...draft, body: event.target.value })} className="mt-1.5 w-full resize-y rounded-lg border border-stone-300 p-3 text-sm leading-6" />
        </label>
        <label className="block text-sm font-medium text-stone-700">Post photo <span className="font-normal text-stone-400">(optional)</span>
          <select value={draft.image} onChange={(event) => setDraft({ ...draft, image: event.target.value })} className="mt-1.5 min-h-10 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-sm">
            <option value="">No photo</option>
            {draft.image && !content.pictures.includes(draft.image) && <option value={draft.image}>Current photo</option>}
            {content.pictures.map((src) => <option key={src} value={src}>{src.split("/").pop()}</option>)}
          </select>
        </label>
        <label className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 ${busy ? "pointer-events-none opacity-50" : ""}`}>
          <ImagePlus className="size-4" />Upload post photo
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(event) => { void upload(event.target.files?.[0]); event.currentTarget.value = ""; }} />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-stone-700"><input type="checkbox" checked={draft.published} onChange={(event) => setDraft({ ...draft, published: event.target.checked })} className="size-4 accent-blue-950" />Publish this post on the landing page</label>
        <button disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50"><Save className="size-4" />{busy ? "Saving..." : editingId ? "Save post" : "Create post"}</button>
      </form>
    </div>
  </div>;
}
