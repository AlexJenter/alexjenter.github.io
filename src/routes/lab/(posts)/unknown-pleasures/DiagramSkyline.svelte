<script lang="ts">
    import Canvas from "$lib/components/Canvas.svelte";
    import { cssVar, theme } from "$lib/theme.svelte";
    import data from "./cp1919.json" with { type: "json" };

    const maxLength = 13;
    let step = $state(0);

    const update = (
        ctx: CanvasRenderingContext2D,
        w: number,
        h: number,
        dt: number,
    ) => {
        const dpr = window.devicePixelRatio || 1;
        const px = (n: number) => n * dpr;

        if (dt > 0) step = (step + 1) % maxLength;

        ctx.lineWidth = px(1);

        const vw = 0.01 * w;
        const scale = 0.4 * vw;
        const marginTop = 12 * vw;
        const yIncrement = 1.55 * vw;
        const n = data.pulses[0].length;

        ctx.clearRect(0, 0, w, h);

        const pulses = data.pulses.toReversed();
        pulses.length = maxLength;

        let skyline: number[] = [];

        let active: Path2D | undefined;
        pulses.forEach((pulse, pulseIndex) => {
            const pulseY = (maxLength - pulseIndex) * yIncrement + marginTop;
            const path = new Path2D();
            path.moveTo(0, pulseY);

            pulse.forEach((y, i) => {
                const x = ((i + 1) / n) * w;
                const currentY = -1 * y * scale + pulseY;
                const minY =
                    pulseIndex > 0 ? Math.min(currentY, skyline[i]) : currentY;

                path.lineTo(x, minY);
                skyline[i] = minY;
            });
            if (pulseIndex === step) {
                active = path;
                return;
            }

            if (pulseIndex < step) {
                ctx.strokeStyle = cssVar("--color-accent-warm", "#ab4f1d");
            } else {
                ctx.strokeStyle = cssVar("--color-text-dim", "#8a877f");
            }

            ctx.stroke(path);
        });

        if (active) {
            ctx.strokeStyle = cssVar("--color-text", "#1a1916");
            ctx.stroke(active);
        }
    };
</script>

<div class="experience">
    <div class="readout">
        <output>#{String(step).padStart(3, "0")}</output>
    </div>
    {#key theme.resolved}
        <Canvas {update} fps={1} label="Diagram of the skyline method: 13 stacked pulses, each clipped by those in front of it, with a highlight stepping from the front line to the back" />
    {/key}
</div>

<style>
    .experience {
        margin: var(--space-prose-block);
        width: 100%;
        aspect-ratio: 3/1;
        position: relative;
        /*outline: 1px dashed white;*/
    }
    .readout {
        font-family: var(--font-mono);
        position: absolute;
        inset: 0;
        color: var(--color-text-muted);
    }
</style>
