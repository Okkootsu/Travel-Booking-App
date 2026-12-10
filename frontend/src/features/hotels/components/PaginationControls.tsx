"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

interface PaginationControlsProps {
  page: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export default function PaginationControls({
  page,
  totalPages,
  hasPreviousPage,
  hasNextPage,
}: PaginationControlsProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const buildPageHref = (targetPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", targetPage.toString());
    return `${pathname}?${params.toString()}`;
  };

  return (
    <div className="flex justify-center my-4">
      {hasPreviousPage ? (
        <Link
          className="px-4 py-2 mx-1 rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300"
          href={buildPageHref(page - 1)}
        >
          Previous
        </Link>
      ) : (
        <span className="px-4 py-2 mx-1 rounded-md bg-gray-200 text-gray-700 cursor-not-allowed">
          Previous
        </span>
      )}

      <span className="px-4 py-2 mx-1 rounded-md bg-gray-200 text-gray-700">
        Sayfa {page} / {totalPages}
      </span>

      {hasNextPage ? (
        <Link
          className="px-4 py-2 mx-1 rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300"
          href={buildPageHref(page + 1)}
        >
          Next
        </Link>
      ) : (
        <span className="px-4 py-2 mx-1 rounded-md bg-gray-200 text-gray-700 cursor-not-allowed">
          Next
        </span>
      )}
    </div>
  );
}
