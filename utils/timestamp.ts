type DateInput =
  | { toDate?: () => Date; seconds?: number }
  | Date
  | string
  | number
  | null
  | undefined

export const getDate = (value: DateInput): Date | null => {
  if (!value) return null

  let date: Date

  if (typeof value === "object" && !(value instanceof Date)) {
    if (typeof value.toDate === "function") date = value.toDate()
    else if (typeof value.seconds === "number")
      date = new Date(value.seconds * 1000)
    else return null
  } else {
    date = new Date(value)
  }

  return Number.isNaN(date.getTime()) ? null : date
}
