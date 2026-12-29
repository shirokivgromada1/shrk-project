import React, { useEffect, useMemo, useState } from "react";
import { useCMS, wrapFieldsWithMeta } from "tinacms";

// Tina 3's built-in reference field lists documents by file path (and shows the
// bare file name once selected). Editors need the document title instead, both
// in the list and in the search, as it was in Tina 1.x.

type Option = {
  id: string;
  title: string;
  collection: string;
  breadcrumbs: string[];
};

const QUERY = `#graphql
  query ($collection: String!) {
    collection(collection: $collection) {
      documents(first: -1) {
        edges {
          node {
            ... on Document {
              id
              _sys {
                title
                filename
                breadcrumbs
              }
            }
          }
        }
      }
    }
  }
`;

const ReferenceByTitleInput = ({ input, field }: any) => {
  const cms: any = useCMS();
  const [options, setOptions] = useState<Option[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const collectionsKey: string = field.collections.join(",");

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      collectionsKey.split(",").map(async (collection) => {
        const res: any = await cms.api.tina.request(QUERY, {
          variables: { collection },
        });
        return res.collection.documents.edges.map(({ node }: any) => ({
          id: node.id,
          title: node._sys.title || node._sys.filename,
          collection,
          breadcrumbs: node._sys.breadcrumbs,
        }));
      })
    )
      .then((sets) => {
        if (cancelled) return;
        const all: Option[] = sets.flat();
        all.sort((a, b) => a.title.localeCompare(b.title, "uk"));
        setOptions(all);
      })
      .catch((error) => {
        console.error("Failed to load reference options", error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [cms, collectionsKey]);

  const selected = options?.find((o) => o.id === input.value);
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!options || !q) return options ?? [];
    return options.filter(
      (o) => o.title.toLowerCase().includes(q) || o.id.toLowerCase().includes(q)
    );
  }, [options, search]);

  const choose = (id: string) => {
    input.onChange(id);
    setOpen(false);
    setSearch("");
  };

  // Until titles arrive (or if they fail to), still show what is stored.
  const label =
    selected?.title || input.value || (options ? "Оберіть…" : "Завантаження…");
  const rowClass =
    "block w-full text-left px-3 py-1.5 text-sm hover:bg-gray-100";

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="w-full flex justify-between items-center gap-2 px-3 py-2 text-sm text-left bg-white border border-gray-200 rounded shadow-inner"
      >
        <span className="truncate">{label}</span>
        <span aria-hidden>{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <div className="mt-1 bg-white border border-gray-200 rounded shadow">
          <input
            autoFocus
            type="text"
            value={search}
            placeholder="Пошук за назвою…"
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
              if (e.key === "Escape") setOpen(false);
            }}
            className="w-full px-3 py-2 text-sm border-b border-gray-200 outline-none"
          />
          <div style={{ maxHeight: 280, overflowY: "auto" }}>
            {input.value && !search && (
              <button
                type="button"
                onClick={() => choose("")}
                className={`${rowClass} text-gray-400`}
              >
                Очистити вибір
              </button>
            )}
            {visible.map((o) => (
              <button
                key={o.id}
                type="button"
                title={o.id}
                onClick={() => choose(o.id)}
                className={`${rowClass} ${
                  o.id === input.value ? "bg-gray-100 font-bold" : ""
                }`}
              >
                {o.title}
              </button>
            ))}
            {!visible.length && (
              <p className="px-3 py-2 text-sm text-gray-400">
                {failed
                  ? "Не вдалося завантажити список"
                  : options
                  ? "Нічого не знайдено"
                  : "Завантаження…"}
              </p>
            )}
          </div>
        </div>
      )}
      {selected && (
        <a
          href={`#/collections/edit/${
            selected.collection
          }/~/${selected.breadcrumbs.join("/")}`}
          className="inline-block mt-2 text-sm text-gray-700 hover:text-blue-500"
        >
          Редагувати запис
        </a>
      )}
    </div>
  );
};

export const ReferenceByTitle = wrapFieldsWithMeta(ReferenceByTitleInput);
