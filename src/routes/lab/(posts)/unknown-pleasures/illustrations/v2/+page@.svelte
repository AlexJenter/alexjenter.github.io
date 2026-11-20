<script lang="ts">
    import {
        Drawer,
        Slider,
        Select,
        Toggle,
        Button,
    } from "$lib/components/gui";
    import {
        PAPERS,
        cropMarks,
        markSlug,
        presetOf,
        type Paper,
    } from "../plot";
    import { buildPaths, defaults } from "./art";
    import { hashState, type Fields } from "../settings.svelte";

    // `@` in the file name resets the layout chain to the root layout, so the
    // (posts) layout (article header, hero lookup) does not wrap this page.

    // Everything the drawer sets: defaults and ranges once, here. The URL hash
    // holds the values that differ from them (see ../settings.svelte.ts). Add a field
    // for every new art param.
    const fields = {
        w: { default: PAPERS.A4[0], min: 50, max: 600 },
        h: { default: PAPERS.A4[1], min: 50, max: 600 },
        m: { default: 15, min: 0, max: 40 },
        pen: { default: 0.3, min: 0.1, max: 1 },
        marks: { default: true },
        amp: { default: defaults.amplitude, min: 0, max: 1 },
    } satisfies Fields;

    const s = hashState(fields);

    // Preset and orientation are views of width/height, not state of their
    // own: picking a preset overwrites both, editing either one by hand makes
    // it "Custom" (unless it lands on a preset again).
    const preset = $derived(presetOf(s.w, s.h));
    const landscape = $derived(s.w > s.h);

    function setPreset(name: string) {
        if (!(name in PAPERS)) return; // "Custom" just keeps the sizes
        const [a, b] = PAPERS[name as Paper];
        [s.w, s.h] = landscape ? [b, a] : [a, b];
    }

    function setLandscape(on: boolean) {
        if (on === landscape) return;
        [s.w, s.h] = [s.h, s.w];
    }

    const sheet = $derived({ width: s.w, height: s.h, margin: s.m });
    // Marks sit outside the sheet, so the viewBox grows by a slug on every
    // side. It starts at -slug: art coordinates stay 0,0 = sheet top left.
    const slug = $derived(s.marks ? markSlug(s.pen) : 0);
    const paths = $derived(buildPaths(sheet, { amplitude: s.amp }));

    let svg = $state<SVGSVGElement>();

    // Download what is on screen, minus the screen-only parts (data-screen).
    // The colour is a literal attribute in the file; the page only overrides
    // it with CSS.
    function download() {
        const copy = svg!.cloneNode(true) as SVGSVGElement;
        copy.querySelectorAll("[data-screen]").forEach((el) => el.remove());
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
            new Blob([new XMLSerializer().serializeToString(copy)], {
                type: "image/svg+xml",
            }),
        );
        a.download = `unknown-pleasures-v2-${s.w}x${s.h}mm${s.marks ? "-marks" : ""}.svg`;
        a.click();
        URL.revokeObjectURL(a.href);
    }
</script>

<svelte:head>
    <title>Unknown Pleasures — illustration v2</title>
    <meta name="robots" content="noindex" />
</svelte:head>

<div class="scroller">
    <div class="hero-stage stage">
        <svg
            bind:this={svg}
            xmlns="http://www.w3.org/2000/svg"
            width="{s.w + 2 * slug}mm"
            height="{s.h + 2 * slug}mm"
            viewBox="{-slug} {-slug} {s.w + 2 * slug} {s.h + 2 * slug}"
            style="--ar: {(s.w + 2 * slug) / (s.h + 2 * slug)}"
            role="img"
            aria-label="Plot preview on a {s.w} by {s.h} mm sheet"
        >
            <!-- with marks on, they show the sheet; the outline would double it -->
            {#if !s.marks}
                <rect data-screen class="sheet" width={s.w} height={s.h} />
            {/if}
            <g
                fill="none"
                stroke="#000"
                stroke-width={s.pen}
                stroke-linejoin="round"
                stroke-linecap="round"
            >
                {#each paths as d, i (i)}
                    <path {d} />
                {/each}
                {#if s.marks}<path d={cropMarks(sheet)} />{/if}
            </g>
        </svg>
    </div>

    <Drawer title="Plot" grid={true} read={false}>
        <div class="area-A">
            <Select
                bind:value={() => preset, setPreset}
                options={[...Object.keys(PAPERS), "Custom"].map((k) => ({
                    value: k,
                    label: k,
                }))}
                label="Paper"
            />
            <Slider
                bind:value={s.w}
                min={fields.w.min}
                max={fields.w.max}
                step={0.1}
                label="Width mm"
            />
            <Slider
                bind:value={s.h}
                min={fields.h.min}
                max={fields.h.max}
                step={0.1}
                label="Height mm"
            />
            <Toggle
                bind:value={() => landscape, setLandscape}
                label="Landscape"
            />
            <Toggle bind:value={s.marks} label="Crop marks" />
            <Slider
                bind:value={s.m}
                min={fields.m.min}
                max={fields.m.max}
                step={1}
                label="Margin mm"
            />
            <Slider
                bind:value={s.pen}
                min={fields.pen.min}
                max={fields.pen.max}
                step={0.05}
                label="Pen mm"
            />
        </div>
        <div class="area-B">
            <Slider
                bind:value={s.amp}
                min={fields.amp.min}
                max={fields.amp.max}
                step={0.01}
                label="Amplitude"
            />
            <Button onclick={download} label="Download SVG" />
        </div>
    </Drawer>
</div>

<style>
    /* The same shape as the post hero shell: a first screen with its own
       scroller, the stage pinned at the top, the drawer sliding over it. */
    .scroller {
        height: 100svh;
        overflow-y: auto;
        scrollbar-width: none;
    }

    .scroller::-webkit-scrollbar {
        display: none;
    }

    .stage {
        display: flex;
        justify-content: center;
        align-items: center;
        container-type: size;
        box-sizing: border-box;
        padding: var(--space-8) var(--space-8)
            calc(var(--drawer-peek, 3rem) + var(--space-4));
    }

    svg {
        display: block;
        /* cq units measure the content box, so the padding is already out */
        width: min(100cqw, 100cqh * var(--ar));
        height: min(100cqh, 100cqw / var(--ar));
    }

    .sheet {
        fill: var(--color-bg);
        stroke: var(--color-border);
        stroke-width: 0.3;
    }

    g {
        stroke: var(--color-text);
    }
</style>
