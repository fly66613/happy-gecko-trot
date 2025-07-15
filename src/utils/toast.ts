import { toast, type ExternalToast } from "sonner";

export const showSuccess = (message: string, options?: ExternalToast) => {
  toast.success(message, options);
};

export const showError = (message: string, options?: ExternalToast) => {
  toast.error(message, options);
};

export const showLoading = (message: string, options?: ExternalToast) => {
  return toast.loading(message, options);
};

export const dismissToast = (toastId: string) => {
  toast.dismiss(toastId);
};