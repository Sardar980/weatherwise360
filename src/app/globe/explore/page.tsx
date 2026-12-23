import { Suspense } from "react";
import WorldDetail3D from "@/components/WorldDetail3D";

type ExploreProps = {
  searchParams: Promise<Record<string, string | undefined>>;
};

async function ExploreContent({ searchParams }: ExploreProps) {
  const p = await searchParams;
  const lat = Number(p.lat);
  const lng = Number(p.lng);

  return (
    <WorldDetail3D
      type={p.type || "place"}
      name={p.name || "Earth"}
      lat={Number.isFinite(lat) ? lat : 0}
      lng={Number.isFinite(lng) ? lng : 0}
      detail={p.detail || ""}
    />
  );
}

export default function ExplorePage(props: ExploreProps) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#050b17] p-10 text-center text-cyan-200">
          Loading 3D explorer...
        </main>
      }
    >
      <ExploreContent searchParams={props.searchParams} />
    </Suspense>
  );
}
