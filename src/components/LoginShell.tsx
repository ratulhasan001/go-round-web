import { DeepWater } from "./DeepWater";

/** The deep-water backdrop and glass card of the login pages. */
export function LoginShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="login-water relative grid min-h-dvh place-items-center overflow-hidden px-5 py-10 text-white">
      <DeepWater />
      <section className="animate-fade-up relative w-full max-w-[380px] rounded-[32px] border border-white/10 bg-white/[0.06] px-6 pb-7 pt-8 shadow-2xl shadow-black/40 sm:px-8">
        {children}
      </section>
    </main>
  );
}

/** The round badge on top of the card, with a thin ring like a bubble. Red after a mistake. */
export function LoginBadge({ children, error = false, className = "", halo = false }: { children: React.ReactNode; error?: boolean; className?: string; halo?: boolean }) {
  return (
    <div className="relative mx-auto mb-5 mt-1 grid size-[68px] place-items-center">
      <span className={`absolute -inset-2 rounded-full border-[1.5px] transition-colors duration-300 ${error ? "border-red-300/50" : "border-[#a9ecf5]/45"} ${halo ? "animate-pin-halo" : ""}`} />
      <span
        className={`relative grid size-full place-items-center rounded-full text-[#0b231d] shadow-lg transition-all duration-300 ${
          error ? "bg-gradient-to-br from-red-300 to-red-400 shadow-red-400/30" : "bg-gradient-to-br from-[#a6db6c] to-aqua shadow-aqua/25"
        } ${className}`}
      >
        {children}
      </span>
    </div>
  );
}

export const loginEyebrow = "mb-1 text-center text-[13px] font-bold text-[#a3d873]";
export const loginField = "flex items-center rounded-2xl border-2 bg-black/20 transition-colors focus-within:border-[#8cc556]";
export const loginInput = "h-14 min-w-0 flex-1 bg-transparent px-4 text-[17px] font-semibold tracking-wide text-white outline-none placeholder:text-white/25";
export const loginLabel = "mb-1.5 block text-[12px] font-bold uppercase tracking-[0.14em] text-white/55";
export const loginLink = "text-[13px] font-semibold text-[#b9d8c9]/70 underline-offset-4 transition hover:text-white hover:underline";
export const loginButton =
  "mt-1 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#8cc556] to-aqua py-3.5 text-[16px] font-extrabold text-[#0e2a23] shadow-lg shadow-[#8cc556]/20 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50";
