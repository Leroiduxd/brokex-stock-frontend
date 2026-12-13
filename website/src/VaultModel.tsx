import { useEffect, useRef, useState } from "react";
import { Rotate3D } from "lucide-react";
import type { createVault } from "./vaultScene";

export function VaultModel({
  idle,
  paused,
}: {
  idle: boolean;
  paused: boolean;
}) {
  const view = useRef<HTMLCanvasElement>(null);
  const [model, setModel] = useState<Awaited<ReturnType<typeof createVault>>>();
  useEffect(() => {
    const canvas = view.current!;
    let disposed = false,
      started = false;
    let instance: typeof model;
    const io = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting || started) return;
        started = true;
        io.disconnect();
        try {
          const mod = await import("./vaultScene");
          if (disposed) return;
          instance = await mod.createVault(canvas);
          if (disposed) instance.dispose();
          else setModel(instance);
        } catch {
          /* The Cycles render remains visible when WebGL is unavailable. */
        }
      },
      { rootMargin: "220px" },
    );
    const lost = () => {
      instance?.dispose();
      instance = undefined;
      setModel(undefined);
    };
    canvas.addEventListener("webglcontextlost", lost);
    io.observe(canvas);
    return () => {
      disposed = true;
      canvas.removeEventListener("webglcontextlost", lost);
      io.disconnect();
      instance?.dispose();
    };
  }, []);
  useEffect(() => model?.update(idle, paused), [idle, paused, model]);
  return (
    <div className={"maquette" + (model ? " live" : "")}>
      <img
        alt="A miniature exchange with a blue dome and pearl columns"
        src="/art/vault.webp"
        loading="lazy"
      />
      <canvas ref={view} aria-hidden="true" />
      {model && (
        <button
          type="button"
          onClick={() => model.turn()}
          aria-label="Rotate the Vault model"
          title="Rotate the Vault model"
        >
          <Rotate3D size={19} />
        </button>
      )}
    </div>
  );
}
