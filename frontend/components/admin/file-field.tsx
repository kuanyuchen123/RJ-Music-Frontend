"use client";

import type { UploadKind } from "@rj-music/shared";
import { useMutation } from "@tanstack/react-query";
import { UploadIcon } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
import { PreviewPlayer } from "@/components/admin/preview-player";
import { Button } from "@/components/ui/button";
import { FieldDescription, FieldError } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { adminApi, errorMessage } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

const accept: Record<UploadKind, string> = {
  cover: "image/jpeg,image/png,image/webp",
  portrait: "image/jpeg,image/png,image/webp",
  preview: "audio/mpeg,.mp3",
};

/** Lets a form count its own uploads with useIsMutating. */
export const uploadKey = (formId: string) => ["admin", "upload", formId];

/** Uploads a file straight away, but it isn't used until the form is saved. */
export function FileField({
  id,
  formId,
  kind,
  label,
  value,
  error,
  onChange,
}: {
  id: string;
  formId: string;
  kind: UploadKind;
  /** Describes the file for screen readers, such as "cover". */
  label: string;
  value: string | null;
  error?: string;
  onChange: (path: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useMutation({
    mutationKey: uploadKey(formId),
    mutationFn: (file: File) => adminApi.upload(kind, file),
    onSuccess: ({ path }) => onChange(path),
  });
  const uploading = upload.isPending;
  const imageClass = cn(
    "w-40 rounded-sm object-cover",
    kind === "cover" ? "aspect-square" : "aspect-4/5",
  );

  return (
    <div className="flex flex-col items-start gap-2">
      {value && kind === "preview" && (
        <PreviewPlayer key={value} src={value} label={label} />
      )}
      {kind !== "preview" && uploading && <Skeleton className={imageClass} />}
      {kind !== "preview" && value && !uploading && (
        <Image
          src={value}
          alt={`Current ${label}`}
          width={160}
          height={kind === "cover" ? 160 : 200}
          unoptimized
          className={imageClass}
        />
      )}

      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          id={id}
          type="file"
          accept={accept[kind]}
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Cleared so choosing the same file again still uploads it.
            event.target.value = "";
            if (file) upload.mutate(file);
          }}
        />
        <Button
          variant="outline"
          size="touch"
          disabled={uploading}
          onClick={() => input.current?.click()}
          aria-label={`${value ? "Replace" : "Upload"} ${label}`}
        >
          {uploading ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <UploadIcon data-icon="inline-start" />
          )}
          {uploading ? "Uploading" : value ? "Replace" : "Upload"}
        </Button>
        {value && !uploading && (
          <Button
            variant="ghost"
            size="touch"
            onClick={() => {
              upload.reset();
              onChange(null);
            }}
            aria-label={`Remove ${label}`}
          >
            Remove
          </Button>
        )}
      </div>

      {upload.data?.warnings.map((warning) => (
        <FieldDescription key={warning}>{warning}</FieldDescription>
      ))}
      <FieldError>
        {upload.error ? errorMessage(upload.error) : error}
      </FieldError>
    </div>
  );
}
