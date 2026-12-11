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
  ok: boolean;
  publicKeyHex?: string;
  signatureHex?: string;
  verified?: boolean;
  error?: string;
};

/**
 * Signs a message with the experimental post-quantum ML-DSA-44 method of the
 * MetaMask Stellar snap (WPN-2717 spike, POC branch only). The snap is
 * invoked directly via `wallet_invokeSnap`, which works once the dapp is
 * connected and the snap allows this origin (`endowment:rpc`).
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
      // Standard dapp flow: connect to the snap before invoking it. Idempotent
      // when the permission is already granted.
      await provider.request({
        method: 'wallet_requestSnaps',
        params: {
          'npm:@metamask/stellar-wallet-snap': {},
        },
      });
      const result = await provider.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: 'npm:@metamask/stellar-wallet-snap',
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
