const enabled = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;

const codes = {
  reset: "\x1b[0m", bold: "\x1b[1m", dim: "\x1b[2m",
  red: "\x1b[31m", green: "\x1b[32m", yellow: "\x1b[33m",
  blue: "\x1b[34m", magenta: "\x1b[35m", cyan: "\x1b[36m",
  white: "\x1b[37m", brightCyan: "\x1b[96m", brightMagenta: "\x1b[95m"
};

export function paint(color, value) {
  return enabled ? codes[color] + value + codes.reset : value;
}

export function clearScreen() {
  if (process.stdout.isTTY) process.stdout.write("\x1Bc");
  else console.log("\n".repeat(2));
}

export function showBanner() {
  const art = [
    "███████╗ █████╗  ██████╗ ██╗",
    "██╔════╝██╔══██╗██╔════╝ ██║",
    "███████╗███████║██║  ███╗██║",
    "╚════██║██╔══██║██║   ██║██║",
    "███████║██║  ██║╚██████╔╝██║",
    "╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝"
  ].join("\n");
  console.log(paint("brightCyan", art));
  console.log(paint("bold", paint("brightMagenta", "             S A G I - W H A T S A P P - B O T")));
  console.log(paint("dim", "        Secure • Licensed • QR / Pairing Login"));
  console.log(paint("cyan", "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"));
  console.log(paint("yellow", "  🔐 License verification is required before WhatsApp starts."));
  console.log("");
}

export async function withSpinner(label, task) {
  const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
  let index = 0;
  let timer;
  if (process.stdout.isTTY) {
    process.stdout.write(paint("cyan", "  " + frames[0] + " " + label));
    timer = setInterval(() => {
      index = (index + 1) % frames.length;
      process.stdout.write("\r" + paint("cyan", "  " + frames[index] + " " + label));
    }, 90);
  } else {
    console.log("  " + label + "...");
  }
  try {
    const result = await task();
    if (timer) {
      clearInterval(timer);
      process.stdout.write("\r" + paint("green", "  ✔ Verification successful".padEnd(label.length + 8)) + "\n");
    } else console.log("  ✔ Verification successful");
    return result;
  } catch (error) {
    if (timer) {
      clearInterval(timer);
      process.stdout.write("\r" + paint("red", "  ✖ Verification failed".padEnd(label.length + 8)) + "\n");
    } else console.log("  ✖ Verification failed");
    throw error;
  }
}
