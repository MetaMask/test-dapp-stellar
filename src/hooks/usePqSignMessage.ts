import { getDefaultTransport, getMultichainClient } from '@metamask/multichain-api-client';
import { useCallback, useRef } from 'react';

export type PqSignMessageResult = {
  signedMessage?: string;
  signerAddress?: string;
  publicKeyHex?: string;
  error?: { message: string; code: number; ext?: string[] };
};

type MultichainClient = ReturnType<typeof getMultichainClient>;

/**
 * Signs a message with the experimental post-quantum ML-DSA-44 method of the
 * MetaMask Stellar snap (WPN-2717 spike, POC branch only). Uses the same
 * multichain client and transport as the regular dapp sign-message flow
 * (`@metamask/connect-stellar` uses `getDefaultTransport()` too), so the snap
 * shows the same confirmation modal; only the signing primitive inside the
 * snap differs.
 *
 * @returns A callback that takes the message and returns the snap result or an
 * error descriptor.
 */
export function usePqSignMessage() {
  const clientRef = useRef<MultichainClient | null>(null);

  const getClient = (): MultichainClient => {
    if (!clientRef.current) {
      clientRef.current = getMultichainClient({
        transport: getDefaultTransport(),
      });
    }
    return clientRef.current;
  };

  return useCallback(
    async (message: string, opts: { address: string }): Promise<{ result?: PqSignMessageResult; error?: string }> => {
      try {
        const result = (await getClient().invokeMethod({
          scope: 'stellar:pubnet',
          request: {
            method: 'pqSignMessage',
            // Same SEP-43 params as the regular sign-message flow: the opts
            // address is required by the snap's account-address resolver.
            params: { message, opts },
          },
        })) as PqSignMessageResult;
        return { result };
      } catch (e: unknown) {
        const err = e as { message?: string };
        return { error: err.message ?? 'Unknown error' };
      }
    },
    [],
  );
}
