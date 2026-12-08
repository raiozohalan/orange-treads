"use client"

import { getClientAuth } from "@/firebase/init"
import firebaseFunctions from "@/firebase/firebase-functions" // adjust path
import { useAuthStore } from "@/stores/auth-store"
import { useRouter } from "next/navigation"
import React, { useEffect } from "react"

const auth = getClientAuth()

const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const router = useRouter()

  useEffect(() => {
    const { setUser, reset, setReady } = useAuthStore.getState()

    if (!auth) {
      reset()
      setReady(true)
      router.push("/admin")
      return
    }

    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (!user) {
        reset()
        setReady(true)
        router.push("/admin")
        return
      }

      try {
        // Always refresh from Firestore; saved values are only a starting point
        const userDoc = await firebaseFunctions.getItem("users", user.uid)
        setUser(user.uid, userDoc.teamIds ?? [])
      } catch (e) {
        console.error("Failed to load user teams: ", e)
        // Never keep another user's saved teams if the fetch failed
        if (useAuthStore.getState().uid !== user.uid) reset()
      } finally {
        setReady(true)
      }
    })

    return () => unsubscribe()
  }, [router])

  // Hold the page back until teams are loaded, so nothing under this
  // provider queries with an empty teamIds list (and no hydration mismatch).
  // if (!isReady) return null // or a loading spinner

  return <>{children}</>
}

export default AuthProvider
