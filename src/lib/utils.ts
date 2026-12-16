import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/** tailwind-merge must know our custom type scale, otherwise `text-title-2 text-fg` drops the size. */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        { text: ['display', 'title-1', 'title-2', 'body', 'body-strong', 'small', 'caption'] },
      ],
    },
  },
})

/** Merge Tailwind classes, the last one wins. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
