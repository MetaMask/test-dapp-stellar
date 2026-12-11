import { type FC, useCallback, useState } from 'react';
import { useWalletState } from '../contexts/WalletContext';
import { usePqSignMessage } from '../hooks/usePqSignMessage';
import { dataTestIds } from '../test';
import { Button } from './Button';

/**
 * Experimental WPN-2717 spike control: signs a message with the Stellar snap's
 * post-quantum ML-DSA-44 method (POC branch only). Same flow and confirmation
 * modal as the regular Sign Message control; only the signing primitive
 * differs.
 */
export const PqSignMessage: FC = () => {
  const { address } = useWalletState();
  const pqSignMessage = usePqSignMessage();
  const [message, setMessage] = useState<string>('Hello, post-quantum!');
  const [result, setResult] = useState<{
    signedMessage?: string;
    signerAddress?: string;
    publicKeyHex?: string;
    error?: { message: string };
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  /**
   * Handle sign button click.
   */
  const handlePqSignMessage = useCallback(async () => {
    if (!address) {
      setError('Wallet not connected');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await pqSignMessage(message, { address });
      if (response.error) {
        setError(response.error);
        return;
      }
      setResult(response.result ?? { error: { message: 'No result' } });
    } finally {
      setLoading(false);
    }
  }, [address, message, pqSignMessage]);

  return (
    <div data-testid={dataTestIds.testPage.pqSignMessage.id}>
      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="pq-message">Message:</label>
        <input
          data-testid={dataTestIds.testPage.pqSignMessage.message}
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          style={{ width: '90%', padding: '0.5rem', marginTop: '0.5rem' }}
        />
      </div>
      <Button
        data-testid={dataTestIds.testPage.pqSignMessage.signPqMessage}
        onClick={handlePqSignMessage}
        disabled={loading}
        loading={loading}
      >
        Sign Message (ML-DSA-44)
      </Button>
      {error && <p style={{ color: '#b71c1c', fontStyle: 'italic' }}>{error}</p>}
      {result && (
        <>
          {result.error && (
            <p data-testid={dataTestIds.testPage.pqSignMessage.error} style={{ color: '#b71c1c', fontStyle: 'italic' }}>
              {result.error.message}
            </p>
          )}
          {result.signerAddress && (
            <p data-testid={dataTestIds.testPage.pqSignMessage.signerAddress}>Signer: {result.signerAddress}</p>
          )}
          {result.signedMessage && (
            <>
              <p>ML-DSA-44 Signature (base64):</p>
              <pre
                data-testid={dataTestIds.testPage.pqSignMessage.signedMessage}
                style={{
                  overflowWrap: 'anywhere',
                  whiteSpace: 'pre-wrap',
                  maxWidth: '100%',
                }}
              >
                {result.signedMessage}
              </pre>
            </>
          )}
          {result.publicKeyHex && (
            <>
              <p>ML-DSA-44 Public Key:</p>
              <pre
                data-testid={dataTestIds.testPage.pqSignMessage.publicKey}
                style={{
                  overflowWrap: 'anywhere',
                  whiteSpace: 'pre-wrap',
                  maxWidth: '100%',
                }}
              >
                {result.publicKeyHex}
              </pre>
            </>
          )}
        </>
      )}
    </div>
  );
};
