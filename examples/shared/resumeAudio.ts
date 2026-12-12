// Some browsers keep resume() pending when the output device is unavailable.
export async function resumeAudio(context: AudioContext) {
  let timer: number | undefined;
  try {
    await Promise.race([
      context.resume(),
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(
          () => reject(new Error("Audio output did not start")),
          4000,
        );
      }),
    ]);
  } finally {
    window.clearTimeout(timer);
  }
}
