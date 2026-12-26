import { useState, type FormEvent } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';

const PROFILE_FIELDS = gql`
  fragment AcademicProfileFields on ProfessorProfile {
    userId
    institution
    department
    designation
    expertise
    bio
    orcidId
    verified
  }
`;

const MY_PROFESSOR_PROFILE = gql`
  query MyProfessorProfile {
    myProfessorProfile {
      ...AcademicProfileFields
    }
  }
  ${PROFILE_FIELDS}
`;

const UPDATE_PROFESSOR_PROFILE = gql`
  mutation UpdateProfessorProfile(
    $input: UpdateProfessorProfileInput!
  ) {
    updateProfessorProfile(input: $input) {
      ...AcademicProfileFields
    }
  }
  ${PROFILE_FIELDS}
`;

type AcademicProfile = {
  userId: string;
  institution: string;
  department: string;
  designation: string;
  expertise: string[];
  bio: string | null;
  orcidId: string | null;
  verified: boolean;
};

type AcademicInput = Omit<
  AcademicProfile,
  'userId' | 'verified'
>;

type AcademicForm = {
  institution: string;
  department: string;
  designation: string;
  expertise: string;
  bio: string;
  orcidId: string;
};

const fields: {
  key: keyof AcademicForm;
  label: string;
  placeholder: string;
  maxLength: number;
  required?: boolean;
}[] = [
  {
    key: 'institution',
    label: 'Institution',
    placeholder: 'University or research institution',
    maxLength: 200,
    required: true,
  },
  {
    key: 'department',
    label: 'Department',
    placeholder: 'Computer Science',
    maxLength: 200,
    required: true,
  },
  {
    key: 'designation',
    label: 'Designation',
    placeholder: 'Assistant Professor',
    maxLength: 200,
    required: true,
  },
  {
    key: 'expertise',
    label: 'Areas of expertise',
    placeholder: 'AI, NLP, Machine Learning',
    maxLength: 3100,
    required: true,
  },
  {
    key: 'bio',
    label: 'Academic biography',
    placeholder: 'Academic background and research experience',
    maxLength: 3000,
  },
  {
    key: 'orcidId',
    label: 'ORCID ID',
    placeholder: '0000-0000-0000-0000',
    maxLength: 19,
  },
];

function toForm(profile: AcademicProfile): AcademicForm {
  return {
    institution: profile.institution,
    department: profile.department,
    designation: profile.designation,
    expertise: profile.expertise.join(', '),
    bio: profile.bio ?? '',
    orcidId: profile.orcidId ?? '',
  };
}

const inputClass =
  'w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

export function ProfessorProfileEditor({
  userId,
}: {
  userId: string;
}) {
  const [draft, setDraft] =
    useState<AcademicForm | null>(null);

  const [message, setMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const { data, loading, error, refetch } =
    useQuery<{
      myProfessorProfile: AcademicProfile | null;
    }>(MY_PROFESSOR_PROFILE, {
      fetchPolicy: 'network-only',
    });

  const [updateProfile, { loading: saving }] =
    useMutation<
      { updateProfessorProfile: AcademicProfile },
      { input: AcademicInput }
    >(UPDATE_PROFESSOR_PROFILE, {
      update(cache, result) {
        const saved =
          result.data?.updateProfessorProfile;

        if (saved?.userId === userId) {
          cache.writeQuery({
            query: MY_PROFESSOR_PROFILE,
            data: {
              myProfessorProfile: saved,
            },
          });
        }
      },
    });

  const profile = data?.myProfessorProfile;

  function changeField(
    key: keyof AcademicForm,
    value: string,
  ) {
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

    const input: AcademicInput = {
      institution: draft.institution.trim(),
      department: draft.department.trim(),
      designation: draft.designation.trim(),
      expertise: draft.expertise
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      bio: draft.bio.trim() || null,
      orcidId: draft.orcidId.trim().toUpperCase() || null,
    };

    try {
      const result = await updateProfile({
        variables: { input },
      });

      const saved =
        result.data?.updateProfessorProfile;

      if (!saved || saved.userId !== userId) {
        throw new Error(
          'Unable to confirm academic profile update.',
        );
      }

      setDraft(null);
      setMessage('Academic profile saved successfully.');
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Unable to save academic profile.',
      );
    }
  }

  return (
    <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

      <p className="text-sm font-semibold uppercase tracking-wider text-emerald-600">
        Professor Workspace
      </p>

      <h2 className="mt-3 text-2xl font-bold text-slate-950">
        Academic Profile
      </h2>

      {loading ? (
        <p className="mt-4 text-sm text-slate-500">
          Loading academic profile...
        </p>
      ) : error || !profile || profile.userId !== userId ? (
        <div className="mt-4">
          <p role="alert" className="text-sm text-red-600">
            Unable to load academic profile.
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
      ) : (
        <>
          <div
            className={
              profile.verified
                ? 'mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700'
                : 'mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800'
            }
          >
            {profile.verified
              ? 'Verified professor'
              : 'Not verified - academic verification required.'}
          </div>

          {draft ? (
            <form
              onSubmit={handleSave}
              className="mt-6 space-y-5"
            >
              {fields.map((field) => (
                <div key={field.key}>
                  <label
                    htmlFor={`academic-${field.key}`}
                    className="mb-2 block text-sm font-semibold text-slate-900"
                  >
                    {field.label}
                  </label>

                  {field.key === 'bio' ? (
                    <textarea
                      id={`academic-${field.key}`}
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
                      id={`academic-${field.key}`}
                      value={draft[field.key]}
                      onChange={(event) =>
                        changeField(field.key, event.target.value)
                      }
                      placeholder={field.placeholder}
                      maxLength={field.maxLength}
                      required={field.required}
                      disabled={saving}
                      className={inputClass}
                    />
                  )}

                  {field.key === 'expertise' && (
                    <p className="mt-1 text-xs text-slate-500">
                      Separate expertise entries using commas.
                    </p>
                  )}
                </div>
              ))}

              {profile.verified && (
                <p className="text-sm text-amber-700">
                  Saving academic details requires verification again.
                </p>
              )}

              {saveError && (
                <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {saveError}
                </p>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Academic Profile'}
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
              {fields.map((field) => (
                <div key={field.key}>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {field.label}
                  </p>

                  <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                    {toForm(profile)[field.key] || 'Not added yet'}
                  </p>
                </div>
              ))}

              {message && (
                <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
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
                className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold hover:bg-slate-50"
              >
                Edit Academic Profile
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
