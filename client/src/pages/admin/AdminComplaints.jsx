import { ComplaintBrowser } from '../../components/complaint/ComplaintBrowser.jsx';
import { PageHeader, Panel } from '../../components/ui/Layout.jsx';

export default function AdminComplaints() {
  return (
    <div>
      <PageHeader title="Complaints" subtitle="Search, filter and open any complaint to act on it." />
      <Panel bodyClassName="">
        <ComplaintBrowser syncUrl limit={15} />
      </Panel>
    </div>
  );
}
