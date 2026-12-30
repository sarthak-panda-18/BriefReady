import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';
import Icon from '../components/common/Icons.jsx';
import ProfileToast from '../components/profile/ProfileToast.jsx';
import ProposalCard from '../components/negotiations/ProposalCard.jsx';
import ProposalDetails from '../components/negotiations/ProposalDetails.jsx';
import { fetchFreelancerProposals, withdrawProposal } from '../services/proposalService.js';
import { createNegotiation } from '../services/negotiationService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

export default function MyProposals() {
  const navigate = useNavigate();
  const { getAccessToken } = useFreelancerAuth();

  const [proposals, setProposals] = useState([]);
  const [hasProfile, setHasProfile] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState(null);
  const [toast, setToast] = useState(null);

  const loadProposals = useCallback(
    async (signal) => {
      const token = getAccessToken?.() || undefined;
      setIsLoading(true);
      try {
        const res = await fetchFreelancerProposals('current', { token, signal });
        setProposals(res?.data?.proposals || []);
        setHasProfile(Boolean(res?.data?.hasProfile));
      } catch (err) {
        if (err.name !== 'AbortError') {
          setToast({
            type: 'error',
            message: err.message || 'Failed to load submitted proposals.',
          });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [getAccessToken]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProposals(controller.signal);
    return () => controller.abort();
  }, [loadProposals]);

  const handleStartNegotiation = async (proposalId) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      const res = await createNegotiation(proposalId, { token });
      const negId = res?.data?.negotiation?._id;
      if (negId) {
        navigate(`/freelancer/negotiations/${negId}`);
      }
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'Failed to start negotiation.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleWithdraw = async (proposalId) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await withdrawProposal(proposalId, { token });
      setToast({ type: 'success', message: 'Proposal withdrawn successfully.' });
      await loadProposals();
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'Failed to withdraw proposal.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Proposals"
        description="Manage submitted proposals, track status changes, and open negotiation workspaces."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to="/freelancer/negotiations"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Icon name="handshake" className="h-4 w-4 text-indigo-600" />
              Negotiations
            </Link>
            <Link
              to="/freelancer/discover"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
            >
              <Icon name="compass" className="h-4 w-4" />
              Browse Projects
            </Link>
          </div>
        }
      />

      <ProfileToast toast={toast} onDismiss={() => setToast(null)} />

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : !hasProfile ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No freelancer profile yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Create your profile first to submit and manage project proposals.
          </p>
          <Link
            to="/freelancer/profile"
            className="mt-4 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Go to My Profile
          </Link>
        </div>
      ) : proposals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Icon name="fileText" className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-800">No proposals submitted yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Explore open projects and submit a proposal to start tracking and negotiating here.
          </p>
          <Link
            to="/freelancer/discover"
            className="mt-4 inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Discover Projects
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {proposals.map((proposal) => (
            <ProposalCard
              key={proposal._id}
              proposal={proposal}
              isBusy={isBusy}
              onViewDetails={setSelectedProposal}
              onStartNegotiation={handleStartNegotiation}
              onWithdraw={handleWithdraw}
            />
          ))}
        </div>
      )}

      <ProposalDetails
        proposal={selectedProposal}
        onClose={() => setSelectedProposal(null)}
      />
    </div>
  );
}
