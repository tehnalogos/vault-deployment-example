import { WalletProvider } from '@/contexts/WalletProvider';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'LUKSO Vault Deployer',
  description: 'Deploy and manage LUKSO LSP9 Vaults',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  );
}
