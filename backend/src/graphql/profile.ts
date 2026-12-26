export type ProfileInput = {
  name: string;
  headline: string;
  bio: string;
  location: string;
  skills: string[];
  education: string;
  experience: string;
  researchInterests: string[];
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  portfolioUrl?: string | null;
  openToCollaboration: boolean;
};

function cleanText(
  value: string,
  maxLength: number,
  field: string,
): string {
  const result = value.trim();

  if (result.length > maxLength) {
    throw new Error(
      `${field} must not exceed ${maxLength} characters.`,
    );
  }

  return result;
}

function cleanList(
  values: string[],
  field: string,
): string[] {
  if (values.length > 30) {
    throw new Error(`${field} allows at most 30 entries.`);
  }

  return [...new Set(
    values
      .map((value) => cleanText(value, 80, field))
      .filter(Boolean),
  )];
}

function cleanUrl(
  value?: string | null,
): string | null {
  const text = value?.trim();

  if (!text) return null;

  if (text.length > 2048) {
    throw new Error('URL is too long.');
  }

  let url: URL;

  try {
    url = new URL(text);
  } catch {
    throw new Error('Please enter a valid URL.');
  }

  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password
  ) {
    throw new Error('Only valid HTTP or HTTPS links are allowed.');
  }

  return url.toString();
}

export function normalizeProfile(input: ProfileInput) {
  const name = cleanText(input.name, 100, 'Name');

  if (name.length < 2) {
    throw new Error('Name must contain at least 2 characters.');
  }

  return {
    name,
    data: {
      headline: cleanText(input.headline, 160, 'Headline'),
      bio: cleanText(input.bio, 2000, 'Biography'),
      location: cleanText(input.location, 120, 'Location'),
      skills: cleanList(input.skills, 'Skills'),
      education: cleanText(input.education, 1000, 'Education'),
      experience: cleanText(input.experience, 2000, 'Experience'),
      research_interests: cleanList(
        input.researchInterests,
        'Research interests',
      ),
      github_url: cleanUrl(input.githubUrl),
      linkedin_url: cleanUrl(input.linkedinUrl),
      portfolio_url: cleanUrl(input.portfolioUrl),
      open_to_collaboration: input.openToCollaboration,
    },
  };
}

type ProfileRecord =
  ReturnType<typeof normalizeProfile>['data'];

export function mapProfile(
  user: { id: string; name: string },
  profile: ProfileRecord | null,
) {
  return {
    userId: user.id,
    name: user.name,
    headline: profile?.headline ?? '',
    bio: profile?.bio ?? '',
    location: profile?.location ?? '',
    skills: profile?.skills ?? [],
    education: profile?.education ?? '',
    experience: profile?.experience ?? '',
    researchInterests: profile?.research_interests ?? [],
    githubUrl: profile?.github_url ?? null,
    linkedinUrl: profile?.linkedin_url ?? null,
    portfolioUrl: profile?.portfolio_url ?? null,
    openToCollaboration:
      profile?.open_to_collaboration ?? false,
  };
}
