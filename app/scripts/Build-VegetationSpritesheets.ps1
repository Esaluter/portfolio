param(
  [ValidateSet('all', 'deciduous', 'spruce', 'birch', 'poplar', 'shrub')]
  [string[]]$Species = @('all')
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$assetDirectory = Join-Path $projectRoot 'public\assets\vegetation'

$definitions = @{
  deciduous = @{ Source = 'deciduous-tree.png'; Output = 'animated\deciduous-wind-strip.png'; Amplitude = 96; BaseLock = 0.18 }
  spruce    = @{ Source = 'spruce.png';         Output = 'animated\spruce-wind-strip.png';    Amplitude = 72; BaseLock = 0.20 }
  birch     = @{ Source = 'birch.png';          Output = 'animated\birch-wind-strip.png';     Amplitude = 78; BaseLock = 0.23 }
  poplar    = @{ Source = 'poplar.png';         Output = 'animated\poplar-wind-strip.png';    Amplitude = 62; BaseLock = 0.22 }
  shrub     = @{ Source = 'shrub.png';          Output = 'animated\shrub-wind-strip.png';     Amplitude = 46; BaseLock = 0.12 }
}

if ($Species -contains 'all') { $Species = @('deciduous', 'spruce', 'birch', 'poplar', 'shrub') }

Add-Type -AssemblyName System.Drawing.Common
$drawingAssemblies = @(
  (Join-Path $PSHOME 'System.Drawing.Common.dll'),
  (Join-Path $PSHOME 'System.Drawing.Primitives.dll'),
  (Join-Path $PSHOME 'System.Private.Windows.GdiPlus.dll'),
  (Join-Path $PSHOME 'System.Private.Windows.Core.dll')
)
Add-Type -ReferencedAssemblies $drawingAssemblies -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class VegetationStripBuilder
{
    private static readonly double[] Poses = { 0.0, 0.46, 1.0, -0.46, -1.0 };

    public static string Build(string inputPath, string outputPath, int amplitude, double baseLock)
    {
        using (var source = new Bitmap(inputPath))
        {
            if (source.PixelFormat != PixelFormat.Format32bppArgb)
                throw new InvalidOperationException("Expected a 32bpp ARGB source: " + inputPath);

            int padding = amplitude + 4;
            int frameWidth = source.Width + padding * 2;
            int outputFrameWidth = (int)Math.Ceiling(frameWidth / 2.0);
            int outputFrameHeight = (int)Math.Ceiling(source.Height / 2.0);
            if (outputFrameWidth * Poses.Length > 4096)
                throw new InvalidOperationException("Unable to pack frames inside a 4096px texture.");

            using (var strip = new Bitmap(frameWidth * Poses.Length, source.Height, PixelFormat.Format32bppArgb))
            {
                var sourceRect = new Rectangle(0, 0, source.Width, source.Height);
                var stripRect = new Rectangle(0, 0, strip.Width, strip.Height);
                var sourceData = source.LockBits(sourceRect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                var stripData = strip.LockBits(stripRect, ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
                var row = new int[source.Width];

                try
                {
                    for (int frame = 0; frame < Poses.Length; frame++)
                    {
                        for (int y = 0; y < source.Height; y++)
                        {
                            double heightFromBase = 1.0 - (double)y / Math.Max(1, source.Height - 1);
                            double t = Math.Max(0.0, Math.Min(1.0, (heightFromBase - baseLock) / (1.0 - baseLock)));
                            double smooth = t * t * (3.0 - 2.0 * t);
                            int shift = (int)Math.Round(amplitude * Poses[frame] * smooth * smooth);
                            int destinationX = frame * frameWidth + padding + shift;
                            IntPtr sourceRow = IntPtr.Add(sourceData.Scan0, y * sourceData.Stride);
                            IntPtr destinationRow = IntPtr.Add(stripData.Scan0, y * stripData.Stride + destinationX * 4);
                            Marshal.Copy(sourceRow, row, 0, row.Length);
                            Marshal.Copy(row, 0, destinationRow, row.Length);
                        }
                    }
                }
                finally
                {
                    source.UnlockBits(sourceData);
                    strip.UnlockBits(stripData);
                }

                Directory.CreateDirectory(Path.GetDirectoryName(outputPath));
                using (var output = new Bitmap(outputFrameWidth * Poses.Length, outputFrameHeight, PixelFormat.Format32bppArgb))
                using (var graphics = Graphics.FromImage(output))
                {
                    graphics.CompositingMode = CompositingMode.SourceCopy;
                    graphics.InterpolationMode = InterpolationMode.NearestNeighbor;
                    graphics.PixelOffsetMode = PixelOffsetMode.Half;
                    for (int frame = 0; frame < Poses.Length; frame++)
                    {
                        using (var frameBitmap = strip.Clone(
                            new Rectangle(frame * frameWidth, 0, frameWidth, source.Height),
                            PixelFormat.Format32bppArgb))
                        {
                            graphics.DrawImage(
                                frameBitmap,
                                new Rectangle(frame * outputFrameWidth, 0, outputFrameWidth, outputFrameHeight),
                                0,
                                0,
                                frameWidth,
                                source.Height,
                                GraphicsUnit.Pixel
                            );
                        }
                    }
                    output.Save(outputPath, ImageFormat.Png);
                }
                return outputFrameWidth + "x" + outputFrameHeight + " frames, 5x1 strip";
            }
        }
    }
}
'@

foreach ($id in $Species) {
  $definition = $definitions[$id]
  $sourcePath = Join-Path $assetDirectory $definition.Source
  $outputPath = Join-Path $assetDirectory $definition.Output
  $frameSize = [VegetationStripBuilder]::Build($sourcePath, $outputPath, $definition.Amplitude, $definition.BaseLock)
  Write-Output "$id $frameSize -> $outputPath"
}
