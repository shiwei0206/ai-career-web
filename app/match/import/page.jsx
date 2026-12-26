import { currentUser } from '@/lib/community';
import ImportForm from '@/components/ImportForm';

export default function ImportPage() {
  return <ImportForm account={currentUser()} canAnalyze={!!process.env.DEEPSEEK_KEY}/>;
}
