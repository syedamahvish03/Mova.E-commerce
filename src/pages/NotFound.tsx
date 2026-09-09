import { Link } from "react-router-dom";
import { Reveal } from "@/components/ui/Reveal";

export function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-5 pb-24 pt-32 text-center">
      <Reveal>
        <p className="label-luxe text-espresso/45">Error 404</p>
        <h1 className="serif mt-6 text-5xl font-light leading-tight text-espresso md:text-7xl">
          Nothing here <em className="italic">moves.</em>
        </h1>
        <p className="mx-auto mt-6 max-w-sm text-[14px] font-light leading-relaxed text-espresso/60">
          The page you were looking for has left the house — or never lived here.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-8">
          <Link
            to="/"
            className="bg-espresso px-8 py-4 text-[11px] font-medium uppercase tracking-[0.24em] text-ivory transition-colors duration-500 hover:bg-bark"
          >
            Return home
          </Link>
          <Link
            to="/shop"
            className="text-[11px] font-medium uppercase tracking-[0.24em] text-espresso underline decoration-linedark underline-offset-4 transition-colors hover:text-bronze"
          >
            Browse the collection
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
