export const getDate = (value: any): Date | null => {
  if (!value) return null

  const date =
    typeof value?.toDate === "function"
      ? value.toDate()
      : value?.seconds !== undefined
        ? new Date(value.seconds * 1000)
        : new Date(value)

  return Number.isNaN(date.getTime()) ? null : date
}
