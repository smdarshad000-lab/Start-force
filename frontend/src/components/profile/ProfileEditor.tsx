import { useState, type FormEvent } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';

import { useAuth } from '../../context/AuthContext';

const PROFILE_FIELDS = gql`
  fragment ProfileFields on UserProfile {
    userId
    name
    headline
    bio
    location
    skills
    education
    experience
    researchInterests
    githubUrl
    linkedinUrl
    portfolioUrl
    openToCollaboration
  }
`;

const MY_PROFILE = gql`
  query MyProfile {
    myProfile {
      ...ProfileFields
    }
  }
  ${PROFILE_FIELDS}
`;

const UPDATE_PROFILE = gql`
  mutation UpdateProfile($input: UpdateProfileInput!) {
    updateProfile(input: $input) {
      ...ProfileFields
    }
  }
  ${PROFILE_FIELDS}
`;

type Profile = {
  userId: string;
  name: string;
  headline: string;
  bio: string;
  location: string;
  skills: string[];
  education: string;
  experience: string;
  researchInterests: string[];
  githubUrl: string | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  openToCollaboration: boolean;
};

type ProfileInput = Omit<Profile, 'userId'>;

type ProfileForm = Omit<
  ProfileInput,
  'skills' | 'researchInterests' |
  'githubUrl' | 'linkedinUrl' | 'portfolioUrl'
> & {
  skills: string;
  researchInterests: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
};

type TextField = Exclude<
  keyof ProfileForm,
  'openToCollaboration'
>;

const fields: {
  key: TextField;
  label: string;
  placeholder: string;
  maxLength: number;
  multiline?: boolean;
  url?: boolean;
}[] = [
  {
    key: 'name',
    label: 'Full name',
    placeholder: 'Your full name',
    maxLength: 100,
  },
  {
    key: 'headline',
    label: 'Professional headline',
    placeholder: 'Student, developer or researcher',
    maxLength: 160,
  },
  {
    key: 'bio',
    label: 'Biography',
    placeholder: 'Tell us about yourself',
    maxLength: 2000,
    multiline: true,
  },
  {
    key: 'location',
    label: 'Location',
    placeholder: 'City, country',
    maxLength: 120,
  },
  {
    key: 'skills',
    label: 'Skills',
    placeholder: 'React, Python, PostgreSQL',
    maxLength: 2500,
  },
  {
    key: 'education',
    label: 'Education',
    placeholder: 'University and qualifications',
    maxLength: 1000,
    multiline: true,
  },
  {
    key: 'experience',
    label: 'Experience',
    placeholder: 'Professional and project experience',
    maxLength: 2000,
    multiline: true,
  },
  {
    key: 'researchInterests',
    label: 'Research interests',
    placeholder: 'AI, robotics, healthcare',
    maxLength: 2500,
  },
  {
    key: 'githubUrl',
    label: 'GitHub',
    placeholder: 'https://github.com/username',
    maxLength: 2048,
    url: true,
  },
  {
    key: 'linkedinUrl',
    label: 'LinkedIn',
    placeholder: 'https://linkedin.com/in/username',
    maxLength: 2048,
    url: true,
  },
  {
    key: 'portfolioUrl',
    label: 'Portfolio website',
    placeholder: 'https://yourwebsite.com',
    maxLength: 2048,
    url: true,
  },
];

function toForm(profile: Profile): ProfileForm {
  return {
    name: profile.name,
    headline: profile.headline,
    bio: profile.bio,
    location: profile.location,
    skills: profile.skills.join(', '),
    education: profile.education,
    experience: profile.experience,
    researchInterests: profile.researchInterests.join(', '),
    githubUrl: profile.githubUrl ?? '',
    linkedinUrl: profile.linkedinUrl ?? '',
    portfolioUrl: profile.portfolioUrl ?? '',
    openToCollaboration: profile.openToCollaboration,
  };
}

function splitList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function safeHref(value: string): string | undefined {
  try {
    const url = new URL(value);

    if (
      ['http:', 'https:'].includes(url.protocol) &&
      !url.username &&
      !url.password
    ) {
      return url.toString();
    }
  } catch {
    return undefined;
  }

  return undefined;
}

const inputClass =
  'w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

