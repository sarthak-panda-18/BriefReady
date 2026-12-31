import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/common/Icons.jsx';
import ProfileToast from '../components/profile/ProfileToast.jsx';
import { STATUS_BADGE_MAP, statusLabel } from '../components/negotiations/ProposalCard.jsx';
import NegotiationChat from '../components/negotiations/NegotiationChat.jsx';
import BudgetNegotiation from '../components/negotiations/BudgetNegotiation.jsx';
import DeadlineNegotiation from '../components/negotiations/DeadlineNegotiation.jsx';
import AgreementSummary from '../components/negotiations/AgreementSummary.jsx';
import NegotiationTimeline from '../components/negotiations/NegotiationTimeline.jsx';
import {
  fetchNegotiationById,
  fetchNegotiationMessages,
  sendNegotiationMessage,
  submitNegotiationOffer,
  respondToNegotiationOffer,
} from '../services/negotiationService.js';
import { approveAgreement, createOrReviseAgreement } from '../services/agreementService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

export default function NegotiationDetails() {
  const { negotiationId } = useParams();
  const { getAccessToken } = useFreelancerAuth();

  const [data, setData] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [toast, setToast] = useState(null);

  const loadWorkspace = useCallback(
    async (signal) => {
      const token = getAccessToken?.() || undefined;
      try {
        const [negRes, msgRes] = await Promise.all([
          fetchNegotiationById(negotiationId, { token, signal }),
          fetchNegotiationMessages(negotiationId, { token, signal }),
        ]);
        setData(negRes?.data || null);
        setMessages(msgRes?.data?.messages || []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setToast({ type: 'error', message: err.message || 'Failed to load negotiation.' });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [negotiationId, getAccessToken]
  );

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    loadWorkspace(controller.signal);
    return () => controller.abort();
  }, [loadWorkspace]);

  const handleSendMessage = async (text) => {
    setIsSending(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await sendNegotiationMessage(negotiationId, text, { token });
      await loadWorkspace();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to send message.' });
      return false;
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmitOffer = async (payload) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await submitNegotiationOffer(negotiationId, payload, { token });
      setToast({ type: 'success', message: `${payload.offerType === 'BUDGET' ? 'Budget' : 'Deadline'} offer submitted.` });
      await loadWorkspace();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to submit offer.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleRespondOffer = async (offerId, action) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await respondToNegotiationOffer(negotiationId, offerId, action, { token });
      setToast({ type: 'success', message: `Offer ${action === 'ACCEPT' ? 'accepted' : 'rejected'}.` });
      await loadWorkspace();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to respond to offer.' });
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateOrReviseAgreement = async (payload) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await createOrReviseAgreement(negotiationId, payload, { token });
      setToast({
        type: 'success',
        message: 'Agreement revision saved. Both parties must approve this revision.',
      });
      await loadWorkspace();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to save agreement.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleApproveAgreement = async (agreementId) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await approveAgreement(agreementId, { token });
      setToast({
        type: 'success',
        message: 'Your approval has been recorded.',
      });
      await loadWorkspace();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to approve agreement.' });
    } finally {
      setIsBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  const negotiation = data?.negotiation;
  if (!negotiation) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-base font-semibold text-slate-900">Negotiation not found</p>
        <Link
          to="/freelancer/negotiations"
          className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Back to Negotiations
        </Link>
      </section>
    );
  }

  const project = negotiation.projectId;
  const proposal = negotiation.proposalId;
  const isClosed = ['AGREED', 'CLOSED', 'CANCELLED'].includes(negotiation.status);
  const messagingClosed = ['CLOSED', 'CANCELLED'].includes(negotiation.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/freelancer/negotiations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Back to Negotiations
        </Link>
        <span
          className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
            STATUS_BADGE_MAP[negotiation.status] || STATUS_BADGE_MAP.ACTIVE
          }`}
        >
          {statusLabel(negotiation.status)}
        </span>
      </div>

      <ProfileToast toast={toast} onDismiss={() => setToast(null)} />

      {/* Project & Proposal summary header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-xl font-semibold text-slate-900">{project?.title}</h2>
        <p className="mt-1 text-sm text-slate-600">
          Client: {project?.clientInformation?.company || project?.clientInformation?.name || '—'} ·{' '}
          Original Budget: ${Number(project?.budget?.min || 0).toLocaleString()}–$
          {Number(project?.budget?.max || 0).toLocaleString()} · Duration: {project?.duration}
        </p>

        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4">
          <div>
            <p className="text-slate-500">Proposal Budget</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              ${Number(proposal?.proposedBudget || 0).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Proposal Duration</p>
            <p className="mt-0.5 font-semibold text-slate-900">{proposal?.estimatedDuration}</p>
          </div>
          <div>
            <p className="text-slate-500">Proposal Status</p>
            <p className="mt-0.5 font-semibold text-slate-900">{statusLabel(proposal?.status)}</p>
          </div>
          <div>
            <p className="text-slate-500">Offer Revisions</p>
            <p className="mt-0.5 font-semibold text-slate-900">{negotiation.currentRevision}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Communication</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Direct messaging with the client is only available in Client Requests → Communication.
              </p>
            </div>
            <Link
              to="/freelancer/client-requests"
              className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Open Communication
            </Link>
          </div>

          <BudgetNegotiation
            offers={data?.offers || []}
            initialBudget={proposal?.proposedBudget}
            agreedBudget={negotiation.agreedBudget}
            disabled={isClosed}
            isBusy={isBusy}
            onSubmitOffer={handleSubmitOffer}
            onRespondOffer={handleRespondOffer}
          />

          <DeadlineNegotiation
            offers={data?.offers || []}
            agreedDeadline={negotiation.agreedDeadline}
            disabled={isClosed}
            isBusy={isBusy}
            onSubmitOffer={handleSubmitOffer}
            onRespondOffer={handleRespondOffer}
          />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <AgreementSummary
            negotiation={negotiation}
            agreement={data?.activeAgreement || null}
            isBusy={isBusy}
            onCreateOrRevise={handleCreateOrReviseAgreement}
            onApprove={handleApproveAgreement}
          />

          <NegotiationTimeline events={data?.events || []} />
        </div>
      </div>
    </div>
  );
}
