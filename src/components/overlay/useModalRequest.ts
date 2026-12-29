import { useCallback, useState } from 'react'

interface ModalRequest<Options, Result> {
  options: Options
  resolve: (result: Result) => void
}

export function useModalRequest<Options, Result>(dismissedResult: Result) {
  const [request, setRequest] = useState<ModalRequest<Options, Result> | null>(null)

  const present = useCallback(
    (options: Options) =>
      new Promise<Result>((resolve) => {
        setRequest((previous) => {
          previous?.resolve(dismissedResult)
          return { options, resolve }
        })
      }),
    [dismissedResult],
  )

  const finish = (result: Result) => {
    setRequest(null)
    request?.resolve(result)
  }

  return { options: request?.options, present, finish }
}
