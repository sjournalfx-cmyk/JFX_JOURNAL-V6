'use client'

import posthog from 'posthog-js'
import { PostHogProvider as PostHogJsProvider } from 'posthog-js/react'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, Suspense } from 'react'
import { useSupabase } from '@/lib/supabase/provider'

if (typeof window !== 'undefined') {
  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    person_profiles: 'always', // Recommended for best user data
    capture_pageview: false // We will handle this manually
  })
}

function PostHogPageview(): null {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  
  useEffect(() => {
    if (pathname) {
      let url = window.origin + pathname
      if (searchParams && searchParams.toString()) {
        url = url + `?${searchParams.toString()}`
      }
      posthog.capture(
        '$pageview',
        {
          '$current_url': url,
        }
      )
    }
  }, [pathname, searchParams])

  return null
}


export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const { user } = useSupabase();

  useEffect(() => {
    if (user) {
        posthog.identify(user.id, {
            email: user.email,
            name: user.user_metadata?.full_name || user.email
        });
    } else {
        posthog.reset();
    }
  }, [user]);

  return (
    <PostHogJsProvider client={posthog}>
      <Suspense fallback={null}>
        <PostHogPageview />
      </Suspense>
      {children}
    </PostHogJsProvider>
  )
}
