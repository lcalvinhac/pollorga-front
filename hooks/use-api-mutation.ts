import { useCallback, useState } from "react";
import { useMutation } from "convex/react";
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType,
} from "convex/server";

export const useApiMutation = <Mutation extends FunctionReference<"mutation">>(
  mutationFunction: Mutation
) => {
  const [pending, setPending] = useState(false);
  const apiMutation = useMutation(mutationFunction);

  // `useMutation` returns a stable function, so `mutate` stays stable across
  // renders and can safely be used in effect / callback dependency arrays.
  const mutate = useCallback(
    async (payload: FunctionArgs<Mutation>): Promise<FunctionReturnType<Mutation>> => {
      setPending(true);
      try {
        // FunctionReturnType<Mutation> is `any` on the generic constraint, so the
        // rule cannot see that this is typed for every concrete mutation.
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return
        return await apiMutation(payload);
      } finally {
        setPending(false);
      }
    },
    [apiMutation]
  );

  return {
    mutate,
    pending,
  };
};
