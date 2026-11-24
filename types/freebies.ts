import { Timestamp } from "firebase/firestore"

export interface FreebiesResult {
    prizeId: string
    date: Timestamp
}

export interface FreebiesPayload {
    id?: string
    wheelGroupId: string
    result: FreebiesResult
}

export interface Freebies extends FreebiesPayload {
    dateCreated: Timestamp
    dateUpdated: Timestamp
}