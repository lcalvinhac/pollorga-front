import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionArgs, FunctionReference } from "convex/server";

export const useApiMutation = (mutationFunction: FunctionReference<"mutation">) => {
  const [pending, setPending] = useState(false)
  const apiMutation = useMutation(mutationFunction);

  const mutate = (payload: FunctionArgs<FunctionReference<"mutation">>) => {
    setPending(true);

    return apiMutation(payload)
    .finally(() => setPending(false))
    .then((result) => {
      return result;
    })
    .catch((error) => {
      throw error;
    })
  }

  return {
    mutate,
    pending
  }
}