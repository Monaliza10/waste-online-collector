"use client";
import { useState } from "react";
import { createClient } from "../lib/supabaseClient";

export default function ImageUpload({
  user,
  selectedLat,
  selectedLng,
}: {
  user: any;
  selectedLat: number | null;
  selectedLng: number | null;
}) {
  const supabase = createClient();
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedLat === null || selectedLng === null) {
      setError("Please select the location on the map first.");
      return;
    }
    if (!file) {
      setError("Please choose an image first.");
      return;
    }

    setUploading(true);
    setError("");
    setSuccessMessage("");

    const filePath = `${user.id}/${Date.now()}_${file.name}`;
    const { error: uploadError } = await supabase.storage.from("waste-images").upload(filePath, file);

    if (uploadError) {
      const isRlsError = uploadError.message.toLowerCase().includes("row-level security");
      setError(isRlsError ? "Storage upload blocked by RLS policy on the waste-images bucket." : uploadError.message);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage.from("waste-images").getPublicUrl(filePath);
    const publicUrl = data.publicUrl;
    setUrl(publicUrl);

    const baseTask = {
      user_id: user.id,
      status: "requested",
      description: description.trim() || "Waste image submitted",
    };

    const { data: insertedTask, error: taskError } = await supabase
      .from("tasks")
      .insert({
        ...baseTask,
        image_url: publicUrl,
        lat: selectedLat,
        lng: selectedLng,
      })
      .select("id")
      .maybeSingle();

    if (taskError) {
      const isRlsInsertError = taskError.message.toLowerCase().includes("row-level security");
      if (!isRlsInsertError) {
        setError(taskError.message);
        setUploading(false);
        return;
      }

      const { data: fallbackTask, error: fallbackError } = await supabase
        .from("tasks")
        .insert(baseTask)
        .select("id")
        .maybeSingle();

      if (fallbackError || !fallbackTask?.id) {
        setError(taskError.message);
        setUploading(false);
        return;
      }

      const { error: enrichError } = await supabase
        .from("tasks")
        .update({ image_url: publicUrl, lat: selectedLat, lng: selectedLng })
        .eq("id", fallbackTask.id)
        .eq("user_id", user.id);

      if (enrichError) {
        setSuccessMessage("Request submitted, but image/location details were blocked by policy.");
      } else {
        setSuccessMessage("Image uploaded and request submitted successfully.");
      }

      setDescription("");
      setFile(null);
      setUploading(false);
      return;
    }

    if (insertedTask?.id) {
      setSuccessMessage("Image uploaded and request submitted successfully.");
      setDescription("");
      setFile(null);
    }

    setUploading(false);
  };

  return (
    <div className="my-6 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-[0_12px_30px_rgba(15,23,42,0.06)]">
      <h3 className="mb-2 font-semibold">Add Photo and Description</h3>
      {selectedLat !== null && selectedLng !== null && (
        <p className="mb-2 text-xs text-sky-700">
          Location ready: {selectedLat.toFixed(5)}, {selectedLng.toFixed(5)}
        </p>
      )}
      <form onSubmit={handleUpload} className="flex flex-col gap-2">
        <input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-full file:border-0 file:bg-[#2dce89] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-[#25b877]"
        />
        <textarea
          placeholder="Add a short description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
          rows={3}
        />
        <button
          type="submit"
          className="rounded-lg bg-[#2dce89] px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-[#25b877] disabled:opacity-60"
          disabled={uploading || selectedLat === null || selectedLng === null}
        >
          {uploading ? "Uploading..." : "Upload"}
        </button>
        {error && <div className="text-sm text-rose-700">{error}</div>}
        {successMessage && <div className="text-sm text-emerald-700">{successMessage}</div>}
        {url && (
          <div className="mt-2">
            <span className="text-sky-700">Uploaded!</span>
            <img src={url} alt="Uploaded waste" className="mt-2 max-h-40 rounded border border-slate-200" />
          </div>
        )}
      </form>
    </div>
  );
}
