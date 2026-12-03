import "./freebie.css"
import RedeemFreebie from "@/components/freebies/RedeemFreebie"

interface PageProps {
  params: Promise<{
    orderId: string
    freebieId: string
  }>
}

export default async function FreebiePage({ params }: PageProps) {
  const { orderId, freebieId } = await params

  return (
    <div className="spin-background bg-cover bg-center bg-no-repeat min-h-screen flex items-center justify-center">
      <RedeemFreebie orderId={orderId} freebieId={freebieId} />
    </div>
  )
}
