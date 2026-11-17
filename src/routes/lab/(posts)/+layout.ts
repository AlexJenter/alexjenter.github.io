import { dev } from "$app/environment";
import { error } from "@sveltejs/kit";
import type { LayoutLoad } from "./$types";
import type { PostFrontmatter } from "$lib";

export const load = (async ({ url }) => {
  // Lazy glob + await ONLY the matching post's loader. Eager would statically
  // import every post's markdown — and transitively its diagrams (d3 etc.) —
  // into this universal chunk, shipped on every lab route. The matching page
  // module is being loaded by the route itself anyway, so awaiting it here
  // costs nothing extra. import: "metadata" narrows it to the frontmatter.
  const mdModules = import.meta.glob("/src/routes/lab/**/+page.md", {
    import: "metadata",
  });
  // Only the keys are used here (the loaders live in +layout.svelte): the
  // hero files that exist, to check them against the frontmatter.
  const heroFiles = Object.keys(
    import.meta.glob("/src/routes/lab/\\(posts\\)/*/Hero*.svelte"),
  );
  const slug = url.pathname.split("/").filter(Boolean).at(-1) ?? "";
  const dir = `/src/routes/lab/(posts)/${slug}`;

  const mdKey = `${dir}/+page.md` in mdModules ? `${dir}/+page.md` : undefined;
  const metadata = mdKey
    ? ((await mdModules[mdKey]()) as PostFrontmatter)
    : undefined;

  // `hero:` in the frontmatter and a Hero*.svelte next to the post go
  // together. Either one alone throws: that fails the build, and shows as an
  // error in dev, instead of a silent missing or empty first screen.
  const heroKey = metadata?.hero
    ? `${dir}/${metadata.hero.replace("./", "")}`
    : undefined;
  if (heroKey && !heroFiles.includes(heroKey))
    throw new Error(
      `${mdKey}: hero "${metadata!.hero}" wasn't found. The hero file must ` +
        `sit next to +page.md and be named Hero*.svelte.`,
    );
  const strayHero = heroFiles.find((k) => k.startsWith(`${dir}/`));
  if (metadata && !heroKey && strayHero)
    throw new Error(
      `${strayHero} exists, but ${mdKey} has no \`hero:\` in its frontmatter. ` +
        `Add \`hero: ./Hero.svelte\`, or remove the file.`,
    );

  // Drafts exist only while developing: the build skips them (see
  // prerender.handleHttpError in svelte.config.js), and the 404.html
  // fallback shows "not found" for their URLs.
  if (!dev && metadata?.status === "draft") error(404, "Not found");

  return {
    title: metadata?.title,
    short: metadata?.short,
    date: metadata?.date,
    description: metadata?.description,
    slug,
    /** module key of the hero (see +layout.svelte), when the post has one */
    hero: heroKey,
  };
}) satisfies LayoutLoad;
