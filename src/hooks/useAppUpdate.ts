import { useCallback, useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import {
  APP_BUILD_DATE,
  APP_RELEASE_NOTES,
  APP_VERSION,
  compareSemver,
  ReleaseNote,
} from '../utils/appVersion';

export type UpdateCheckStatus = 'idle' | 'checking' | 'up-to-date' | 'update-available' | 'error';

export interface ServerVersionPayload {
  version: string;
  buildDate: string;
  channel: string;
  releaseNotes: ReleaseNote[];
}

export function useAppUpdate() {
  const swRegistrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const [checkStatus, setCheckStatus] = useState<UpdateCheckStatus>('idle');
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [serverVersion, setServerVersion] = useState<ServerVersionPayload>({
    version: APP_VERSION,
    buildDate: APP_BUILD_DATE,
    channel: 'stable',
    releaseNotes: APP_RELEASE_NOTES,
  });
  const [checkError, setCheckError] = useState<string>('');
  const [isApplyingUpdate, setIsApplyingUpdate] = useState(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, r) {
      if (r) {
        swRegistrationRef.current = r;
      }
    },
    onRegisterError() {
      // Service worker registration may be restricted in non-HTTPS/sandboxed frames
    },
  });

  const serverHasNewerVersion = compareSemver(serverVersion.version, APP_VERSION) > 0;
  const hasUpdateAvailable = needRefresh || serverHasNewerVersion;

  useEffect(() => {
    if (hasUpdateAvailable) {
      setCheckStatus('update-available');
    }
  }, [hasUpdateAvailable]);

  const checkForUpdates = useCallback(async () => {
    setCheckStatus('checking');
    setCheckError('');
    try {
      if (swRegistrationRef.current) {
        try {
          await swRegistrationRef.current.update();
        } catch {
          // Ignore SW update check failure when offline or restricted
        }
      }

      const res = await fetch('/api/app/version', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error('Gagal memeriksa versi server.');
      }
      const data = await res.json();
      if (data?.ok && typeof data.version === 'string') {
        const nextServerInfo: ServerVersionPayload = {
          version: data.version,
          buildDate: data.buildDate || APP_BUILD_DATE,
          channel: data.channel || 'stable',
          releaseNotes: Array.isArray(data.releaseNotes) ? data.releaseNotes : APP_RELEASE_NOTES,
        };
        setServerVersion(nextServerInfo);
        setLastCheckedAt(new Date().toISOString());

        const newerOnServer = compareSemver(nextServerInfo.version, APP_VERSION) > 0;
        if (newerOnServer || needRefresh) {
          setCheckStatus('update-available');
          return 'update-available' as const;
        }
        setCheckStatus('up-to-date');
        return 'up-to-date' as const;
      }
      throw new Error('Respon versi server tidak valid.');
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : 'Gagal memeriksa pembaruan.');
      setCheckStatus('error');
      return 'error' as const;
    }
  }, [needRefresh]);

  // Initial silent version check on load
  useEffect(() => {
    void checkForUpdates();
  }, [checkForUpdates]);

  const applyUpdate = useCallback(async () => {
    setIsApplyingUpdate(true);
    try {
      if (needRefresh) {
        await updateServiceWorker(true);
      } else {
        if ('caches' in window) {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map((name) => caches.delete(name)));
        }
        if (swRegistrationRef.current) {
          await swRegistrationRef.current.update().catch(() => {});
        }
        window.location.reload();
      }
    } catch {
      window.location.reload();
    } finally {
      setIsApplyingUpdate(false);
    }
  }, [needRefresh, updateServiceWorker]);

  const dismissUpdateNotice = useCallback(() => {
    setNeedRefresh(false);
  }, [setNeedRefresh]);

  return {
    currentVersion: APP_VERSION,
    buildDate: APP_BUILD_DATE,
    serverVersion,
    hasUpdateAvailable,
    needRefresh,
    offlineReady,
    checkStatus,
    checkError,
    lastCheckedAt,
    isApplyingUpdate,
    checkForUpdates,
    applyUpdate,
    dismissUpdateNotice,
  };
}
