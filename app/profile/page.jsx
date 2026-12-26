import { currentUser } from '@/lib/community';
import Profile from '@/components/Profile';

export const dynamic = 'force-dynamic';

export default function ProfilePage() {
  return <Profile account={currentUser()} />;
}
