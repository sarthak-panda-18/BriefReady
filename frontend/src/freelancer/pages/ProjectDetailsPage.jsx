import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/common/Icons.jsx';
import ProjectDetails from '../components/projects/ProjectDetails.jsx';
import ProposalForm from '../components/projects/ProposalForm.jsx';
import ProfileToast from '../components/profile/ProfileToast.jsx';
import { fetchProjectById } from '../services/projectService.js';
import { fetchFreelancerProfile } from '../services/profileService.js';
import { fetchFreelancerProposals, submitProposal } from '../services/proposalService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const { getAccessToken } = useFreelancerAuth();

  const [project, setProject] = useState(null);
  const [freelancerProfile, setFreelancerProfile] = useState(null);
  const [existingProposal, setExistingProposal] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const token = getAccessToken?.() || undefined;

    setIsLoading(true);
    setError('');

    Promise.all([
      fetchProjectById(id, { freelancerId: 'current', token, signal: controller.signal }),
      fetchFreelancerProfile({ token, signal: controller.signal }),
      fetchFreelancerProposals('current', { token, signal: controller.signal }),
    ])
      .then(([projRes, profRes, propRes]) => {
        const fetchedProject = projRes?.data?.project || null;
        setProject(fetchedProject);
        setFreelancerProfile(profRes?.data?.profile || null);

        const matchProp = (propRes?.data?.proposals || []).find(
          (p) => String(p.projectId?._id || p.projectId) === String(id)
        );
        setExistingProposal(matchProp || null);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load project details.');
        }
      })
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [id, getAccessToken]);

  const handleSubmitProposal = async (payload) => {
    setIsSubmitting(true);
    setSubmitError('');
    setToast(null);

    try {
      const token = getAccessToken?.() || undefined;
      const res = await submitProposal(payload, { token });
      setExistingProposal(res?.data?.proposal || null);
      setToast({
        type: 'success',
        message: 'Your proposal has been submitted with status PENDING.',
      });
    } catch (err) {
      setSubmitError(err.message || 'Failed to submit proposal.');
      setToast({
        type: 'error',
        message: err.message || 'Failed to submit proposal.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-base font-semibold text-slate-900">
          {error || 'Project not found'}
        </p>
        <Link
          to="/freelancer/discover"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Back to Discover Projects
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/freelancer/discover"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Back to Discover Projects
        </Link>
        <Link
          to="/freelancer/my-proposals"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
        >
          My Proposals
          <Icon name="arrowRight" className="h-4 w-4" />
        </Link>
      </div>

      <ProfileToast toast={toast} onDismiss={() => setToast(null)} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <ProjectDetails project={project} />
        </div>

        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <ProposalForm
              project={project}
              freelancerProfile={freelancerProfile}
              existingProposal={existingProposal}
              isSubmitting={isSubmitting}
              error={submitError}
              onSubmit={handleSubmitProposal}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
