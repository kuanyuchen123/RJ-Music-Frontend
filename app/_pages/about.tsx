import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PlayIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { albums } from "@/data/albums";
import { format, localePath, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { languageLinks } from "@/i18n/metadata";

export async function aboutMetadata(locale: Locale): Promise<Metadata> {
  const dict = await getDictionary(locale);
  return {
    title: dict.about.title,
    description: dict.about.description,
    alternates: languageLinks(locale, "/about"),
  };
}

const CHANNEL_URL =
  "https://music.youtube.com/channel/UCzQU5dNY4FN-y4C_w5YLTWA";

const featured = [
  "starstream-queens-2",
  "nightlife-love-songs",
  "when-spring-learns-my-name",
  "starstream-queens",
];

export async function AboutPage({ locale }: { locale: Locale }) {
  const dict = await getDictionary(locale);
  const text = dict.about;
  const details = [
    [text.story, text.storyPlaceholder],
    [text.process, text.processPlaceholder],
    [text.contact, text.contactPlaceholder],
  ];
  const songCount = albums.reduce((sum, album) => sum + album.tracks.length, 0);
  const portraits = albums.filter((album) => featured.includes(album.slug));

  return (
    <main className="page about">
      <div>
        <h1>{text.heading}</h1>
        <p className="page-intro">
          {format(text.intro, { albums: albums.length, songs: songCount })}
        </p>

        <dl className="my-8 flex flex-col gap-6">
          {details.map(([label, content]) => (
            <div key={label}>
              <dt className="font-heading font-semibold">{label}</dt>
              <dd className="text-muted-foreground">{content}</dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-wrap gap-2">
          <Button
            size="touch"
            className="max-md:px-4"
            nativeButton={false}
            render={
              <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" />
            }
          >
            <PlayIcon data-icon="inline-start" fill="currentColor" />
            {text.listen}
          </Button>
          <Button
            variant="outline"
            size="touch"
            className="max-md:px-4"
            nativeButton={false}
            render={<Link href={localePath(locale, "/characters")} />}
          >
            {text.meetCharacters}
          </Button>
        </div>
      </div>

      <div className="about-portraits" aria-hidden="true">
        {portraits.map((album) => (
          <Image
            key={album.slug}
            src={album.portrait}
            alt=""
            width={640}
            height={800}
            sizes="(max-width: 767px) 50vw, 280px"
          />
        ))}
      </div>
    </main>
  );
}
