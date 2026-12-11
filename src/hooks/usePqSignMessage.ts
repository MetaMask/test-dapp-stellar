import { useCallback, useEffect, useRef } from 'react';

type Eip6963AnnounceEvent = CustomEvent<{
  info?: { rdns?: string };
  provider?: Eip1193Provider;
}>;

type Eip1193Provider = {
  request: (args: {
    method: string;
    params?: unknown;
  }) => Promise<PqSignMessageResult>;
};

export type PqSignMessageResult = {
  signedMessage?: string;
  signerAddress?: string;
  publicKeyHex?: string;
  error?: { message: string; code: number; ext?: string[] };
};

/**
 * Signs a message with the experimental post-quantum ML-DSA-44 method of the
 * MetaMask Stellar snap (WPN-2717 spike, POC branch only). Uses the same
 * invocation path as the regular dapp sign-message flow (`wallet_invokeMethod`
 * on the stellar session scope), so the snap shows the same confirmation
 * modal; only the signing primitive inside the snap differs.
 *
 * @returns A callback that takes the message and returns the snap result or an
 * error descriptor.
 */
export function usePqSignMessage() {
  const providerRef = useRef<Eip1193Provider | null>(null);

  useEffect(() => {
    const handleAnnounce = (event: Event): void => {
      const detail = (event as Eip6963AnnounceEvent).detail;
      if (detail?.info?.rdns?.includes('io.metamask') && detail.provider) {
        providerRef.current = detail.provider as Eip1193Provider;
      }
    };
    window.addEventListener('eip6963:announceProvider', handleAnnounce);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    return () => {
      window.removeEventListener('eip6963:announceProvider', handleAnnounce);
    };
  }, []);

  return useCallback(async (message: string): Promise<{ result?: PqSignMessageResult; error?: string }> => {
    const provider = providerRef.current;
    if (!provider) {
      return { error: 'MetaMask provider not found' };
    }
    try {
      const result = await provider.request({
        method: 'wallet_invokeMethod',
        params: {
          scope: 'stellar:pubnet',
          request: {
            method: 'pqSignMessage',
            params: { message },
          },
        },
      });
      return { result };
    } catch (e: unknown) {
      const err = e as { message?: string };
      return { error: err.message ?? 'Unknown error' };
    }
  }, []);
}
