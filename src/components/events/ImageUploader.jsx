import { useState } from "react";
import { Upload, X, Loader2, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";

export default function ImageUploader({ images = [], onChange, maxImages = 3 }) {
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = maxImages - images.length;
    const filesToUpload = files.slice(0, remainingSlots);

    setUploading(true);
    try {
      const uploadPromises = filesToUpload.map((file) =>
        base44.integrations.Core.UploadFile({ file })
      );
      const results = await Promise.all(uploadPromises);
      const newUrls = results.map((r) => r.file_url);
      onChange([...images, ...newUrls]);
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index) => {
    const newImages = images.filter((_, i) => i !== index);
    onChange(newImages);
  };

  return (
    <div className="space-y-4">
      {/* Image Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          {images.map((url, index) => (
            <div
              key={index}
              className={cn(
                "relative rounded-xl overflow-hidden aspect-video bg-slate-800",
                index === 0 && "col-span-3 md:col-span-2 md:row-span-2"
              )}
            >
              <img
                src={url}
                alt={`Event image ${index + 1}`}
                className="w-full h-full object-cover"
              />
              {index === 0 && (
                <span className="absolute bottom-2 left-2 bg-amber-500 text-black text-xs font-bold px-2 py-1 rounded">
                  Hero Image
                </span>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeImage(index)}
                className="absolute top-2 right-2 h-8 w-8 p-0 bg-slate-900/80 hover:bg-red-500 text-white rounded-full"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Upload Button */}
      {images.length < maxImages && (
        <label
          className={cn(
            "flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed rounded-xl cursor-pointer transition-colors",
            "border-slate-700 hover:border-amber-500 hover:bg-slate-800/50",
            uploading && "pointer-events-none opacity-60"
          )}
        >
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleUpload}
            className="hidden"
            disabled={uploading}
          />
          {uploading ? (
            <Loader2 className="h-10 w-10 text-amber-500 animate-spin" />
          ) : (
            <div className="p-4 bg-slate-800 rounded-full">
              <ImageIcon className="h-8 w-8 text-slate-400" />
            </div>
          )}
          <div className="text-center">
            <p className="text-slate-300 font-medium">
              {uploading ? "Uploading..." : "Click to upload images"}
            </p>
            <p className="text-slate-500 text-sm mt-1">
              {images.length} of {maxImages} images • First image is the hero
            </p>
          </div>
        </label>
      )}
    </div>
  );
}