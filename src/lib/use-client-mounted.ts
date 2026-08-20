import { useSyncExternalStore } from "react"

const noopSubscribe = () => () => {}
const getClientValue = () => true
const getServerValue = () => false

function useClientMounted() {
  return useSyncExternalStore(noopSubscribe, getClientValue, getServerValue)
}

export { useClientMounted }
