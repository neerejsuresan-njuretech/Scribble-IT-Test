export interface BiometricCapabilities {
  hasHardware: boolean;
  isEnrolled: boolean;
  available: boolean;
  label: string;
}

export interface BiometricBackend {
  hasHardwareAsync(): Promise<boolean>;
  isEnrolledAsync(): Promise<boolean>;
  supportedAuthenticationTypesAsync(): Promise<number[]>;
  authenticateAsync(options: {
    promptMessage: string;
    cancelLabel?: string;
    fallbackLabel?: string;
    disableDeviceFallback?: boolean;
  }): Promise<{ success: boolean; error?: string }>;
}

const AUTH_TYPE_FINGERPRINT = 1;
const AUTH_TYPE_FACIAL = 2;
const AUTH_TYPE_IRIS = 3;

export async function probeBiometricCapabilities(
  backend?: BiometricBackend
): Promise<BiometricCapabilities> {
  try {
    const mod = backend ?? (await import('expo-local-authentication'));
    const hasHardware = await mod.hasHardwareAsync();
    if (!hasHardware) {
      return {
        hasHardware: false,
        isEnrolled: false,
        available: false,
        label: 'No biometric hardware detected on this device',
      };
    }

    const isEnrolled = await mod.isEnrolledAsync();
    const types = await mod.supportedAuthenticationTypesAsync();
    const names: string[] = [];
    if (types.includes(AUTH_TYPE_FINGERPRINT)) names.push('Fingerprint');
    if (types.includes(AUTH_TYPE_FACIAL)) names.push('Face Unlock');
    if (types.includes(AUTH_TYPE_IRIS)) names.push('Iris');
    const typeLabel = names.length > 0 ? names.join(' / ') : 'Device Biometrics';

    if (!isEnrolled) {
      return {
        hasHardware: true,
        isEnrolled: false,
        available: false,
        label: `${typeLabel} supported — enroll credentials in Android Settings to enable`,
      };
    }

    return {
      hasHardware: true,
      isEnrolled: true,
      available: true,
      label: `${typeLabel} ready`,
    };
  } catch {
    return {
      hasHardware: false,
      isEnrolled: false,
      available: false,
      label: 'Biometric prompt unavailable in current runtime',
    };
  }
}

export async function promptBiometricVerification(
  promptMessage = 'Unlock SCRIBBLE-IT Session',
  backend?: BiometricBackend
): Promise<{ ok: boolean; error?: string }> {
  try {
    const mod = backend ?? (await import('expo-local-authentication'));
    const caps = await probeBiometricCapabilities(mod);
    if (!caps.available) {
      return { ok: false, error: caps.label };
    }

    const res = await mod.authenticateAsync({
      promptMessage,
      cancelLabel: 'Use Password / Sign Out',
      disableDeviceFallback: false,
    });
    if (res.success) {
      return { ok: true };
    }
    return {
      ok: false,
      error:
        res.error === 'user_cancel'
          ? 'Biometric verification cancelled.'
          : res.error || 'Biometric verification did not succeed.',
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to initialize biometric prompt.',
    };
  }
}
