import { useInstallPrompt } from '../hooks/useInstallPrompt';

/** Alleen zichtbaar zolang de browser aanbiedt de app te installeren. */
export function InstallButton() {
  const showInstallPrompt = useInstallPrompt();

  if (!showInstallPrompt) {
    return null;
  }

  return (
    <button type="button" onClick={showInstallPrompt} className="btn btn-secondary">
      App installeren
    </button>
  );
}
