"use client";

import type { AdminAlbum, AlbumDraft } from "@rj-music/shared";
import { useIsMutating, useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { ActionButton } from "@/components/admin/action-button";
import { DatePicker } from "@/components/admin/date-picker";
import { FileField, uploadKey } from "@/components/admin/file-field";
import { GenreField } from "@/components/admin/genre-field";
import { EditorLoading } from "@/components/admin/loading";
import { LoadError, Notice } from "@/components/admin/notice";
import {
  checkForm,
  emptyForm,
  newTrack,
  toForm,
  type ReleaseForm,
} from "@/components/admin/release-form";
import { SongFields } from "@/components/admin/song-fields";
import {
  useNavigationGuard,
  useUnsavedChanges,
} from "@/components/admin/unsaved-changes";
import { Badge } from "@/components/ui/badge";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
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
import { Spinner } from "@/components/ui/spinner";
import { AdminApiError, errorMessage, type Issue } from "@/lib/admin-api";
import {
  albumQuery,
  useAlbumAction,
  useCreateAlbum,
  useSaveAlbum,
} from "@/lib/admin-queries";
import { toastError, toastSuccess } from "@/lib/admin-toast";

type Goal = "save" | "publish";
type Problem = { title: string; issues: Issue[] };
type TextField = {
  [Key in keyof ReleaseForm]: ReleaseForm[Key] extends string ? Key : never;
}[keyof ReleaseForm];

const statusNames = { draft: "Draft", published: "Published", hidden: "Hidden" };
const typeItems = [
  { value: null, label: "Choose a type" },
  { value: "album", label: "Album" },
  { value: "ep", label: "EP" },
  { value: "single", label: "Single" },
] as const;

/** A new key starts the editor again with nothing left over. */
const useEditorKey = () => useReducer((version: number) => version + 1, 0);

export function NewRelease() {
  const [version, reset] = useEditorKey();

  // Next.js keeps this page after a draft is saved and its own page opens.
  // Clear it on the way out, so the next new release starts empty. Anything
  // that hasn't been saved is kept.
  const created = useRef(false);
  useLayoutEffect(
    () => () => {
      if (!created.current) return;
      created.current = false;
      reset();
    },
    [reset],
  );

  return (
    <Editor
      key={version}
      saved={null}
      onCreated={() => {
        created.current = true;
      }}
      onDiscard={reset}
    />
  );
}

export function EditRelease({ id }: { id: string }) {
  const { data, error, isFetching, refetch } = useQuery(albumQuery(id));
  const [version, reset] = useEditorKey();

  if (data) return <Editor key={version} saved={data} onDiscard={reset} />;
  if (!error) return <EditorLoading />;
  return (
    <div className="flex flex-col items-start gap-3">
      <BackLink />
      <LoadError
        error={error}
        retrying={isFetching}
        onRetry={() => void refetch()}
      />
    </div>
  );
}

function BackLink() {
  const guard = useNavigationGuard();
  return (
    <Link
      href="/admin"
      onNavigate={guard("/admin")}
      className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeftIcon className="size-4" aria-hidden="true" />
      Releases
    </Link>
  );
}

function Editor({
  saved,
  onCreated,
  onDiscard,
}: {
  /** The latest version from the API. Null for a new release. */
  saved: AdminAlbum | null;
  onCreated?: () => void;
  /** Must stay the same between renders. */
  onDiscard: () => void;
}) {
  const router = useRouter();
  const formId = useId();

  // What this form last saved. It can be newer than `saved` for a moment.
  const [justSaved, setJustSaved] = useState<AdminAlbum | null>(null);
  const current =
    justSaved && justSaved.revision > (saved?.revision ?? 0)
      ? justSaved
      : saved;

  // Only set while there are changes. Until then, the form shows the latest
  // version. Changes stay tied to the version they started from, so the API can
  // tell if it was also changed somewhere else.
  const [edit, setEdit] = useState<{
    form: ReleaseForm;
    base: AdminAlbum | null;
  } | null>(null);
  const currentForm = useMemo(
    () => (current ? toForm(current.draft) : emptyForm),
    [current],
  );
  const form = edit?.form ?? currentForm;

  // Problems found here are checked again as you type, so each one goes away
  // when it's fixed. Problems from the API stay until you save again.
  const [failedGoal, setFailedGoal] = useState<Goal | null>(null);
  const [apiProblem, setApiProblem] = useState<Problem | null>(null);
  // What's being saved. For a new release, this stays on until its page opens.
  const [goal, setGoal] = useState<Goal | null>(null);
  const { mutateAsync: create } = useCreateAlbum();
  const { mutateAsync: save } = useSaveAlbum();
  const { mutateAsync: publish } = useAlbumAction("publish");
  const uploads = useIsMutating({ mutationKey: uploadKey(formId) });

  const [created, setCreated] = useState(false);
  useUnsavedChanges(!created && (edit !== null || uploads > 0), onDiscard);

  const update = (
    changes:
      | Partial<ReleaseForm>
      | ((form: ReleaseForm) => Partial<ReleaseForm>),
  ) => {
    setEdit((previous) => {
      const { form, base } = previous ?? { form: currentForm, base: current };
      const next = typeof changes === "function" ? changes(form) : changes;
      return { form: { ...form, ...next }, base };
    });
  };

  const wasPublished = current?.firstPublishedAt != null;
  const isPublished = current?.status === "published";

  const checkAgain = failedGoal && checkForm(form, failedGoal, wasPublished);
  const problem: Problem | null =
    checkAgain && "issues" in checkAgain
      ? {
          title:
            failedGoal === "publish"
              ? "This isn't ready to publish yet"
              : "Some fields need fixing",
          issues: checkAgain.issues,
        }
      : apiProblem;

  // The API adds "album." when the problem is in a saved draft.
  const errorFor = (path: string) =>
    problem?.issues.find((issue) => issue.path.replace(/^album\./, "") === path)
      ?.message;

  function showError(error: unknown) {
    setApiProblem({
      title: errorMessage(error),
      issues: error instanceof AdminApiError ? error.issues : [],
    });
    window.scrollTo({ top: 0 });
  }

  /** Returns true if a new release's own page is opening. */
  async function saveForm(goal: Goal, draft: AlbumDraft) {
    let album = edit ? edit.base : current;
    const isNew = !album;
    try {
      if (!album) album = await create(draft);
      else if (edit)
        album = await save({
          id: album.id,
          revision: album.revision,
          album: draft,
        });
    } catch (error) {
      showError(error);
      return false;
    }

    // Saved, even if publishing fails. Trying again uses this version.
    if (isNew) {
      setCreated(true);
      onCreated?.();
    } else {
      setJustSaved(album);
      setEdit(null);
    }

    if (goal === "save") {
      toastSuccess(
        album.status === "published"
          ? "Draft saved. Visitors won't see the changes until you publish them."
          : "Draft saved",
      );
    } else {
      try {
        album = await publish(album);
        if (!isNew) setJustSaved(album);
        toastSuccess(`${album.draft.title} is now published`);
      } catch (error) {
        // A new release is about to open its own page, so use a toast there.
        if (isNew) toastError(error, "Saved as a draft, but not published");
        else showError(error);
      }
    }

    // Its details are already loaded, so the page opens without waiting.
    if (isNew) router.replace(`/admin/releases/${album.id}`);
    return isNew;
  }

  async function submit(nextGoal: Goal) {
    if (waiting) return;
    setApiProblem(null);
    const checked = checkForm(form, nextGoal, wasPublished);
    if ("issues" in checked) {
      setFailedGoal(nextGoal);
      window.scrollTo({ top: 0 });
      return;
    }
    setFailedGoal(null);

    // Only locks the form once there's something to save, so you don't lose
    // your place when a field needs fixing.
    setGoal(nextGoal);
    const leaving = await saveForm(nextGoal, checked.album);
    if (!leaving) setGoal(null);
  }

  const text = (key: TextField, path: string = key) => ({
    id: `release-${key}`,
    value: form[key],
    "aria-invalid": errorFor(path) ? true : undefined,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      update({ [key]: event.target.value }),
    className: "h-11",
  });
  const invalid = (path: string) => (errorFor(path) ? true : undefined);

  const waiting = goal !== null || uploads > 0;

  return (
    <form
      className="flex max-w-3xl flex-col gap-8"
      // Saving replaces the form with the saved version, so stop edits that
      // would be lost.
      inert={goal !== null}
      // Show our own messages instead of the browser's.
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit("save");
      }}
    >
      <div className="flex flex-col items-start gap-3">
        <BackLink />
        <div className="flex flex-wrap items-center gap-3">
          <h1>{current ? current.draft.title : "New release"}</h1>
          {current && (
            <Badge variant={isPublished ? "default" : "secondary"}>
              {statusNames[current.status]}
            </Badge>
          )}
          {edit ? (
            <Badge variant="outline">Not saved</Badge>
          ) : (
            current?.hasUnpublishedChanges && (
              <Badge variant="outline">Unpublished changes</Badge>
            )
          )}
        </div>
      </div>

      {problem && <Notice {...problem} />}

      <FieldSet>
        <FieldLegend>Details</FieldLegend>
        <FieldDescription>
          Drafts only need a title. Fields marked * are needed to publish.
        </FieldDescription>
        <FieldGroup>
          <Field data-invalid={invalid("title")}>
            <FieldLabel htmlFor="release-title">Title *</FieldLabel>
            <Input {...text("title")} maxLength={200} />
            <FieldError>{errorFor("title")}</FieldError>
          </Field>

          <div className="grid gap-6 sm:grid-cols-2">
            <Field data-invalid={invalid("releaseType")}>
              <FieldLabel id="release-type-label" htmlFor="release-type">
                Type *
              </FieldLabel>
              <Select
                items={typeItems}
                value={form.releaseType || null}
                onValueChange={(value) => {
                  const releaseType = value ?? "";
                  // A single's song usually has the same title.
                  const addSong =
                    releaseType === "single" && form.tracks.length === 0;
                  update({
                    releaseType,
                    ...(addSong ? { tracks: [newTrack(form.title)] } : {}),
                  });
                }}
              >
                <SelectTrigger
                  id="release-type"
                  size="touch"
                  className="w-full"
                  aria-labelledby="release-type-label release-type"
                  aria-invalid={invalid("releaseType")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectGroup>
                    {typeItems.map(({ value, label }) => (
                      <SelectItem
                        key={label}
                        value={value}
                        className="min-h-11 px-2.5"
                      >
                        {label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldError>{errorFor("releaseType")}</FieldError>
            </Field>

            <Field data-invalid={invalid("releaseDate")}>
              <FieldLabel id="release-date-label" htmlFor="release-date">
                Release date
              </FieldLabel>
              <DatePicker
                id="release-date"
                labelId="release-date-label"
                value={form.releaseDate}
                invalid={invalid("releaseDate")}
                onChange={(releaseDate) => update({ releaseDate })}
              />
              <FieldError>{errorFor("releaseDate")}</FieldError>
            </Field>

            <Field data-invalid={invalid("genre.en")}>
              <FieldLabel htmlFor="release-genreEn">Genre in English</FieldLabel>
              <GenreField
                id="release-genreEn"
                value={form.genreEn}
                invalid={invalid("genre.en")}
                onChange={(genreEn, genreZh) =>
                  update({ genreEn, ...(genreZh ? { genreZh } : {}) })
                }
              />
              <FieldError>{errorFor("genre.en")}</FieldError>
            </Field>

            <Field data-invalid={invalid("genre.zh-Hant")}>
              <FieldLabel htmlFor="release-genreZh">
                Genre in Chinese
              </FieldLabel>
              <Input
                {...text("genreZh", "genre.zh-Hant")}
                lang="zh-Hant"
                maxLength={200}
              />
              <FieldError>{errorFor("genre.zh-Hant")}</FieldError>
            </Field>
          </div>

          <Field data-invalid={invalid("slug")}>
            <FieldLabel htmlFor="release-slug">Web address name</FieldLabel>
            <Input
              {...text("slug")}
              value={wasPublished ? (current?.slug ?? "") : form.slug}
              placeholder={current?.slug ?? "Made from the title"}
              disabled={wasPublished}
              maxLength={100}
            />
            <FieldDescription>
              {wasPublished
                ? "This can't change after publishing, so shared links keep working."
                : "Leave this empty to make one from the title. It's locked after publishing."}
            </FieldDescription>
            <FieldError>{errorFor("slug")}</FieldError>
          </Field>
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Links</FieldLegend>
        <FieldGroup>
          <Field data-invalid={invalid("youtubeMusicUrl")}>
            <FieldLabel htmlFor="release-youtubeMusicUrl">
              YouTube Music link *
            </FieldLabel>
            <Input
              inputMode="url"
              {...text("youtubeMusicUrl")}
              placeholder="https://music.youtube.com/playlist?list=..."
            />
            <FieldError>{errorFor("youtubeMusicUrl")}</FieldError>
          </Field>
          <Field data-invalid={invalid("mvUrl")}>
            <FieldLabel htmlFor="release-mvUrl">MV link</FieldLabel>
            <Input
              inputMode="url"
              {...text("mvUrl")}
              placeholder="https://www.youtube.com/watch?v=..."
            />
            <FieldError>{errorFor("mvUrl")}</FieldError>
          </Field>
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Images</FieldLegend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field data-invalid={invalid("cover")}>
            <FieldLabel htmlFor="release-cover">Cover *</FieldLabel>
            <FieldDescription>
              Square, ideally at least 1500×1500.
            </FieldDescription>
            <FileField
              formId={formId}
              id="release-cover"
              kind="cover"
              label="cover"
              value={form.cover}
              error={errorFor("cover")}
              onChange={(cover) => update({ cover })}
            />
          </Field>
          <Field data-invalid={invalid("portrait")}>
            <FieldLabel htmlFor="release-portrait">
              Character portrait
            </FieldLabel>
            <FieldDescription>
              4:5 without text, ideally 1600×2000. The cover is used if this is
              empty.
            </FieldDescription>
            <FileField
              formId={formId}
              id="release-portrait"
              kind="portrait"
              label="portrait"
              value={form.portrait}
              error={errorFor("portrait")}
              onChange={(portrait) => update({ portrait })}
            />
          </Field>
        </div>
      </FieldSet>

      <SongFields
        formId={formId}
        tracks={form.tracks}
        mainPreviewTrackId={form.mainPreviewTrackId}
        errorFor={errorFor}
        onChange={(tracks) => update({ tracks })}
        onPreview={(trackId, preview) =>
          update((current) => ({
            tracks: current.tracks.map((track) =>
              track.id === trackId ? { ...track, preview } : track,
            ),
          }))
        }
        onMainPreview={(mainPreviewTrackId) => update({ mainPreviewTrackId })}
      />

      <div className="admin-actions">
        <ActionButton
          type="submit"
          variant="outline"
          size="touch"
          className="max-md:px-4"
          pending={goal === "save"}
          disabled={waiting}
        >
          Save draft
        </ActionButton>
        <ActionButton
          size="touch"
          className="max-md:px-4"
          pending={goal === "publish"}
          disabled={waiting}
          onClick={() => submit("publish")}
        >
          {isPublished ? "Publish changes" : "Publish"}
        </ActionButton>
        {uploads > 0 && (
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> Uploading
          </span>
        )}
      </div>
    </form>
  );
}
