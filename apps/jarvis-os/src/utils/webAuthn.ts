/**
 * Web Authentication API (WebAuthn) Biometric Integration
 * Sovereign Authority Layer for Master Adwaith Das (Leo) - adwaithdashuae@gmail.com
 * Supports FaceID, TouchID, Windows Hello, and Android Biometric Fingerprint
 */

import { SOVEREIGN_MASTER_EMAIL } from '../context/AuthContext';

export interface BiometricAuthResult {
  success: boolean;
  method: 'webauthn_platform' | 'simulated_biometric' | 'cancelled';
  credentialId?: string;
  authenticatorType?: 'FaceID' | 'TouchID / Fingerprint' | 'Windows Hello' | 'Platform Passkey';
  timestamp: number;
  error?: string;
}

// Convert string / buffer utilities for WebAuthn
function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// Generate random cryptographic challenge
function generateChallenge(): ArrayBuffer {
  const buf = new ArrayBuffer(32);
  const view = new Uint8Array(buf);
  if (typeof window !== 'undefined' && window.crypto) {
    window.crypto.getRandomValues(view);
  } else {
    for (let i = 0; i < 32; i++) view[i] = Math.floor(Math.random() * 256);
  }
  return buf;
}

export const webAuthnService = {
  /**
   * Check if native WebAuthn with platform biometrics is supported in this browser environment
   */
  async isPlatformBiometricAvailable(): Promise<boolean> {
    if (typeof window === 'undefined' || !window.PublicKeyCredential) {
      return false;
    }
    try {
      if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
        return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      }
      return false;
    } catch {
      return false;
    }
  },

  /**
   * Detect current platform authenticator type for display
   */
  getProbableAuthenticatorType(): 'FaceID' | 'TouchID / Fingerprint' | 'Windows Hello' | 'Platform Passkey' {
    if (typeof navigator === 'undefined') return 'Platform Passkey';
    const ua = navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) return 'FaceID';
    if (/macintosh|mac os x/.test(ua)) return 'TouchID / Fingerprint';
    if (/windows/.test(ua)) return 'Windows Hello';
    if (/android/.test(ua)) return 'TouchID / Fingerprint';
    return 'Platform Passkey';
  },

  /**
   * Trigger native WebAuthn biometric challenge
   */
  async verifyBiometricIdentity(options?: {
    actionLabel?: string;
    challengeNote?: string;
  }): Promise<BiometricAuthResult> {
    const isSupported = await this.isPlatformBiometricAvailable();
    const authenticatorType = this.getProbableAuthenticatorType();
    const storedCredId = typeof localStorage !== 'undefined' ? localStorage.getItem('jarvis_sovereign_cred_id') : null;

    if (isSupported && typeof window.PublicKeyCredential !== 'undefined') {
      try {
        const challenge = generateChallenge();

        // If we already enrolled a sovereign credential, perform biometric assertion
        if (storedCredId) {
          try {
            const rawCredId = base64ToBuffer(storedCredId);
            const assertion = await navigator.credentials.get({
              publicKey: {
                challenge: challenge as BufferSource,
                timeout: 60000,
                allowCredentials: [
                  {
                    id: rawCredId,
                    type: 'public-key',
                    transports: ['internal']
                  }
                ],
                userVerification: 'required',
                rpId: window.location.hostname || undefined
              }
            }) as PublicKeyCredential | null;

            if (assertion) {
              return {
                success: true,
                method: 'webauthn_platform',
                authenticatorType,
                credentialId: assertion.id,
                timestamp: Date.now()
              };
            }
          } catch (err: any) {
            // If credential was deleted from platform keystore, fall through to re-enroll
            console.warn('Assertion failed, falling through to enrollment:', err);
          }
        }

        // Otherwise enroll the sovereign platform credential
        const encoded = new TextEncoder().encode(SOVEREIGN_MASTER_EMAIL);
        const userIdBuf = new ArrayBuffer(encoded.length);
        new Uint8Array(userIdBuf).set(encoded);
        const credential = await navigator.credentials.create({
          publicKey: {
            challenge: challenge as BufferSource,
            rp: {
              name: 'JARVIS-OS Sovereign Root',
              id: window.location.hostname || undefined
            },
            user: {
              id: userIdBuf,
              name: SOVEREIGN_MASTER_EMAIL,
              displayName: 'Master Adwaith Das (Leo)'
            },
            pubKeyCredParams: [
              { type: 'public-key', alg: -7 },  // ES256
              { type: 'public-key', alg: -257 } // RS256
            ],
            authenticatorSelection: {
              authenticatorAttachment: 'platform',
              userVerification: 'required',
              requireResidentKey: false
            },
            timeout: 60000,
            attestation: 'none'
          }
        }) as PublicKeyCredential | null;

        if (credential) {
          const credIdBase64 = bufferToBase64(credential.rawId);
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem('jarvis_sovereign_cred_id', credIdBase64);
          }
          return {
            success: true,
            method: 'webauthn_platform',
            authenticatorType,
            credentialId: credential.id,
            timestamp: Date.now()
          };
        }
      } catch (err: any) {
        if (err.name === 'NotAllowedError') {
          return {
            success: false,
            method: 'cancelled',
            authenticatorType,
            error: 'Biometric scan was dismissed or timed out.',
            timestamp: Date.now()
          };
        }
        console.warn('WebAuthn native platform request error:', err);
      }
    }

    // In iframe or sandboxed environments where hardware platform authenticators
    // cannot be directly accessed, we provide the UI with structured simulation state.
    return {
      success: false,
      method: 'simulated_biometric',
      authenticatorType,
      error: 'Hardware platform authenticator unavailable in sandbox. Optical Biometric Scan enabled.',
      timestamp: Date.now()
    };
  }
};
