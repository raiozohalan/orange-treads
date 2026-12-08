import { Timestamp } from "firebase/firestore"
import { UserPermission } from "./user"

export enum Status {
  ACTIVE = "active",
  INACTIVE = "inactive",
}

export interface TeamMember {
  userId: string
  permission: UserPermission
  status: Status
  email: string
  dateJoined: Timestamp
}

export interface Team {
  id?: string
  name: string
  createdBy: string
  dateCreated: Timestamp
  dateUpdated: Timestamp
  description: string
  logo: string
  memberCount?: number
  status: Status
  members: TeamMember[]
}