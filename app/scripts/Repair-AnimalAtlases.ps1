param(
  [string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot),
  [switch]$AnalyzeOnly
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing.Common
Add-Type -ReferencedAssemblies @(
  (Join-Path $PSHOME 'System.Runtime.dll'),
  (Join-Path $PSHOME 'System.Private.CoreLib.dll'),
  (Join-Path $PSHOME 'netstandard.dll'),
  (Join-Path $PSHOME 'System.Collections.dll'),
  (Join-Path $PSHOME 'System.Linq.dll'),
  (Join-Path $PSHOME 'System.Drawing.Common.dll'),
  (Join-Path $PSHOME 'System.Drawing.Primitives.dll'),
  (Join-Path $PSHOME 'System.Private.Windows.GdiPlus.dll'),
  (Join-Path $PSHOME 'System.Private.Windows.Core.dll')
) -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class AnimalAtlasRepair
{
    private const int FrameSize = 192;
    private const int Padding = 4;

    private sealed class Component
    {
        public int Area, Left, Top, Right, Bottom;
        public double CenterX, CenterY;
    }

    public static string DescribeRows(string sourcePath, int rows)
    {
        using (var loaded = new Bitmap(sourcePath))
        using (var source = CleanLowAlpha(loaded, 16))
        {
            var all = FindComponents(source);
            var count = 0;
            for (var index = 0; index < all.Length; index++) if (all[index].Area >= 900) count++;
            var main = new Component[count];
            var output = 0;
            for (var index = 0; index < all.Length; index++)
                if (all[index].Area >= 900) main[output++] = all[index];
            var clusters = ClusterRows(main, rows, source.Height);
            var values = new string[rows];
            for (var row = 0; row < rows; row++) values[row] = clusters[row].Length.ToString();
            return string.Join(",", values);
        }
    }

    public static string DescribeSeams(string sourcePath, int columns, int rows, int row)
    {
        using (var source = new Bitmap(sourcePath))
        {
            var horizontal = FindHorizontalSeams(source, rows);
            var vertical = FindVerticalSeams(source, horizontal[row], horizontal[row + 1], columns);
            var values = new string[vertical.Length];
            for (var index = 0; index < vertical.Length; index++) values[index] = vertical[index].ToString();
            return horizontal[row] + "-" + horizontal[row + 1] + ":" + string.Join(",", values);
        }
    }

    public static void NormalizeUsedRows(string sourcePath, string outputPath, int columns, int rows, int[] usedRows, int[] frameCounts, bool tightBounds = true)
    {
        using (var loaded = new Bitmap(sourcePath))
        using (var source = CleanLowAlpha(loaded, 16))
        using (var output = new Bitmap(columns * FrameSize, rows * FrameSize, PixelFormat.Format32bppArgb))
        using (var graphics = Graphics.FromImage(output))
        {
            source.SetResolution(output.HorizontalResolution, output.VerticalResolution);
            var allComponents = FindComponents(source);
            var rowSeams = FindHorizontalSeams(source, rows);
            graphics.Clear(Color.Transparent);
            graphics.CompositingMode = CompositingMode.SourceCopy;
            graphics.CompositingQuality = CompositingQuality.HighQuality;
            graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
            graphics.PixelOffsetMode = PixelOffsetMode.HighQuality;
            graphics.SmoothingMode = SmoothingMode.HighQuality;

            for (var usedIndex = 0; usedIndex < usedRows.Length; usedIndex++)
            {
                var row = usedRows[usedIndex];
                var frameCount = frameCounts[usedIndex];
                var top = rowSeams[row];
                var bottom = rowSeams[row + 1];
                var columnSeams = FindVerticalSeams(source, top, bottom, frameCount);
                var sourceRects = new Rectangle[frameCount];
                for (var column = 0; column < frameCount; column++)
                {
                    var cell = Rectangle.FromLTRB(columnSeams[column], top, columnSeams[column + 1], bottom);
                    if (!tightBounds) sourceRects[column] = cell;
                    else
                    {
                        try { sourceRects[column] = ComponentBounds(allComponents, cell); }
                        catch (InvalidOperationException) { sourceRects[column] = cell; }
                    }
                }

                var maximumWidth = 0;
                var maximumHeight = 0;
                for (var column = 0; column < frameCount; column++)
                {
                    maximumWidth = Math.Max(maximumWidth, sourceRects[column].Width);
                    maximumHeight = Math.Max(maximumHeight, sourceRects[column].Height);
                }
                var scale = Math.Min(
                    (FrameSize - Padding * 2) / (double)maximumWidth,
                    (FrameSize - Padding * 2) / (double)maximumHeight);
                for (var column = 0; column < frameCount; column++)
                {
                    var sourceRect = sourceRects[column];
                    var width = Math.Max(1, (int)Math.Round(sourceRect.Width * scale));
                    var height = Math.Max(1, (int)Math.Round(sourceRect.Height * scale));
                    var x = column * FrameSize + (FrameSize - width) / 2;
                    var y = row * FrameSize + FrameSize - Padding - height;
                    using (var frame = source.Clone(sourceRect, PixelFormat.Format32bppArgb))
                    {
                        frame.SetResolution(output.HorizontalResolution, output.VerticalResolution);
                        graphics.DrawImage(frame, new Rectangle(x, y, width, height));
                    }
                }
            }

            RemoveHorizontalEdgeArtifacts(output, usedRows, frameCounts);

            Directory.CreateDirectory(Path.GetDirectoryName(outputPath));
            output.Save(outputPath, ImageFormat.Png);
        }
    }

    private static void RemoveHorizontalEdgeArtifacts(Bitmap atlas, int[] usedRows, int[] frameCounts)
    {
        var rectangle = new Rectangle(0, 0, atlas.Width, atlas.Height);
        var data = atlas.LockBits(rectangle, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        var bytes = Math.Abs(data.Stride) * data.Height;
        var pixels = new byte[bytes];
        Marshal.Copy(data.Scan0, pixels, 0, bytes);

        for (var usedIndex = 0; usedIndex < usedRows.Length; usedIndex++)
        {
            var frameY = usedRows[usedIndex] * FrameSize;
            for (var column = 0; column < frameCounts[usedIndex]; column++)
            {
                var frameX = column * FrameSize;
                var visited = new bool[FrameSize * FrameSize];
                var queue = new int[visited.Length];
                for (var start = 0; start < visited.Length; start++)
                {
                    var startX = start % FrameSize;
                    var startY = start / FrameSize;
                    var startOffset = (frameY + startY) * data.Stride + (frameX + startX) * 4;
                    if (visited[start] || pixels[startOffset + 3] < 16) continue;
                    var head = 0;
                    var tail = 0;
                    var touchesHorizontalEdge = false;
                    queue[tail++] = start;
                    visited[start] = true;
                    while (head < tail)
                    {
                        var current = queue[head++];
                        var x = current % FrameSize;
                        var y = current / FrameSize;
                        if (x <= Padding * 6 || x >= FrameSize - Padding * 6 - 1) touchesHorizontalEdge = true;
                        for (var dy = -1; dy <= 1; dy++)
                        for (var dx = -1; dx <= 1; dx++)
                        {
                            if (dx == 0 && dy == 0) continue;
                            var nx = x + dx;
                            var ny = y + dy;
                            if (nx < 0 || nx >= FrameSize || ny < 0 || ny >= FrameSize) continue;
                            var next = ny * FrameSize + nx;
                            var nextOffset = (frameY + ny) * data.Stride + (frameX + nx) * 4;
                            if (visited[next] || pixels[nextOffset + 3] < 16) continue;
                            visited[next] = true;
                            queue[tail++] = next;
                        }
                    }
                    if (!touchesHorizontalEdge || tail >= 5000) continue;
                    for (var index = 0; index < tail; index++)
                    {
                        var x = queue[index] % FrameSize;
                        var y = queue[index] / FrameSize;
                        var offset = (frameY + y) * data.Stride + (frameX + x) * 4;
                        pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = pixels[offset + 3] = 0;
                    }
                }
            }
        }

        Marshal.Copy(pixels, 0, data.Scan0, bytes);
        atlas.UnlockBits(data);
    }

    public static void ReplaceFrameFromSource(
        string sourcePath, string atlasPath, int sourceX, int sourceY, int sourceWidth, int sourceHeight, int column, int row)
    {
        Bitmap atlas;
        using (var loaded = new Bitmap(atlasPath)) atlas = new Bitmap(loaded);
        using (atlas)
        using (var source = new Bitmap(sourcePath))
        using (var graphics = Graphics.FromImage(atlas))
        {
            graphics.CompositingMode = CompositingMode.SourceCopy;
            graphics.FillRectangle(Brushes.Transparent, column * FrameSize, row * FrameSize, FrameSize, FrameSize);
            graphics.CompositingQuality = CompositingQuality.HighQuality;
            graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
            graphics.PixelOffsetMode = PixelOffsetMode.HighQuality;
            var scale = Math.Min((FrameSize - Padding * 2) / (double)sourceWidth, (FrameSize - Padding * 2) / (double)sourceHeight);
            var width = (int)Math.Round(sourceWidth * scale);
            var height = (int)Math.Round(sourceHeight * scale);
            var destination = new Rectangle(
                column * FrameSize + (FrameSize - width) / 2,
                row * FrameSize + FrameSize - Padding - height,
                width,
                height);
            graphics.DrawImage(source, destination, new Rectangle(sourceX, sourceY, sourceWidth, sourceHeight), GraphicsUnit.Pixel);
            atlas.Save(atlasPath, ImageFormat.Png);
        }
    }

    private static int[] FindHorizontalSeams(Bitmap image, int rows)
    {
        var seams = new int[rows + 1];
        seams[0] = 0;
        seams[rows] = image.Height;
        var spacing = image.Height / (double)rows;
        for (var row = 1; row < rows; row++)
        {
            var expected = (int)Math.Round(row * spacing);
            var radius = Math.Max(8, (int)Math.Round(spacing * 0.42));
            var from = Math.Max(seams[row - 1] + 4, expected - radius);
            var to = Math.Min(image.Height - (rows - row) * 4, expected + radius);
            var best = expected;
            var bestScore = int.MaxValue;
            for (var y = from; y <= to; y++)
            {
                var score = 0;
                for (var x = 0; x < image.Width; x += 2)
                    if (image.GetPixel(x, y).A >= 16) score++;
                score = score * 3 + Math.Abs(y - expected);
                if (score >= bestScore) continue;
                best = y;
                bestScore = score;
            }
            seams[row] = best;
        }
        return seams;
    }

    private static int[] FindVerticalSeams(Bitmap image, int top, int bottom, int columns)
    {
        var seams = new int[columns + 1];
        seams[0] = 0;
        seams[columns] = image.Width;
        var spacing = image.Width / (double)columns;
        for (var column = 1; column < columns; column++)
        {
            var expected = (int)Math.Round(column * spacing);
            var radius = Math.Max(8, (int)Math.Round(spacing * 0.38));
            var from = Math.Max(seams[column - 1] + 4, expected - radius);
            var to = Math.Min(image.Width - (columns - column) * 4, expected + radius);
            var best = expected;
            var bestScore = int.MaxValue;
            for (var x = from; x <= to; x++)
            {
                var score = 0;
                for (var y = top; y < bottom; y += 2)
                    if (image.GetPixel(x, y).A >= 16) score++;
                score = score * 3 + Math.Abs(x - expected);
                if (score >= bestScore) continue;
                best = x;
                bestScore = score;
            }
            seams[column] = best;
        }
        return seams;
    }

    private static Component[][] ClusterRows(Component[] components, int rowCount, int imageHeight)
    {
        var sorted = new Component[components.Length];
        Array.Copy(components, sorted, components.Length);
        for (var index = 1; index < sorted.Length; index++)
        {
            var value = sorted[index];
            var position = index - 1;
            while (position >= 0 && sorted[position].CenterY > value.CenterY)
            {
                sorted[position + 1] = sorted[position];
                position--;
            }
            sorted[position + 1] = value;
        }
        var centers = new double[rowCount];
        for (var row = 0; row < rowCount; row++)
        {
            var sample = Math.Min(sorted.Length - 1, (int)Math.Floor((row + 0.5) * sorted.Length / rowCount));
            centers[row] = sorted[sample].CenterY;
        }
        var clusters = new Component[rowCount][];
        for (var iteration = 0; iteration < 30; iteration++)
        {
            var counts = new int[rowCount];
            for (var row = 0; row < rowCount; row++) clusters[row] = new Component[components.Length];
            foreach (var component in components)
            {
                var closest = 0;
                var closestDistance = Math.Abs(component.CenterY - centers[0]);
                for (var row = 1; row < rowCount; row++)
                {
                    var distance = Math.Abs(component.CenterY - centers[row]);
                    if (distance >= closestDistance) continue;
                    closest = row;
                    closestDistance = distance;
                }
                clusters[closest][counts[closest]++] = component;
            }
            var changed = false;
            for (var row = 0; row < rowCount; row++)
            {
                Array.Resize(ref clusters[row], counts[row]);
                if (counts[row] == 0) continue;
                var next = AverageY(clusters[row]);
                if (Math.Abs(next - centers[row]) > 0.1) changed = true;
                centers[row] = next;
            }
            if (!changed) break;
        }
        for (var row = 0; row < rowCount; row++)
            if (clusters[row] == null || clusters[row].Length == 0)
                throw new InvalidOperationException("Could not identify every source animation row.");
        return clusters;
    }

    private static Component[] FindComponents(Bitmap image)
    {
        var rectangle = new Rectangle(0, 0, image.Width, image.Height);
        var data = image.LockBits(rectangle, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        var stride = data.Stride;
        var bytes = Math.Abs(stride) * data.Height;
        var pixels = new byte[bytes];
        Marshal.Copy(data.Scan0, pixels, 0, bytes);
        image.UnlockBits(data);

        var visited = new bool[image.Width * image.Height];
        var queue = new int[visited.Length];
        var result = new Component[256];
        var resultCount = 0;
        for (var start = 0; start < visited.Length; start++)
        {
            var startX = start % image.Width;
            var startY = start / image.Width;
            if (visited[start] || pixels[startY * stride + startX * 4 + 3] < 16) continue;
            var head = 0;
            var tail = 0;
            queue[tail++] = start;
            visited[start] = true;
            var area = 0;
            long sumX = 0, sumY = 0;
            var left = image.Width;
            var top = image.Height;
            var right = 0;
            var bottom = 0;
            while (head < tail)
            {
                var current = queue[head++];
                var x = current % image.Width;
                var y = current / image.Width;
                area++;
                sumX += x;
                sumY += y;
                left = Math.Min(left, x);
                top = Math.Min(top, y);
                right = Math.Max(right, x);
                bottom = Math.Max(bottom, y);
                for (var dy = -1; dy <= 1; dy++)
                for (var dx = -1; dx <= 1; dx++)
                {
                    if (dx == 0 && dy == 0) continue;
                    var nx = x + dx;
                    var ny = y + dy;
                    if (nx < 0 || nx >= image.Width || ny < 0 || ny >= image.Height) continue;
                    var next = ny * image.Width + nx;
                    if (visited[next] || pixels[ny * stride + nx * 4 + 3] < 16) continue;
                    visited[next] = true;
                    queue[tail++] = next;
                }
            }
            if (resultCount == result.Length) Array.Resize(ref result, result.Length * 2);
            result[resultCount++] = new Component {
                Area = area, Left = left, Top = top, Right = right + 1, Bottom = bottom + 1,
                CenterX = sumX / (double)area, CenterY = sumY / (double)area
            };
        }
        Array.Resize(ref result, resultCount);
        return result;
    }

    private static Component[] SelectLargestSortedByX(Component[] source, int count)
    {
        var selected = new Component[count];
        var selectedCount = 0;
        for (var index = 0; index < source.Length; index++)
        {
            var insertAt = selectedCount;
            while (insertAt > 0 && selected[insertAt - 1].Area < source[index].Area) insertAt--;
            if (insertAt >= count) continue;
            if (selectedCount < count) selectedCount++;
            for (var move = selectedCount - 1; move > insertAt; move--) selected[move] = selected[move - 1];
            selected[insertAt] = source[index];
        }
        if (selectedCount != count) Array.Resize(ref selected, selectedCount);
        for (var left = 0; left < selected.Length - 1; left++)
        for (var right = left + 1; right < selected.Length; right++)
            if (selected[left].CenterX > selected[right].CenterX)
            {
                var swap = selected[left];
                selected[left] = selected[right];
                selected[right] = swap;
            }
        return selected;
    }

    private static double AverageY(Component[] components)
    {
        var total = 0.0;
        for (var index = 0; index < components.Length; index++) total += components[index].CenterY;
        return total / components.Length;
    }

    private static Rectangle AlphaBounds(Bitmap image, Rectangle area, byte threshold)
    {
        var left = area.Right;
        var top = area.Bottom;
        var right = area.Left;
        var bottom = area.Top;
        var data = image.LockBits(area, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        var bytes = Math.Abs(data.Stride) * data.Height;
        var pixels = new byte[bytes];
        Marshal.Copy(data.Scan0, pixels, 0, bytes);
        image.UnlockBits(data);
        for (var localY = 0; localY < area.Height; localY++)
        for (var localX = 0; localX < area.Width; localX++)
        {
            if (pixels[localY * data.Stride + localX * 4 + 3] < threshold) continue;
            var x = area.Left + localX;
            var y = area.Top + localY;
            left = Math.Min(left, x);
            top = Math.Min(top, y);
            right = Math.Max(right, x + 1);
            bottom = Math.Max(bottom, y + 1);
        }
        if (right <= left || bottom <= top)
            throw new InvalidOperationException("A detected animation frame is empty.");
        return Rectangle.FromLTRB(left, top, right, bottom);
    }

    private static Rectangle ComponentBounds(Component[] components, Rectangle cell)
    {
        var left = cell.Right;
        var top = cell.Bottom;
        var right = cell.Left;
        var bottom = cell.Top;
        for (var index = 0; index < components.Length; index++)
        {
            var component = components[index];
            if (component.CenterX < cell.Left || component.CenterX >= cell.Right ||
                component.CenterY < cell.Top || component.CenterY >= cell.Bottom) continue;
            left = Math.Min(left, component.Left);
            top = Math.Min(top, component.Top);
            right = Math.Max(right, component.Right);
            bottom = Math.Max(bottom, component.Bottom);
        }
        if (right <= left || bottom <= top)
            throw new InvalidOperationException("A detected animation frame is empty.");
        return Rectangle.FromLTRB(left, top, right, bottom);
    }

    public static void WriteContactSheet(
        string atlasPath,
        string outputPath,
        int columns,
        int[] rows,
        string[] labels)
    {
        const int labelHeight = 25;
        using (var atlas = new Bitmap(atlasPath))
        using (var sheet = new Bitmap(columns * FrameSize, rows.Length * (FrameSize + labelHeight), PixelFormat.Format32bppArgb))
        using (var graphics = Graphics.FromImage(sheet))
        using (var labelFont = new Font(FontFamily.GenericSansSerif, 11, FontStyle.Bold))
        using (var frameFont = new Font(FontFamily.GenericMonospace, 8, FontStyle.Regular))
        using (var labelBrush = new SolidBrush(Color.White))
        using (var frameBrush = new SolidBrush(Color.FromArgb(210, 220, 232)))
        using (var borderPen = new Pen(Color.FromArgb(90, 116, 136)))
        {
            graphics.Clear(Color.FromArgb(24, 31, 39));
            for (var outputRow = 0; outputRow < rows.Length; outputRow++)
            {
                var sourceRow = rows[outputRow];
                var rowY = outputRow * (FrameSize + labelHeight);
                graphics.DrawString(labels[outputRow], labelFont, labelBrush, 5, rowY + 4);
                for (var column = 0; column < columns; column++)
                {
                    var destination = new Rectangle(column * FrameSize, rowY + labelHeight, FrameSize, FrameSize);
                    DrawCheckerboard(graphics, destination);
                    graphics.DrawImage(atlas, destination,
                        new Rectangle(column * FrameSize, sourceRow * FrameSize, FrameSize, FrameSize),
                        GraphicsUnit.Pixel);
                    graphics.DrawRectangle(borderPen, destination.X, destination.Y, destination.Width - 1, destination.Height - 1);
                    graphics.DrawString(column.ToString(), frameFont, frameBrush, destination.X + 4, destination.Y + 4);
                }
            }
            Directory.CreateDirectory(Path.GetDirectoryName(outputPath));
            sheet.Save(outputPath, ImageFormat.Png);
        }
    }

    public static void WriteFoxContactSheet(string atlasFolder, string outputPath)
    {
        var files = new[] { "fox-idle.png", "fox-walk.png", "fox-run.png", "fox-sit.png", "fox-sleep.png" };
        var labels = new[] { "idle", "walk", "run", "sit", "sleep" };
        var counts = new[] { 7, 8, 8, 6, 7 };
        const int frameWidth = 220;
        const int frameHeight = 150;
        const int labelHeight = 25;
        var maxColumns = 8;

        using (var sheet = new Bitmap(maxColumns * frameWidth, files.Length * (frameHeight + labelHeight), PixelFormat.Format32bppArgb))
        using (var graphics = Graphics.FromImage(sheet))
        using (var labelFont = new Font(FontFamily.GenericSansSerif, 11, FontStyle.Bold))
        using (var frameFont = new Font(FontFamily.GenericMonospace, 8, FontStyle.Regular))
        using (var labelBrush = new SolidBrush(Color.White))
        using (var frameBrush = new SolidBrush(Color.FromArgb(210, 220, 232)))
        using (var borderPen = new Pen(Color.FromArgb(90, 116, 136)))
        {
            graphics.Clear(Color.FromArgb(24, 31, 39));
            for (var row = 0; row < files.Length; row++)
            using (var atlas = new Bitmap(Path.Combine(atlasFolder, files[row])))
            {
                var rowY = row * (frameHeight + labelHeight);
                graphics.DrawString(labels[row], labelFont, labelBrush, 5, rowY + 4);
                for (var column = 0; column < counts[row]; column++)
                {
                    var destination = new Rectangle(column * frameWidth, rowY + labelHeight, frameWidth, frameHeight);
                    DrawCheckerboard(graphics, destination);
                    graphics.DrawImage(atlas, destination,
                        new Rectangle(column * frameWidth, 0, frameWidth, frameHeight), GraphicsUnit.Pixel);
                    graphics.DrawRectangle(borderPen, destination.X, destination.Y, destination.Width - 1, destination.Height - 1);
                    graphics.DrawString(column.ToString(), frameFont, frameBrush, destination.X + 4, destination.Y + 4);
                }
            }
            Directory.CreateDirectory(Path.GetDirectoryName(outputPath));
            sheet.Save(outputPath, ImageFormat.Png);
        }
    }

    private static Bitmap CleanLowAlpha(Bitmap input, byte threshold)
    {
        var output = new Bitmap(input.Width, input.Height, PixelFormat.Format32bppArgb);
        var rectangle = new Rectangle(0, 0, output.Width, output.Height);
        var inputData = input.LockBits(rectangle, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        var outputData = output.LockBits(rectangle, ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
        var bytes = Math.Abs(inputData.Stride) * inputData.Height;
        var pixels = new byte[bytes];
        Marshal.Copy(inputData.Scan0, pixels, 0, bytes);
        for (var y = 0; y < inputData.Height; y++)
        for (var x = 0; x < inputData.Width; x++)
        {
            var offset = y * inputData.Stride + x * 4;
            if (pixels[offset + 3] >= threshold) continue;
            pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = pixels[offset + 3] = 0;
        }
        Marshal.Copy(pixels, 0, outputData.Scan0, bytes);
        input.UnlockBits(inputData);
        output.UnlockBits(outputData);
        return output;
    }

    private static void DrawCheckerboard(Graphics graphics, Rectangle area)
    {
        const int size = 16;
        using (var light = new SolidBrush(Color.FromArgb(54, 64, 74)))
        using (var dark = new SolidBrush(Color.FromArgb(42, 50, 59)))
        {
            for (var y = area.Top; y < area.Bottom; y += size)
            for (var x = area.Left; x < area.Right; x += size)
            {
                var brush = (((x - area.Left) / size + (y - area.Top) / size) & 1) == 0 ? light : dark;
                graphics.FillRectangle(brush, x, y, Math.Min(size, area.Right - x), Math.Min(size, area.Bottom - y));
            }
        }
    }
}
'@

$sourceRoot = Join-Path $ProjectRoot 'docs/references/animal and shiva'
$runtimeRoot = Join-Path $ProjectRoot 'public/assets/animals/sprint029'
$diagnosticRoot = Join-Path $ProjectRoot 'docs/diagnostics/animal-animation-hotfix-030-1'

$specs = @(
  @{ File='bear.png'; Columns=8; Rows=9; UsedRows=@(0,1,2,3,7); FrameCounts=@(8,8,8,8,8); Labels=@('idle','walk','run','sit','sleep') },
  @{ File='black_cat.png'; Columns=8; Rows=11; UsedRows=@(0,1,2,4,7); FrameCounts=@(8,8,8,8,8); Labels=@('idle','walk','run','sit','sleep') },
  @{ File='deer.png'; Columns=8; Rows=8; UsedRows=@(0,1,2,4,5); FrameCounts=@(8,7,7,7,7); Labels=@('idle','walk','run','sit','sleep') },
  @{ File='dog.png'; Columns=8; Rows=10; UsedRows=@(0,1,2,3,6); FrameCounts=@(8,8,7,8,8); Labels=@('idle','walk','run','sit','sleep') },
  @{ File='eagle.png'; Columns=9; Rows=11; UsedRows=@(0,1,3,5,7); FrameCounts=@(8,8,8,9,8); Labels=@('perched','idle','takeoff','flying','landing') },
  @{ File='fox_02.png'; Columns=7; Rows=8; UsedRows=@(0,1,2,3,4); FrameCounts=@(7,7,7,7,7); Labels=@('idle','walk','run','sit','sleep') },
  @{ File='ginger_cat.png'; Columns=7; Rows=11; UsedRows=@(0,1,2,3,6); FrameCounts=@(7,7,7,7,7); Labels=@('idle','walk','run','sit','sleep') },
  @{ File='little_raccoon.png'; Columns=7; Rows=9; UsedRows=@(0,1,2,3,6); FrameCounts=@(7,7,7,7,7); Labels=@('idle','walk','run','sit','sleep') },
  @{ File='owl.png'; Columns=8; Rows=8; UsedRows=@(0,1,2,4,5); FrameCounts=@(8,8,8,8,8); Labels=@('perched','idle','takeoff','flying','landing') },
  @{ File='raccoon.png'; Columns=7; Rows=9; UsedRows=@(0,1,2,3,6); FrameCounts=@(7,7,7,7,7); Labels=@('idle','walk','run','sit','sleep') },
  @{ File='scorpion.png'; Columns=8; Rows=10; UsedRows=@(0,1,2,3,7); FrameCounts=@(8,8,8,8,8); Labels=@('idle','walk','run','sit','sleep') },
  @{ File='white_gray_cat.png'; Columns=8; Rows=11; UsedRows=@(0,1,2,4,7); FrameCounts=@(8,8,8,8,8); Labels=@('idle','walk','run','sit','sleep') },
  @{ File='wolf.png'; Columns=7; Rows=9; UsedRows=@(0,1,2,3,5); FrameCounts=@(7,7,7,7,7); Labels=@('idle','walk','run','sit','sleep') }
)

foreach ($spec in $specs) {
  $sourcePath = Join-Path $sourceRoot $spec.File
  $runtimePath = Join-Path $runtimeRoot $spec.File
  Write-Output ("{0}: {1}" -f $spec.File, [AnimalAtlasRepair]::DescribeRows($sourcePath, $spec.Rows))
  if ($AnalyzeOnly) {
    for ($index = 0; $index -lt $spec.UsedRows.Count; $index++) {
      Write-Output ("  row {0}: {1}" -f $spec.UsedRows[$index], [AnimalAtlasRepair]::DescribeSeams($sourcePath, $spec.FrameCounts[$index], $spec.Rows, $spec.UsedRows[$index]))
    }
  }
  if ($AnalyzeOnly) { continue }
  [AnimalAtlasRepair]::NormalizeUsedRows($sourcePath, $runtimePath, $spec.Columns, $spec.Rows, [int[]]$spec.UsedRows, [int[]]$spec.FrameCounts)
  if ($spec.File -eq 'scorpion.png') {
    [AnimalAtlasRepair]::ReplaceFrameFromSource($sourcePath, $runtimePath, 1049, 918, 150, 118, 7, 7)
  }
  [AnimalAtlasRepair]::WriteContactSheet(
    $runtimePath,
    (Join-Path $diagnosticRoot ($spec.File -replace '\.png$', '-contact.png')),
    $spec.Columns,
    [int[]]$spec.UsedRows,
    [string[]]$spec.Labels)
}

if ($AnalyzeOnly) {
  Write-Output ("shiva.png: {0}" -f [AnimalAtlasRepair]::DescribeRows((Join-Path $sourceRoot 'shiva.png'), 8))
  exit 0
}

[AnimalAtlasRepair]::NormalizeUsedRows(
  (Join-Path $sourceRoot 'shiva.png'),
  (Join-Path $runtimeRoot 'shiva.png'),
  6,
  8,
  [int[]](0..7),
  [int[]](6,6,6,6,6,6,6,6),
  $false)
[AnimalAtlasRepair]::WriteContactSheet(
  (Join-Path $runtimeRoot 'shiva.png'),
  (Join-Path $diagnosticRoot 'shiva-contact.png'),
  6,
  [int[]](0..7),
  [string[]](0..7 | ForEach-Object { "dance frames $($_ * 6)-$($_ * 6 + 5)" }))
[AnimalAtlasRepair]::WriteFoxContactSheet(
  (Join-Path $ProjectRoot 'public/assets/animals/fox'),
  (Join-Path $diagnosticRoot 'fox-original-contact.png'))

Write-Output "Rebuilt 14 Sprint 029 atlases and wrote contact sheets to $diagnosticRoot"
