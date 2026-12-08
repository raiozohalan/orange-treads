"use client"

import { Activity, useState, useEffect } from "react"
import FirebaseUI from "@/components/firebase/FirebaseUI"
import {
  signInWithEmailAndPassword,
  User,
  onAuthStateChanged,
} from "firebase/auth"
import firebaseFunctions from "@/firebase/firebase-functions"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { TextField, Button } from "@/components/common"
import { LoadingSpinner } from "@/components/icons"
import { getClientAuth } from "@/firebase/init"
import Alert, { AlertProps } from "@/components/common/Alert"
import logo from "@/assets/logo.webp"
import Loading from "@/components/common/Loading"
import { UserAuth, UserPermission } from "@/types/user"
import { teamsFirebase } from "@/firebase/firebase-teams"
import { Timestamp } from "firebase/firestore"

const defaultSignInData = {
  email: "",
  password: "",
  showButtonLoading: false,
}

const auth = getClientAuth()

const Page = () => {
  const router = useRouter()
  const [isLoading, setLoading] = useState<boolean>(false)
  const [checkingAuth, setCheckingAuth] = useState<boolean>(true)
  const [signInData, setSignInData] = useState<{
    email: string
    password: string
    showButtonLoading: boolean
  }>(defaultSignInData)
  const [error, setError] = useState<Omit<AlertProps, "onClose">>({
    type: "error",
    message: "",
  })

  const onSignInError = (error: Error) => {
    setError({
      type: "error",
      message: error.message,
    })
  }

  const onCreateNewTeam = async (user: User) => {
    try {
      const team = await teamsFirebase.createTeam({
        name: "My Team",
        description: "My workspace",
      })
      if (!team) {
        onSignInError(new Error("Failed to create a team for the user"))
        return
      }

      return team
    } catch (err) {
      onSignInError(new Error("Error creating a new team"))
    }
  }

  const onCreateNewUser = async (user: User) => {
    try {
      const now = Timestamp.now()

      const newUser: UserAuth = {
        uid: user.uid,
        email: user.email || "",
        permission: UserPermission.ADMIN,
        teamIds: [],
        dateCreated: now,
        dateUpdated: now,
        name: user.displayName || "",
      }

      // Use the Firebase UID as the Firestore document ID.
      const result = await firebaseFunctions.addItem(
        `users/${user.uid}`,
        newUser
      )

      if (!result) {
        onSignInError(new Error("Failed to create a new user record"))
        return
      }

      // Create the user's initial team.
      const team = await onCreateNewTeam(user)

      if (!team) {
        onSignInError(new Error("Failed to create a team for the new user"))
        return
      }

      return true
    } catch (err) {
      console.error("Error creating new user:", err)
      onSignInError(new Error("Error creating a new user"))
      return
    }
  }

  const onSignInSuccess = async (user: User) => {
    try {
      setLoading(true)
      setSignInData(defaultSignInData)
      setError({ type: "error", message: "" })
      const getUser = await firebaseFunctions.getItem("users", user.uid)

      if (getUser?.permission) {
        const getPermissions = await firebaseFunctions.getItem(
          "permissions",
          getUser.permission
        )
        if (getPermissions.adminPortal) {
          if (!getUser.teamIds || getUser.teamIds.length === 0) {
            await onCreateNewTeam(user)
          }
          router.push("/admin/dashboard")
          return
        } else {
          onSignInError(new Error("User does not have a permission"))
        }
      } else {
        const newUserCreated = await onCreateNewUser(user)
        if (newUserCreated) {
          router.push("/admin/dashboard")
          return
        }
      }
    } catch (err) {
      console.error("Error fetching user data:", err)
      onSignInError(new Error("Error fetching user data"))
    } finally {
      setLoading(false)
      setSignInData((prevData) => ({
        ...prevData,
        showButtonLoading: false,
      }))
    }
  }

  const onSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    if (!auth) {
      onSignInError(new Error("Firebase is not initialized"))
      return
    }
    e.preventDefault()
    setLoading(true)
    setSignInData((prevData) => ({ ...prevData, showButtonLoading: true }))
    setError({ type: "error", message: "" })
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        signInData.email,
        signInData.password
      )
      if (userCredential) {
        if (userCredential.user) {
          onSignInSuccess(userCredential.user)
        }
      }
    } catch (error) {
      onSignInError(new Error("Invalid email or password"))
    } finally {
      setLoading(false)
      setCheckingAuth(true)
    }
  }

  const handleSignInDataChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSignInData({ ...signInData, [e.target.name]: e.target.value })
  }

  const onCloseError = () => {
    setError({ type: "error", message: "" })
  }

  // Check if user is already authenticated
  useEffect(() => {
    if (!auth) {
      return
    }
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // User is already logged in, check permissions and redirect
        try {
          const getUser = await firebaseFunctions.getItem("users", user.uid)
          if (getUser.permission) {
            const getPermissions = await firebaseFunctions.getItem(
              "permissions",
              getUser.permission
            )
            if (getPermissions.adminPortal) {
              router.push("/admin/dashboard")
              return
            }
          }
        } catch (err) {
          // If there's an error checking permissions, allow them to stay on login page
          console.error("Error checking user permissions:", err)
        }
      }
      setCheckingAuth(false)
    })

    return () => unsubscribe()
  }, [router])

  // Show loading while checking authentication
  if (checkingAuth) {
    return <Loading />
  }

  return (
    <div className="relative min-h-screen flex flex-col lg:flex-row items-center justify-start lg:justify-center gap-2 lg:gap-20 px-4 py-4 lg:py-10">
      <div className="relative w-[200px] h-[200px] lg:w-[324px] lg:h-[324px]">
        <Image
          fill
          className="object-contain animate-pulse"
          src={logo.src}
          alt="Orange Treads"
        />
      </div>
      <div className="flex-none lg:flex-1 flex flex-col items-center justify-center gap-2 w-full max-w-md bg-gray-800 p-8 rounded-lg shadow-2xs">
        <h1 className="text-2xl uppercase font-bold text-center">
          Admin Login
        </h1>
        <Alert {...error} onClose={onCloseError} className="w-full my-1" />
        <form
          method="post"
          onSubmit={onSignIn}
          className="flex flex-col gap-4 w-full"
        >
          <TextField
            label="Email"
            name="email"
            value={signInData.email}
            onChange={handleSignInDataChange}
            placeholder="Email"
            disabled={isLoading}
          />
          <TextField
            type="password"
            label="Password"
            name="password"
            value={signInData.password}
            onChange={handleSignInDataChange}
            placeholder="Password"
            disabled={isLoading}
          />
          <Button
            type="submit"
            size="large"
            roundedSize="medium"
            fullWidth={true}
            disabled={isLoading || !signInData.email || !signInData.password}
          >
            {isLoading && signInData.showButtonLoading ? (
              <>
                <LoadingSpinner className="w-4 h-4 text-white animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </form>
        <div className="flex flex-col items-center justify-center gap-2 w-full mt-4">
          <p className="text-sm text-gray-400">Or continue with</p>
        </div>
        <Activity
          mode={
            isLoading && !signInData.showButtonLoading ? "visible" : "hidden"
          }
        >
          <div className="relative w-full min-h-[72px] flex items-center justify-center gap-2 overflow-hidden p-4 rounded-lg">
            <LoadingSpinner className="w-4 h-4 text-white animate-spin" />
            Checking account permissions...
          </div>
        </Activity>
        <FirebaseUI
          signInSuccessUrl="/admin"
          onSignInSuccess={onSignInSuccess}
          onSignInError={onSignInError}
          className={isLoading ? "select-none pointer-events-none " : ""}
        />
      </div>
    </div>
  )
}

export default Page
