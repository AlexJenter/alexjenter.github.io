<script lang="ts">
    import Canvas from "$lib/components/Canvas.svelte";
    import { cssVar, theme } from "$lib/theme.svelte";
    import data from "./cp1919.json" with { type: "json" };

    const update = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        const dpr = window.devicePixelRatio || 1;
        const px = (n: number) => n * dpr;

        ctx.lineWidth = px(1);
        ctx.strokeStyle = cssVar("--color-text", "#A9AFBC");

        const vw = 0.01 * w;
        const scale = 0.3 * vw;
        const marginTop = 10 * vw;
        const marginBottom = 1 * vw;
        const yIncrement = (h - marginBottom - marginTop) / data.pulses.length;
        const nPulses = data.pulses.length;
        const n = data.pulses[0].length;

        const pts = data.pulses.toReversed();

        let skyline: number[] = [];

        pts.forEach((pulse, pulseIndex) => {
            const pulseY = (nPulses - pulseIndex) * yIncrement + marginTop;
            ctx.beginPath();
            ctx.moveTo(0, pulseY);
            // skyline[0] = pulseY;

            pulse.forEach((y, i) => {
                const x = (i / (n - 1)) * w;
                const currentY = -1 * y * scale + pulseY;
                const minY =
                    pulseIndex > 0 ? Math.min(currentY, skyline[i]) : currentY;

                ctx.lineTo(x, minY);
                skyline[i] = minY;
            });

            ctx.stroke();
        });
        return false;
    };
</script>

<div class="experience">
    {#key theme.resolved}
        <Canvas {update} label="80 stacked pulses from pulsar CP 1919, redrawn after the Unknown Pleasures cover" />
    {/key}
</div>

<style>
    .experience {
        width: 100%;
        /*height: 800px;*/
        aspect-ratio: 1;
    }
</style>
