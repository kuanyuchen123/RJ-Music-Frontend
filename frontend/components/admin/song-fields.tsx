"use client";

import type { Track } from "@rj-music/shared";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { FileField } from "@/components/admin/file-field";
import { newTrack } from "@/components/admin/release-form";
import {
  DragHandle,
  MoveMenu,
  SortableItem,
  SortableList,
} from "@/components/admin/sortable-list";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function SongFields({
  formId,
  tracks,
  mainPreviewTrackId,
  errorFor,
  onChange,
  onPreview,
  onMainPreview,
}: {
  formId: string;
  tracks: Track[];
  mainPreviewTrackId: string | null;
  errorFor: (path: string) => string | undefined;
  onChange: (tracks: Track[]) => void;
  /**
   * Separate from onChange because an upload can finish after other songs have
   * changed, so it mustn't bring back an old list.
   */
  onPreview: (trackId: string, preview: string | null) => void;
  onMainPreview: (trackId: string) => void;
}) {
  const update = (index: number, changes: Partial<Track>) =>
    onChange(
      tracks.map((track, i) => (i === index ? { ...track, ...changes } : track)),
    );

  function move(id: string, to: number) {
    const track = tracks.find((item) => item.id === id);
    if (!track) return;
    const next = tracks.filter((item) => item !== track);
    next.splice(to, 0, track);
    onChange(next);
  }

  const nameOf = (id: string) => {
    const index = tracks.findIndex((track) => track.id === id);
    return tracks[index]?.title || `song ${index + 1}`;
  };
  const withPreview = tracks
    .filter((track) => track.preview)
    .map(({ id }) => ({ value: id, label: nameOf(id) }));
  // If none is chosen, the first song with a preview is used.
  const mainPreview =
    withPreview.find(({ value }) => value === mainPreviewTrackId) ??
    withPreview[0];

  return (
    <FieldSet>
      <FieldLegend>Songs</FieldLegend>
      <FieldDescription>
        Previews are optional. They must be MP3s of up to 30 seconds.
      </FieldDescription>
      <FieldError>{errorFor("tracks")}</FieldError>

      <SortableList
        ids={tracks.map((track) => track.id)}
        nameOf={nameOf}
        onMove={move}
        className="flex flex-col gap-6"
      >
        {(trackId) => {
          const index = tracks.findIndex(({ id }) => id === trackId);
          const track = tracks[index];
          if (!track) return null;
          const number = index + 1;
          const error =
            errorFor(`tracks.${index}.title`) ?? errorFor(`tracks.${index}.id`);
          return (
            <SortableItem
              key={track.id}
              id={track.id}
              className="flex flex-col gap-3 rounded-lg"
            >
              <Field data-invalid={error ? true : undefined}>
                <FieldLabel htmlFor={`song-${track.id}`}>
                  Song {number}
                </FieldLabel>
                <div className="flex items-center gap-1">
                  <DragHandle name={`song ${number}`} />
                  <Input
                    id={`song-${track.id}`}
                    value={track.title}
                    maxLength={200}
                    aria-invalid={error ? true : undefined}
                    onChange={(event) =>
                      update(index, { title: event.target.value })
                    }
                    className="h-11"
                  />
                  <Button
                    variant="ghost"
                    size="icon-touch"
                    onClick={() =>
                      onChange(tracks.filter(({ id }) => id !== track.id))
                    }
                    aria-label={`Remove song ${number}`}
                  >
                    <Trash2Icon />
                  </Button>
                  <MoveMenu
                    name={`song ${number}`}
                    place={index}
                    count={tracks.length}
                    onMove={(to) => move(track.id, to)}
                  />
                </div>
                <FieldError>{error}</FieldError>
              </Field>

              <FileField
                formId={formId}
                id={`preview-${track.id}`}
                kind="preview"
                label={`preview for song ${number}`}
                value={track.preview}
                error={errorFor(`tracks.${index}.preview`)}
                onChange={(preview) => onPreview(track.id, preview)}
              />
            </SortableItem>
          );
        }}
      </SortableList>

      <Button
        variant="outline"
        size="touch"
        className="self-start"
        onClick={() => onChange([...tracks, newTrack()])}
      >
        <PlusIcon data-icon="inline-start" />
        Add song
      </Button>

      {mainPreview && (
        <Field
          data-invalid={errorFor("mainPreviewTrackId") ? true : undefined}
        >
          <FieldLabel id="main-preview-label" htmlFor="main-preview">
            Main preview
          </FieldLabel>
          <Select
            items={withPreview}
            value={mainPreview.value}
            onValueChange={(id) => id && onMainPreview(id)}
          >
            <SelectTrigger
              id="main-preview"
              size="touch"
              aria-labelledby="main-preview-label main-preview"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {withPreview.map(({ value, label }) => (
                  <SelectItem
                    key={value}
                    value={value}
                    className="min-h-11 px-2.5"
                  >
                    {label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            The song for this release&apos;s Preview button.
          </FieldDescription>
          <FieldError>{errorFor("mainPreviewTrackId")}</FieldError>
        </Field>
      )}
    </FieldSet>
  );
}
