import { Button } from "~/registry/ui/button"
import {
  Toast,
  ToastClose,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  toast,
} from "~/registry/ui/toast"
export default function Example() {
  return (
    <>
      <Button
        variant="outline"
        onClick={() =>
          toast.show((t) => (
            <Toast toastId={t.toastId}>
              <ToastTitle>Example saved</ToastTitle>
              <ToastClose>Dismiss</ToastClose>
            </Toast>
          ))
        }
      >
        Show notification
      </Button>
      <ToastProvider>
        <ToastViewport />
      </ToastProvider>
    </>
  )
}
