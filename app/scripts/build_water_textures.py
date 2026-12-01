from __future__ import annotations

import argparse
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


TILE_SIZE = 1024
def base_texture(source: Path) -> Image.Image:
    image = Image.open(source).convert("RGB")
    side = min(image.size)
    left = (image.width - side) // 2
    top = (image.height - side) // 2
    square = image.crop((left, top, left + side, top + side))
    square = square.resize((TILE_SIZE, TILE_SIZE), Image.Resampling.LANCZOS)
    pixels = np.asarray(square, dtype=np.float32)
    margin = TILE_SIZE // 7
    for distance in range(margin):
        weight = (1 - distance / margin) ** 2
        opposite = TILE_SIZE - 1 - distance
        average = (pixels[:, distance] + pixels[:, opposite]) * 0.5
        pixels[:, distance] = pixels[:, distance] * (1 - weight) + average * weight
        pixels[:, opposite] = pixels[:, opposite] * (1 - weight) + average * weight
    for distance in range(margin):
        weight = (1 - distance / margin) ** 2
        opposite = TILE_SIZE - 1 - distance
        average = (pixels[distance] + pixels[opposite]) * 0.5
        pixels[distance] = pixels[distance] * (1 - weight) + average * weight
        pixels[opposite] = pixels[opposite] * (1 - weight) + average * weight
    pixels[:, -1] = pixels[:, 0]
    pixels[-1] = pixels[0]
    return Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8), "RGB")


def overlay_texture(seed_value: int, count: int, highlight: bool) -> Image.Image:
    randomizer = random.Random(seed_value)
    canvas_size = TILE_SIZE * 3
    glow = Image.new("RGBA", (canvas_size, canvas_size))
    core = Image.new("RGBA", (canvas_size, canvas_size))
    glow_draw = ImageDraw.Draw(glow)
    core_draw = ImageDraw.Draw(core)

    for _ in range(count):
        start_x = randomizer.randint(0, TILE_SIZE - 1)
        start_y = randomizer.randint(0, TILE_SIZE - 1)
        length = randomizer.randint(45 if highlight else 120, 130 if highlight else 300)
        amplitude = randomizer.uniform(3, 11)
        phase = randomizer.uniform(0, math.tau)
        points: list[tuple[float, float]] = []
        for step in range(17):
            progress = step / 16
            x = start_x + length * progress
            y = start_y + length * 0.34 * progress + math.sin(progress * math.tau + phase) * amplitude
            points.append((x, y))
        opacity = randomizer.randint(42, 72) if highlight else randomizer.randint(24, 48)
        glow_width = randomizer.randint(6, 10) if highlight else randomizer.randint(8, 14)
        core_width = randomizer.randint(1, 3) if highlight else randomizer.randint(2, 4)
        for shift_x in (-TILE_SIZE, 0, TILE_SIZE):
            for shift_y in (-TILE_SIZE, 0, TILE_SIZE):
                shifted = [(x + TILE_SIZE + shift_x, y + TILE_SIZE + shift_y) for x, y in points]
                glow_draw.line(shifted, fill=(203, 255, 242, opacity), width=glow_width, joint="curve")
                core_draw.line(shifted, fill=(235, 255, 248, opacity + 28), width=core_width, joint="curve")

    glow = glow.filter(ImageFilter.GaussianBlur(3 if highlight else 5))
    glow.alpha_composite(core)
    tile = np.asarray(glow.crop((TILE_SIZE, TILE_SIZE, TILE_SIZE * 2, TILE_SIZE * 2)), dtype=np.uint8).copy()
    tile[:, -1] = tile[:, 0]
    tile[-1] = tile[0]
    return Image.fromarray(tile, "RGBA")


def main() -> None:
    parser = argparse.ArgumentParser(description="Build seamless layered water textures.")
    parser.add_argument("source", type=Path, help="ImageGen base texture")
    parser.add_argument("output", type=Path, help="Destination directory")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)

    base_texture(args.source).convert("RGB").save(args.output / "river-water-base.png", optimize=True)
    overlay_texture(7007, 15, False).save(args.output / "river-water-flow.png", optimize=True)
    overlay_texture(7017, 10, True).save(args.output / "river-water-highlights.png", optimize=True)


if __name__ == "__main__":
    main()
