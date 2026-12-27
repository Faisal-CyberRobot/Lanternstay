/** Android's back button: close an open popup first, then go back a screen, then leave the app. */
export function goBack(canGoBack: boolean, exit: () => void) {
  const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
  if (dialog) dialog.close();
  else if (canGoBack) history.back();
  else exit();
}
