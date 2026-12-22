"""Re-encodes a source video into a small, widely playable MP4 for public/videos/.

Output: H.264 Main 960x540, AAC-LC stereo 96 kbps, standard (non-fragmented) MP4
with the index at the start (faststart). Files stay under 100 MB for GitHub and
Vercel. Needs `pip install imageio-ffmpeg`.

Usage: python scripts/encode_videos.py input.mp4 output.mp4
"""
import subprocess
import sys

import imageio_ffmpeg


def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__)
        return 2
    src, dst = sys.argv[1], sys.argv[2]
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
        "-i", src,
        "-vf", "scale=960:540:flags=lanczos",
        "-c:v", "libx264", "-preset", "veryfast", "-profile:v", "main",
        "-level", "3.1", "-pix_fmt", "yuv420p",
        "-b:v", "420k", "-maxrate", "560k", "-bufsize", "1120k",
        "-c:a", "aac", "-b:a", "96k", "-ac", "2", "-ar", "48000",
        "-movflags", "+faststart", "-map_metadata", "-1",
        dst,
    ]
    return subprocess.call(cmd)


if __name__ == "__main__":
    raise SystemExit(main())
