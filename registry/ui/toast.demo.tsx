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
      <button
        type="button"
        class="min-h-11 text-sm"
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
      </button>
      <ToastProvider>
        <ToastViewport />
      </ToastProvider>
    </>
  )
}
