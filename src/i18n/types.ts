/**
 * Type d'un dictionnaire : la forme de `fr`, avec des textes libres à la place des textes exacts.
 * Une clé oubliée (ou en trop) dans `en` ou `ar` casse le typecheck.
 */
export type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : { readonly [K in keyof T]: Widen<T[K]> }
