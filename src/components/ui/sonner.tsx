import { Toaster as Sonner, type ToasterProps } from 'sonner'

import { useTheme } from '@/app/theme'

/** Toast : fond accent (noir), texte on-accent, action à droite, en bas au centre, 5 s. */
export function Toaster(props: ToasterProps) {
  const { resolvedTheme } = useTheme()
  return (
    <Sonner
      theme={resolvedTheme}
      position="bottom-center"
      duration={5000}
      offset={{ bottom: 24 }}
      mobileOffset={{ bottom: 'calc(80px + env(safe-area-inset-bottom))' }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-center gap-3 rounded-md bg-accent px-4 py-3 text-body-strong text-on-accent shadow-dialog md:w-[356px]',
          title: 'flex-1',
          description: 'text-small text-on-accent/70',
          actionButton:
            'ms-auto shrink-0 cursor-pointer rounded-sm px-2 py-1 text-body-strong text-on-accent underline-offset-2 hover:underline',
          cancelButton: 'shrink-0 cursor-pointer text-small text-on-accent/70',
          icon: '[&_svg]:size-4',
        },
      }}
      {...props}
    />
  )
}
