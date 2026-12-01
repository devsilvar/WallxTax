import { useState, useEffect, type FormEvent } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useTeamStore } from '@/stores/team.store.ts';
import type { ValidateInviteResponse } from '@/types/index.ts';
import { getRoleInfo } from '@/components/team/invitationRoles.ts';
import {
  InvitationSuccessCard,
  InvitationLoadingCard,
  InvitationInvalidCard,
  InvitationAccountMismatchCard,
  InvitationUnauthenticatedCard,
  InvitationEmptyInboxCard,
} from '@/components/team/InvitationStatusCards.tsx';
import {
  InvitationAcceptExistingCard,
  InvitationInlineLoginCard,
} from '@/components/team/InvitationExistingAccountViews.tsx';
import { InvitationOnboardingCard } from '@/components/team/InvitationOnboardingCard.tsx';
import { InvitationInboxView } from '@/components/team/InvitationInboxView.tsx';

export default function InvitationAccept() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const tokenFromUrl = searchParams.get('token');
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const setAuthSession = useAuthStore((s) => s.setAuthSession);
  const businesses = useBusinessStore((s) => s.businesses);
  const fetchBusinesses = useBusinessStore((s) => s.fetchBusinesses);

  const {
    validateInviteToken,
    acceptOnboarding,
    acceptInvitation,
    declineInvitation,
    myInvitations,
    fetchMyInvitations,
    isLoading: isTeamStoreLoading,
  } = useTeamStore();

  const [submittingInviteId, setSubmittingInviteId] = useState<string | null>(null);
  const [actionType, setActionType] = useState<'accept' | 'decline' | null>(null);

  // State for token-based onboarding flow
  const [isValidating, setIsValidating] = useState(!!tokenFromUrl);
  const [isResolvingAuth, setIsResolvingAuth] = useState(false);
  const [inviteDetails, setInviteDetails] =
    useState<ValidateInviteResponse | null>(null);

  // Form inputs for new user onboarding
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Form inputs for inline sign-in (existing account)
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // General submission / processing state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [processedSuccess, setProcessedSuccess] = useState<string | null>(null);

  // Password rules validation for new account
  const rules = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
  };
  const allRulesMet = Object.values(rules).every(Boolean);

  // 1. Resolve Auth state on public route if token exists and isAuthenticated but user is null
  useEffect(() => {
    if (isAuthenticated && !user) {
      setIsResolvingAuth(true);
      fetchMe().finally(() => {
        setIsResolvingAuth(false);
      });
    }
  }, [isAuthenticated, user, fetchMe]);

  // 2. Validate token on mount
  useEffect(() => {
    if (!tokenFromUrl) {
      setIsValidating(false);
      if (isAuthenticated) {
        fetchMyInvitations();
      }
      return;
    }

    let isMounted = true;
    const runValidation = async () => {
      setIsValidating(true);
      try {
        const res = await validateInviteToken(tokenFromUrl);
        if (isMounted) {
          setInviteDetails(res);
          if (res.fullName) {
            setFullName(res.fullName);
          }
          // Intentionally do NOT auto-logout a previously-signed-in user
          // here. The previous version called useAuthStore.getState().logout()
          // when (res.valid && !res.accountExists && isAuthenticated) — i.e.
          // a different user was signed in on this browser. That logout
          // chain commonly hit the axios 401-refresh-failure path
          // (window.location.replace('/login')) and stripped the ?token=
          // query string mid-render, trapping the invitee on /login.
          //
          // Session isolation is now handled downstream: when
          // res.valid && isAuthenticated && a different email is signed in,
          // the rendering branch at line 750+ already shows an
          // "Account Mismatch" card with a "Sign Out & Switch Account"
          // button. Server-side acceptOnboardingInvite also validates
          // the token-embedded email against the new user, so a token
          // cannot be consumed by the wrong identity even if frontend
          // state machine misbehaves.
        }
      } catch (err: any) {
        if (isMounted) {
          setInviteDetails({
            valid: false,
            reason: err.response?.data?.error?.code || 'not_found',
          });
        }
      } finally {
        if (isMounted) {
          setIsValidating(false);
        }
      }
    };

    runValidation();
    return () => {
      isMounted = false;
    };
  }, [tokenFromUrl, validateInviteToken, isAuthenticated, fetchMyInvitations]);

  // Fallback automatic redirect once processedSuccess is activated
  useEffect(() => {
    if (processedSuccess) {
      const timer = setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [processedSuccess, navigate]);

  // 4. Handle Onboarding Submission (New User Registration)
  const handleOnboardingSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!tokenFromUrl || !inviteDetails?.valid) return;

    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (!allRulesMet) {
      toast.error('Password does not meet security requirements');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await acceptOnboarding({
        token: tokenFromUrl,
        password,
      });

      // Synchronize session and active business
      setAuthSession(res.user, res.accessToken, res.refreshToken);
      localStorage.setItem('activeBusinessId', res.business.id);

      // Pre-seed business store so dashboard and ProtectedRoute have it immediately
      useBusinessStore.setState((state) => ({
        businesses: state.businesses.some((b) => b.id === res.business.id)
          ? state.businesses
          : [{ ...res.business, myRole: res.business.role } as any, ...state.businesses],
        activeBusiness: { ...res.business, myRole: res.business.role } as any,
        isLoading: false,
      }));

      toast.success(`Welcome to ${res.business.businessName}!`);
      setProcessedSuccess(res.business.businessName);

      // Fetch fresh businesses in background (isolated so it never blocks navigation)
      try {
        await fetchBusinesses(true);
      } catch (fetchErr) {
        console.warn('Background business fetch error during onboarding:', fetchErr);
      }

      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1000);
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to complete registration',
      );
      setIsSubmitting(false);
    }
  };

  // 5. Handle Inline Sign-In for Existing Account
  const handleInlineLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!inviteDetails?.email || !loginPassword) return;

    setIsLoggingIn(true);
    setLoginError(null);
    try {
      await login(inviteDetails.email, loginPassword);
      await fetchMe();
      setLoginPassword('');
      toast.success('Signed in successfully');

      // Seamlessly auto-accept invitation now that user is verified
      if (tokenFromUrl) {
        setIsSubmitting(true);
        try {
          const res = await acceptInvitation(tokenFromUrl);
          const bizId = res?.business?.id || inviteDetails?.business?.id;
          if (bizId) {
            localStorage.setItem('activeBusinessId', bizId);
          }
          const bizName =
            res?.business?.businessName ||
            inviteDetails?.business?.businessName ||
            'the business';
          toast.success(`Joined ${bizName}!`);
          setProcessedSuccess(bizName);

          if (bizId) {
            useBusinessStore.setState({
              activeBusiness: {
                id: bizId,
                businessName: bizName,
                myRole: (res as any)?.membership?.role || inviteDetails?.role || 'viewer',
              } as any,
              isLoading: false,
            });
          }

          try {
            await fetchBusinesses(true);
          } catch (bErr) {
            console.warn('Background business fetch error:', bErr);
          }

          setTimeout(() => {
            navigate('/dashboard', { replace: true });
          }, 1000);
          return;
        } catch (acceptErr: any) {
          const code = acceptErr.response?.data?.error?.code;
          const status = acceptErr.response?.status;
          if (code === 'ALREADY_MEMBER' || status === 409) {
            toast.success('You are already a member of this business!');
            await fetchBusinesses(true);
            navigate('/dashboard', { replace: true });
            return;
          }
          // If auto-accept failed with another error, reload businesses so manual card can display
          await fetchBusinesses(true);
        } finally {
          setIsSubmitting(false);
        }
      } else {
        await fetchBusinesses(true);
      }
    } catch (err: any) {
      const code = err.response?.data?.error?.code;
      const message = err.response?.data?.error?.message || 'Failed to sign in';
      if (code === 'EMAIL_NOT_VERIFIED') {
        setLoginError(
          'Your email address is not yet verified. Please verify your email first, then reopen this invitation link.',
        );
      } else {
        setLoginError(message);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  // 6. Handle Accept for Existing User (1-Click)
  const handleAcceptExisting = async () => {
    if (!tokenFromUrl) return;
    setIsSubmitting(true);
    try {
      const res = await acceptInvitation(tokenFromUrl);
      const bizId = res?.business?.id || inviteDetails?.business?.id;
      if (bizId) {
        localStorage.setItem('activeBusinessId', bizId);
      }
      const bizName =
        res?.business?.businessName ||
        inviteDetails?.business?.businessName ||
        'the business';
      toast.success(`Joined ${bizName}!`);
      setProcessedSuccess(bizName);

      if (bizId) {
        useBusinessStore.setState({
          activeBusiness: {
            id: bizId,
            businessName: bizName,
            myRole: (res as any)?.membership?.role || inviteDetails?.role || 'viewer',
          } as any,
          isLoading: false,
        });
      }

      try {
        await fetchBusinesses(true);
        await fetchMe();
      } catch (err) {
        console.warn('Background business refresh error:', err);
      }

      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1000);
    } catch (err: any) {
      const status = err.response?.status;
      const code = err.response?.data?.error?.code;
      if (code === 'ALREADY_MEMBER' || status === 409) {
        toast.success('You are already a member of this business!');
        await fetchBusinesses(true);
        await fetchMe();
        navigate('/dashboard', { replace: true });
        return;
      }
      toast.error(
        err.response?.data?.error?.message || 'Failed to accept invitation',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // 7. Handle Decline for Existing User
  const handleDeclineExisting = async () => {
    if (!tokenFromUrl) return;
    setIsSubmitting(true);
    try {
      await declineInvitation(tokenFromUrl);
      toast.success('Invitation declined');
      await fetchMe();
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to decline invitation',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // 8. Handle Accept by Invitation ID (from In-App Notifications / List)
  const handleAcceptByInvitationId = async (inv: any) => {
    setSubmittingInviteId(inv.id);
    setActionType('accept');
    try {
      const res = await acceptInvitation({ invitationId: inv.id });
      const bizId = res?.business?.id || inv.business?.id;
      if (bizId) {
        localStorage.setItem('activeBusinessId', bizId);
      }
      const bizName =
        res?.business?.businessName ||
        inv.business?.businessName ||
        'the business';
      toast.success(`Joined ${bizName}!`);
      setProcessedSuccess(bizName);

      if (bizId) {
        useBusinessStore.setState({
          activeBusiness: {
            id: bizId,
            businessName: bizName,
            myRole: (res as any)?.membership?.role || inv.role || 'viewer',
          } as any,
          isLoading: false,
        });
      }

      try {
        await fetchBusinesses(true);
        await fetchMe();
      } catch (err) {
        console.warn('Background business refresh error:', err);
      }

      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1000);
    } catch (err: any) {
      const status = err.response?.status;
      const code = err.response?.data?.error?.code;
      if (code === 'ALREADY_MEMBER' || status === 409) {
        toast.success('You are already a member of this business!');
        await fetchBusinesses(true);
        await fetchMe();
        navigate('/dashboard', { replace: true });
        return;
      }
      toast.error(
        err.response?.data?.error?.message || 'Failed to accept invitation',
      );
    } finally {
      setSubmittingInviteId(null);
      setActionType(null);
    }
  };

  // 9. Handle Decline by Invitation ID (from In-App Notifications / List)
  const handleDeclineByInvitationId = async (invitationId: string) => {
    setSubmittingInviteId(invitationId);
    setActionType('decline');
    try {
      await declineInvitation({ invitationId });
      toast.success('Invitation declined');
      await fetchMe();
    } catch (err: any) {
      toast.error(
        err.response?.data?.error?.message || 'Failed to decline invitation',
      );
    } finally {
      setSubmittingInviteId(null);
      setActionType(null);
    }
  };

  // ─── Global Success State (Applies to both token and in-app acceptance) ───
  if (processedSuccess) {
    return (
      <InvitationSuccessCard
        businessName={processedSuccess}
        onEnterDashboard={() => navigate('/dashboard', { replace: true })}
      />
    );
  }

  // ─── Flow A: Token Provided in URL ──────────────────────────────

  if (tokenFromUrl) {
    // 1. Loading Skeleton
    if (isValidating || isResolvingAuth) {
      return (
        <InvitationLoadingCard
          title='Validating your invitation...'
          subtitle='Checking security credentials and workspace access'
        />
      );
    }

    // 3. Invalid / Expired / Revoked / Ineligible State
    if (!inviteDetails?.valid) {
      let title = 'Invitation Invalid';
      let description =
        'This invitation link is not valid or has already been used.';

      const targetBiz =
        inviteDetails?.business?.businessName ||
        (inviteDetails as (ValidateInviteResponse & { businessName?: string }) | null)
          ?.businessName;

      if (inviteDetails?.reason === 'already_member') {
        title = 'Already a Team Member';
        description = targetBiz
          ? `You are already an active team member of ${targetBiz}. You already have full access to this workspace.`
          : 'You are already an active member of this business workspace.';
      } else if (inviteDetails?.reason === 'account_not_eligible') {
        title = 'Account Not Eligible';
        description =
          "This account cannot join this business. Team members can belong to only one business owner's organization. Please contact the person who invited you.";
      } else if (inviteDetails?.reason === 'expired') {
        title = 'Invitation Expired';
        description =
          'This team invitation has expired (links are valid for 7 days). Please contact the business owner to resend your invitation.';
      } else if (inviteDetails?.reason === 'revoked') {
        title = 'Invitation Revoked';
        description =
          'This invitation was revoked by the business administrator. If you believe this is an error, please reach out to the business owner.';
      } else if (inviteDetails?.reason === 'already_used') {
        if (isAuthenticated) {
          title = 'Invitation Already Accepted';
          description = targetBiz
            ? `You have already accepted this invitation to join ${targetBiz}. Go to your dashboard to access your workspace.`
            : 'This invitation has already been accepted. You can return to your dashboard to access your workspace.';
        } else {
          title = 'Invitation Already Used';
          description = targetBiz
            ? `This invitation to join ${targetBiz} has already been accepted. Sign in to your account using your email and password.`
            : 'This invitation has already been accepted. You can sign in using your email and password.';
        }
      }

      return (
        <InvitationInvalidCard
          title={title}
          description={description}
          isAuthenticated={isAuthenticated}
        />
      );
    }

    // 4. Valid Invitation Flows
    const roleInfo = getRoleInfo(inviteDetails.role);

    // Sub-case A: Existing User Account Flow
    if (inviteDetails.accountExists) {
      // Branch 1: Logged in as the matching user
      const isEmailMatch =
        isAuthenticated &&
        user?.email &&
        inviteDetails.email &&
        user.email.toLowerCase().trim() ===
          inviteDetails.email.toLowerCase().trim();

      if (isEmailMatch) {
        const isFreeAgent =
          businesses.length === 0 && user?.isOwnerAccount !== false;

        return (
          <InvitationAcceptExistingCard
            businessName={inviteDetails.business?.businessName}
            roleInfo={roleInfo}
            isFreeAgent={isFreeAgent}
            userEmail={user?.email}
            isSubmitting={isSubmitting}
            onAccept={handleAcceptExisting}
            onDecline={handleDeclineExisting}
          />
        );
      }

      // Branch 2: Logged in, but with a DIFFERENT email
      if (isAuthenticated && !isEmailMatch) {
        return (
          <InvitationAccountMismatchCard
            signedInEmail={user?.email}
            inviteEmail={inviteDetails.email}
            onSignOut={() => logout()}
          />
        );
      }

      // Branch 3: Logged Out — Inline Sign-In Card
      return (
        <InvitationInlineLoginCard
          businessName={inviteDetails.business?.businessName}
          inviteEmail={inviteDetails.email}
          roleInfo={roleInfo}
          loginError={loginError}
          loginPassword={loginPassword}
          showLoginPassword={showLoginPassword}
          isLoggingIn={isLoggingIn}
          onLoginPasswordChange={setLoginPassword}
          onToggleShowLoginPassword={() =>
            setShowLoginPassword(!showLoginPassword)
          }
          onSubmit={handleInlineLogin}
        />
      );
    }

    // Sub-case B: Brand-New User Onboarding Form
    return (
      <InvitationOnboardingCard
        businessName={inviteDetails.business?.businessName}
        inviteEmail={inviteDetails.email}
        fullName={fullName}
        roleInfo={roleInfo}
        password={password}
        confirmPassword={confirmPassword}
        showPassword={showPassword}
        showConfirm={showConfirm}
        rules={rules}
        allRulesMet={allRulesMet}
        isSubmitting={isSubmitting}
        onPasswordChange={setPassword}
        onConfirmPasswordChange={setConfirmPassword}
        onToggleShowPassword={() => setShowPassword(!showPassword)}
        onToggleShowConfirm={() => setShowConfirm(!showConfirm)}
        onSubmit={handleOnboardingSubmit}
      />
    );
  }

  // ─── Flow B: No Token in URL (Direct Visit) ─────────────────────

  if (!isAuthenticated) {
    return <InvitationUnauthenticatedCard />;
  }

  // Loading state for authenticated user
  if (isTeamStoreLoading && myInvitations.length === 0) {
    return (
      <InvitationLoadingCard
        title='Loading invitations...'
        subtitle='Fetching your pending team invitations'
      />
    );
  }

  // Empty state for authenticated user
  if (myInvitations.length === 0) {
    return <InvitationEmptyInboxCard />;
  }

  const isFreeAgent =
    businesses.length === 0 && user?.isOwnerAccount !== false;

  // Authenticated user listing pending invitations with full action cards
  return (
    <InvitationInboxView
      invitations={myInvitations}
      userEmail={user?.email}
      isFreeAgent={isFreeAgent}
      submittingInviteId={submittingInviteId}
      actionType={actionType}
      isSubmitting={isSubmitting}
      onAcceptInvitation={handleAcceptByInvitationId}
      onDeclineInvitation={handleDeclineByInvitationId}
    />
  );
}
