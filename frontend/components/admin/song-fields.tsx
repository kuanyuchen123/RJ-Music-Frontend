"use client";

import { maxUploadMegabytes, type Track } from "@rj-music/shared";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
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
import { useConfirm } from "@/hooks/use-confirm";

export function SongFields({
  formId,
  tracks,
  mainTrackId,
  errorFor,
  onChange,
  onAudio,
  onMainSong,
}: {
  formId: string;
  tracks: Track[];
  mainTrackId: string | null;
  errorFor: (path: string) => string | undefined;
  onChange: (tracks: Track[]) => void;
  /**
   * Separate from onChange because an upload can finish after other songs have
   * changed, so it mustn't bring back an old list.
   */
  onAudio: (trackId: string, audio: string | null) => void;
  onMainSong: (trackId: string) => void;
}) {
  // Keeps the name too, as the song is gone while the dialog fades out.
  const deleting = useConfirm<{ id: string; name: string }>();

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
  const withAudio = tracks
    .filter((track) => track.audio)
    .map(({ id }) => ({ value: id, label: nameOf(id) }));
  // If none is chosen, the first song with an MP3 is used.
  const mainSong =
    withAudio.find(({ value }) => value === mainTrackId) ??
    withAudio[0];

  return (
    <FieldSet>
      <FieldLegend>Songs</FieldLegend>
      <FieldDescription>
        MP3s are optional, up to {maxUploadMegabytes.audio} MB each. Visitors can
        play the full song, and could save a copy.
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
                      deleting.ask({ id: track.id, name: nameOf(track.id) })
                    }
                    aria-label={`Delete song ${number}`}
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
                id={`audio-${track.id}`}
                kind="audio"
                label={`MP3 for song ${number}`}
                value={track.audio}
                error={errorFor(`tracks.${index}.audio`)}
                onChange={(audio) => onAudio(track.id, audio)}
              />
            </SortableItem>
          );
        }}
      </SortableList>

      <ConfirmDialog
        key={deleting.visit}
        open={deleting.open}
        title={`Delete ${deleting.item?.name}?`}
        description="This removes the song and its MP3, if it has one, from this release. You'll still need to save your changes."
        action="Delete song"
        onClose={deleting.close}
        onConfirm={() => {
          onChange(tracks.filter(({ id }) => id !== deleting.item?.id));
          deleting.close();
        }}
      />

      <Button
        variant="outline"
        size="touch"
        className="self-start"
        onClick={() => onChange([...tracks, newTrack()])}
      >
        <PlusIcon data-icon="inline-start" />
        Add song
      </Button>

      {mainSong && (
        <Field
          data-invalid={errorFor("mainTrackId") ? true : undefined}
        >
          <FieldLabel id="main-song-label" htmlFor="main-song">
            Main song
          </FieldLabel>
          <Select
            items={withAudio}
            value={mainSong.value}
            onValueChange={(id) => id && onMainSong(id)}
          >
            <SelectTrigger
              id="main-song"
              size="touch"
              aria-labelledby="main-song-label main-song"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {withAudio.map(({ value, label }) => (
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
            The song for this release&apos;s Play song button.
          </FieldDescription>
          <FieldError>{errorFor("mainTrackId")}</FieldError>
        </Field>
      )}
    </FieldSet>
  );
}
