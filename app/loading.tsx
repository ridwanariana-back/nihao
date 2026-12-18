export default function Loading() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 py-16">
      <span
        className="h-10 w-10 animate-spin rounded-full border-4 border-red-200 border-t-red-700"
        aria-hidden
      />
      <p className="text-sm font-semibold text-stone-600">
        Loading… / Memuat…
      </p>
    </div>
  );
}
