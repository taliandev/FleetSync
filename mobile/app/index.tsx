import { useEffect } from 'react'
import { Redirect } from 'expo-router'
import { useAuth } from '@/store/auth'

export default function Index() {
  const { token, user } = useAuth()

  useEffect(() => {
    // Check if user is authenticated
  }, [])

  if (token && user) {
    return <Redirect href="/(driver)/home" />
  }

  return <Redirect href="/login" />
}

