import { AppShell } from '@/components/shell/AppShell';

export default function SectionLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
