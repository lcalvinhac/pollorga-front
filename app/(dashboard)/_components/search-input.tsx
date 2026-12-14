"use client"

import qs from "query-string"
import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ChangeEvent } from "react";
import {
  useEffect,
  useState,
} from "react"
import { Input } from "@/components/ui/input";
import useDebounce from "@/hooks/use-debounce-value";

const SearchInput = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [value, setValue] = useState(searchParams.get("search") || "");
  const debouncedValue = useDebounce(value, 500);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value)
  }

  useEffect(() => {
      const currentPath = '/patients';
      const url = qs.stringifyUrl({
        url: currentPath,
        query: {
          search: debouncedValue,
        },
      }, { skipEmptyString: true, skipNull: true })

      router.replace(url)
  }, [debouncedValue, router])
  return (
    <div className="relative w-full max-w-sm">
      <Search
        className="absolute top-1/2 left-3 transform -translate-y-1/2 text-muted-foreground h-4 w-4"
      />
      <Input
        className="pl-9"
        aria-label="Rechercher un patient"
        placeholder="Rechercher un patient (nom ou email)..."
        onChange={handleChange}
        value={value}
      />
    </div>
   );
}

export default SearchInput;