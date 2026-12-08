import { Timestamp } from "firebase/firestore"

export enum UserPermission {
  ADMIN = "admin",
  USER = "user"
}

export interface UserAuth {
  uid: string
  dateCreated: Timestamp
  dateUpdated: Timestamp
  email: string
  name: string
  permission: UserPermission
  teamIds: string[]
}
