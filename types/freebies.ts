import { Timestamp } from "firebase/firestore"
import { FormAction } from "./common"

export interface FreebiesResult {
    prizeId: string
    date: Timestamp
}

export interface FreebiesPayload {
    id?: string
    type: FormAction
    wheelGroupId: string
}

export interface Freebies extends Omit<FreebiesPayload, "type"> {
    dateCreated: Timestamp
    dateUpdated: Timestamp
    result: FreebiesResult | null
}