export function ProfileEditor({
  userId,
}: {
  userId: string;
}) {
  const { refreshUser } = useAuth();

  const [draft, setDraft] =
    useState<ProfileForm | null>(null);

  const [message, setMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const { data, loading, error, refetch } =
    useQuery<{ myProfile: Profile | null }>(
      MY_PROFILE,
      {
        fetchPolicy: 'network-only',
      },
    );

  const [updateProfile, { loading: saving }] =
    useMutation<
      { updateProfile: Profile },
      { input: ProfileInput }
    >(UPDATE_PROFILE, {
      update(cache, result) {
        const saved = result.data?.updateProfile;

        if (saved?.userId === userId) {
          cache.writeQuery({
            query: MY_PROFILE,
            data: {
              myProfile: saved,
            },
          });
        }
      },
    });

  const profile = data?.myProfile;

  function changeField(key: TextField, value: string) {
    setDraft((previous) =>
      previous
        ? { ...previous, [key]: value }
        : previous,
    );
  }

  async function handleSave(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!draft || saving) return;

    setSaveError('');
    setMessage('');

    const input: ProfileInput = {
      ...draft,
      skills: splitList(draft.skills),
      researchInterests: splitList(draft.researchInterests),
      githubUrl: draft.githubUrl.trim() || null,
      linkedinUrl: draft.linkedinUrl.trim() || null,
      portfolioUrl: draft.portfolioUrl.trim() || null,
    };

    try {
      const result = await updateProfile({
        variables: { input },
      });

      const saved = result.data?.updateProfile;

      if (!saved || saved.userId !== userId) {
        throw new Error('Unable to confirm profile update.');
      }

      setDraft(null);
      setMessage('Profile updated successfully.');

      if (saved.name !== profile?.name) {
        await refreshUser();
      }
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Unable to save your profile.',
      );
    }
  }

  return (
    <section className="min-w-0 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-600">
        About You
      </p>

      <h2 className="mt-3 text-2xl font-bold text-slate-950">
        Your innovation profile
      </h2>

      {loading ? (
        <p className="mt-4 text-sm text-slate-500">
          Loading profile...
        </p>
      ) : error || !profile || profile.userId !== userId ? (
        <div className="mt-4">
          <p role="alert" className="text-sm text-red-600">
            Unable to load your profile.
          </p>

          <button
            type="button"
            onClick={() => {
              void refetch().catch(() => {});
            }}
            className="mt-3 text-sm font-semibold text-emerald-700"
          >
            Try again
          </button>
        </div>
      ) : draft ? (
        <form
          onSubmit={handleSave}
          className="mt-6 space-y-5"
        >
          {fields.map((field) => (
            <div key={field.key}>
              <label
                htmlFor={`profile-${field.key}`}
                className="mb-2 block text-sm font-semibold text-slate-900"
              >
                {field.label}
              </label>

              {field.multiline ? (
                <textarea
                  id={`profile-${field.key}`}
                  value={draft[field.key]}
                  onChange={(event) =>
                    changeField(field.key, event.target.value)
                  }
                  placeholder={field.placeholder}
                  maxLength={field.maxLength}
                  rows={4}
                  disabled={saving}
                  className={inputClass}
                />
              ) : (
                <input
                  id={`profile-${field.key}`}
                  type={field.url ? 'url' : 'text'}
                  value={draft[field.key]}
                  onChange={(event) =>
                    changeField(field.key, event.target.value)
                  }
                  placeholder={field.placeholder}
                  maxLength={field.maxLength}
                  required={field.key === 'name'}
                  minLength={field.key === 'name' ? 2 : undefined}
                  disabled={saving}
                  className={inputClass}
                />
              )}

              {(field.key === 'skills' ||
                field.key === 'researchInterests') && (
                <p className="mt-1 text-xs text-slate-500">
                  Separate entries using commas.
                </p>
              )}
            </div>
          ))}

          <label className="flex items-center gap-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={draft.openToCollaboration}
              disabled={saving}
              onChange={(event) => {
                const checked = event.target.checked;

                setDraft((previous) =>
                  previous
                    ? {
                        ...previous,
                        openToCollaboration: checked,
                      }
                    : previous,
                );
              }}
              className="h-4 w-4 accent-emerald-600"
            />

            Open to collaboration
          </label>

          {saveError && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
            >
              {saveError}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setDraft(null);
                setSaveError('');
              }}
              className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-6 space-y-5">
          {fields
            .filter((field) => field.key !== 'name')
            .map((field) => {
              const value = toForm(profile)[field.key];
              const href = field.url
                ? safeHref(value)
                : undefined;

              return (
                <div key={field.key}>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {field.label}
                  </p>

                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block break-all text-sm font-medium text-emerald-700 hover:underline"
                    >
                      {value}
                    </a>
                  ) : (
                    <p className="mt-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-6 text-slate-700">
                      {value || 'Not added yet'}
                    </p>
                  )}
                </div>
              );
            })}

          <p className="text-sm font-medium text-emerald-700">
            {profile.openToCollaboration
              ? 'Open to collaboration'
              : 'Not currently available for collaboration'}
          </p>

          {message && (
            <p
              role="status"
              className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700"
            >
              {message}
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              setDraft(toForm(profile));
              setMessage('');
              setSaveError('');
            }}
            className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"
          >
            Edit Profile
          </button>
        </div>
      )}
    </section>
  );
}
