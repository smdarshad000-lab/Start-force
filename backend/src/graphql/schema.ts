import type {
  pool,
  prisma,
} from '../database.js';

import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../auth/service.js';

type DatabasePool = typeof pool;

type DatabaseQueryClient = Pick<
  DatabasePool,
  'query'
>;

type GraphQLContext = {
  pool: DatabasePool;
  prisma: typeof prisma;
  sessionToken?: string;
  setSessionCookie?: (token: string) => void;
  clearSessionCookie?: () => void;
};

type IdeaStage =
  | 'Research'
  | 'Prototype'
  | 'MVP'
  | 'Startup';

type ResearchInput = {
  type: string;
  title: string;
  url?: string | null;
  source?: string | null;
  year?: number | null;
  relevance: string;
};

type CollaborationNeedInput = {
  id?: string;
  role: string;
  responsibilities: string;
  skills: string;
  openings: string;
  collaborationType: string;
};

type ResourceNeedInput = {
  id?: string;
  type: string;
  description: string;
};

type FundingInput = {
  needsFunding: string;
  amount: string;
  type: string;
  purpose: string;
  resources: ResourceNeedInput[];
};

type SaveDraftInput = {
  ideaId?: string | null;
  visibility?: 'Public' | 'Limited' | 'Private';
  title: string;
  description: string;
  category: string;
  stage: IdeaStage;

  problemStatement: string;
  targetUsers: string;
  currentSolution: string;
  problemEvidence: string;

  solutionDescription: string;
  howItWorks: string;
  uniqueValue: string;

  technologyApproach: string;
  technologyDomain: string;
  technologyReadiness: string;
  requiredTechnology: string;
  existingImplementation: string;

  validationMethod: string;
  validationAudience: string;
  validationSampleSize: string;
  validationFindings: string;
  validationEvidence: string;

  research: ResearchInput[];

  collaborationNeeds: CollaborationNeedInput[];

  funding: FundingInput;

  currentStep: number;
};

function formatDate(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString();
  }

  return String(value);
}

function validateStep(value: number): number {
  if (
    !Number.isInteger(value) ||
    value < 1 ||
    value > 5
  ) {
    return 1;
  }

  return value;
}

function normaliseFunding(
  funding: FundingInput | null | undefined,
) {
  return {
    needsFunding:
      funding?.needsFunding ?? '',

    amount:
      funding?.amount ?? '',

    type:
      funding?.type ?? '',

    purpose:
      funding?.purpose ?? '',

    resources:
      Array.isArray(
        funding?.resources,
      )
        ? funding!.resources.map(
            (resource) => ({
              id:
                resource.id ??
                crypto.randomUUID(),
              type:
                resource.type ?? '',
              description:
                resource.description ??
                '',
            }),
          )
        : [],
  };
}

async function getIdeaById(
  database: DatabaseQueryClient,
  ideaId: string,
) {
  const result = await database.query(
    `
      SELECT
        id,
        owner_id AS "ownerId",
        status,
        visibility,
        current_step AS "currentStep",

        title,
        description,
        category,
        stage,

        problem_statement AS "problemStatement",
        target_users AS "targetUsers",
        current_solution AS "currentSolution",
        problem_evidence AS "problemEvidence",

        solution_description AS "solutionDescription",
        how_it_works AS "howItWorks",
        unique_value AS "uniqueValue",

        technology_approach AS "technologyApproach",
        technology_domain AS "technologyDomain",
        technology_readiness AS "technologyReadiness",
        required_technology AS "requiredTechnology",
        existing_implementation AS "existingImplementation",

        validation_method AS "validationMethod",
        validation_audience AS "validationAudience",
        validation_sample_size AS "validationSampleSize",
        validation_findings AS "validationFindings",
        validation_evidence AS "validationEvidence",

        collaboration_needs AS "collaborationNeeds",
        funding,

        created_at AS "createdAt",
        updated_at AS "updatedAt"

      FROM ideas
      WHERE id = $1
      LIMIT 1
    `,
    [ideaId],
  );

  return result.rows[0] ?? null;
}

export const typeDefs = `

  enum IdeaStage {
    Research
    Prototype
    MVP
    Startup
  }

  enum IdeaStatus {
    DRAFT
    PUBLISHED
    ARCHIVED
  }

  enum Visibility {
    Public
    Limited
    Private
  }

  type HealthStatus {
    status: String!
    service: String!
    timestamp: String!
  }

  type DatabaseStatus {
    connected: Boolean!
    usersCount: Int!
    ideasCount: Int!
  }

  type User {
    id: ID!
    name: String!
    email: String!
    createdAt: String!
    updatedAt: String!
  }

  type AuthPayload {
    user: User!
  }

  type ResearchItem {
    id: ID!
    type: String!
    title: String!
    url: String
    source: String
    year: Int
    relevance: String!
  }

  type ResourceNeed {
    id: ID!
    type: String!
    description: String!
  }

  type FundingData {
    needsFunding: String!
    amount: String!
    type: String!
    purpose: String!
    resources: [ResourceNeed!]!
  }

  type CollaborationNeed {
    id: ID!
    role: String!
    responsibilities: String!
    skills: String!
    openings: String!
    collaborationType: String!
  }

  type Idea {
    id: ID!
    ownerId: ID!
    status: IdeaStatus!
    visibility: Visibility!
    currentStep: Int!

    title: String!
    description: String!
    category: String!
    stage: IdeaStage!

    problemStatement: String!
    targetUsers: String!
    currentSolution: String!
    problemEvidence: String!

    solutionDescription: String!
    howItWorks: String!
    uniqueValue: String!

    technologyApproach: String!
    technologyDomain: String!
    technologyReadiness: String!
    requiredTechnology: String!
    existingImplementation: String!

    validationMethod: String!
    validationAudience: String!
    validationSampleSize: String!
    validationFindings: String!
    validationEvidence: String!

    research: [ResearchItem!]!
    collaborationNeeds: [CollaborationNeed!]!
    funding: FundingData!

    createdAt: String!
    updatedAt: String!
  }

  input RegisterInput {
    name: String!
    email: String!
    password: String!
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input ResearchItemInput {
    type: String!
    title: String!
    url: String
    source: String
    year: Int
    relevance: String!
  }

  input CollaborationNeedInput {
    id: ID
    role: String!
    responsibilities: String!
    skills: String!
    openings: String!
    collaborationType: String!
  }

  input ResourceNeedInput {
    id: ID
    type: String!
    description: String!
  }

  input FundingInput {
    needsFunding: String!
    amount: String!
    type: String!
    purpose: String!
    resources: [ResourceNeedInput!]!
  }

  input SaveDraftInput {
    ideaId: ID
    visibility: Visibility

    title: String!
    description: String!
    category: String!
    stage: IdeaStage!

    problemStatement: String!
    targetUsers: String!
    currentSolution: String!
    problemEvidence: String!

    solutionDescription: String!
    howItWorks: String!
    uniqueValue: String!

    technologyApproach: String!
    technologyDomain: String!
    technologyReadiness: String!
    requiredTechnology: String!
    existingImplementation: String!

    validationMethod: String!
    validationAudience: String!
    validationSampleSize: String!
    validationFindings: String!
    validationEvidence: String!

    research: [ResearchItemInput!]!

    collaborationNeeds: [CollaborationNeedInput!]!

    funding: FundingInput!

    currentStep: Int!
  }

  enum IdeaAccessStatus {
    PENDING
    APPROVED
    REJECTED
  }

  type IdeaAccess {
    id: ID!
    ideaId: ID!
    userId: ID!
    status: IdeaAccessStatus!
    createdAt: String!
    updatedAt: String!
  }

  type Query {
    health: HealthStatus!
    databaseStatus: DatabaseStatus!
    currentUser: User
    myDraft: Idea
    myIdeas: [Idea!]!
    archivedIdeas: [Idea!]!
    users: [User!]!
    ideas: [Idea!]!
    idea(id: ID!): Idea
    myIdeaAccessRequests(ideaId: ID): [IdeaAccess!]!
    myIdeaAccessStatus(ideaId: ID!): IdeaAccess
  }

  type Mutation {
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
    logout: Boolean!
    saveDraft(input: SaveDraftInput!): Idea!
    archiveIdea(id: ID!): Boolean!
    restoreIdea(id: ID!): Boolean!
    publishIdea(id: ID!, visibility: Visibility!): Boolean!
    requestIdeaAccess(ideaId: ID!): IdeaAccess!
    approveIdeaAccess(accessId: ID!): Boolean!
    rejectIdeaAccess(accessId: ID!): Boolean!
  }
`;

export const resolvers = {
  Query: {
    health: () => ({
      status: 'ok',
      service: 'start-force-api',
      timestamp:
        new Date().toISOString(),
    }),

    
databaseStatus: async (
  _parent: unknown,
  _args: unknown,
  context: GraphQLContext,
) => {
  const [usersCount, ideasCount] =
    await Promise.all([
      context.prisma.users.count(),
      context.prisma.ideas.count(),
    ]);

  return {
    connected: true,
    usersCount,
    ideasCount,
  };
},


    currentUser: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      return getCurrentUser(
        context.pool,
        context.sessionToken,
      );
    },

    /**
     * @resolver Query.myDraft
     *
     * @description
     * Retrieves the most recently updated draft belonging
     * to the authenticated user.
     *
     * @database PostgreSQL / ideas
     * @orm Prisma
     * @consumer Build.tsx
     *
     * @security
     * Only the owner can retrieve their draft.
     * Anonymous requests return null.
     *
     * @remarks
     * Great ideas start as drafts.
     * Even billion-dollar startups had a version zero.
     */
    myDraft: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      // Step 1: Validate the current session.
      const currentUser = await getCurrentUser(
        context.pool,
        context.sessionToken,
      );

      // Step 2: Anonymous users cannot retrieve private drafts.
      if (!currentUser) {
        return null;
      }

      // Step 3: Find the user's most recently updated draft.
      const record = await context.prisma.ideas.findFirst({
        where: {
          owner_id: currentUser.id,
          status: 'DRAFT',
        },
        orderBy: {
          updated_at: 'desc',
        },
      });

      // Step 4: Return null if no draft exists.
      if (!record) {
        return null;
      }

      // Step 5: Preserve GraphQL's camelCase field names.
      return {
        ...record,
        ownerId: record.owner_id,
        currentStep: record.current_step,

        problemStatement: record.problem_statement,
        targetUsers: record.target_users,
        currentSolution: record.current_solution,
        problemEvidence: record.problem_evidence,

        solutionDescription: record.solution_description,
        howItWorks: record.how_it_works,
        uniqueValue: record.unique_value,

        technologyApproach: record.technology_approach,
        technologyDomain: record.technology_domain,
        technologyReadiness: record.technology_readiness,
        requiredTechnology: record.required_technology,
        existingImplementation: record.existing_implementation,

        validationMethod: record.validation_method,
        validationAudience: record.validation_audience,
        validationSampleSize: record.validation_sample_size,
        validationFindings: record.validation_findings,
        validationEvidence: record.validation_evidence,

        collaborationNeeds: record.collaboration_needs,
        funding: record.funding,

        createdAt: record.created_at,
        updatedAt: record.updated_at,
      };
    },
    /**
     * @resolver Query.myIdeas
     *
     * @description
     * Retrieves every startup idea owned by the authenticated user.
     *
     * @database PostgreSQL
     * @orm Prisma
     * @consumer Profile.tsx, MyIdeas.tsx, Build.tsx
     *
     * @security
     * Ownership is enforced directly in the database query.
     * Anonymous requests return an empty list.
     *
     * @remarks
     * Your ideas, your rules. The database agrees.
     */
    myIdeas: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      // Step 1: Validate the current session.
      // A cookie is evidence, not proof, until the server checks it.
      const currentUser = await getCurrentUser(
        context.pool,
        context.sessionToken,
      );

      // Step 2: Never expose personal ideas to anonymous visitors.
      if (!currentUser) {
        return [];
      }

      // Step 3: Retrieve only records belonging to this account.
      // Prisma handles the query; PostgreSQL stores the truth.
      const records = await context.prisma.ideas.findMany({
        where: {
          owner_id: currentUser.id,
        },
        orderBy: {
          updated_at: 'desc',
        },
      });

      // Step 4: Preserve the existing GraphQL field names.
      // Database columns use snake_case; GraphQL uses camelCase.
      return records.map((idea) => ({
        id: idea.id,
        ownerId: idea.owner_id,
        status: idea.status,
        visibility: idea.visibility,
        currentStep: idea.current_step,

        title: idea.title,
        description: idea.description,
        category: idea.category,
        stage: idea.stage,

        problemStatement: idea.problem_statement,
        targetUsers: idea.target_users,
        currentSolution: idea.current_solution,
        problemEvidence: idea.problem_evidence,

        solutionDescription: idea.solution_description,
        howItWorks: idea.how_it_works,
        uniqueValue: idea.unique_value,

        technologyApproach: idea.technology_approach,
        technologyDomain: idea.technology_domain,
        technologyReadiness: idea.technology_readiness,
        requiredTechnology: idea.required_technology,
        existingImplementation: idea.existing_implementation,

        validationMethod: idea.validation_method,
        validationAudience: idea.validation_audience,
        validationSampleSize: idea.validation_sample_size,
        validationFindings: idea.validation_findings,
        validationEvidence: idea.validation_evidence,

        collaborationNeeds: idea.collaboration_needs,
        funding: idea.funding,

        createdAt: idea.created_at,
        updatedAt: idea.updated_at,
      }));
    },
    /**
     * @resolver Query.archivedIdeas
     *
     * @description
     * Retrieves archived startup ideas owned by the
     * authenticated user.
     *
     * @database PostgreSQL / ideas
     * @orm Prisma
     * @consumer MyIdeas.tsx
     *
     * @security
     * Only the owner can retrieve their archived ideas.
     * Anonymous requests return an empty list.
     *
     * @remarks
     * Archived does not mean forgotten.
     * Some ideas are simply waiting for their comeback.
     */
    archivedIdeas: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      // Step 1: Validate the current session.
      const currentUser = await getCurrentUser(
        context.pool,
        context.sessionToken,
      );

      // Step 2: No authenticated user means no personal archive.
      if (!currentUser) {
        return [];
      }

      // Step 3: Retrieve only archived ideas owned by this user.
      const records = await context.prisma.ideas.findMany({
        where: {
          owner_id: currentUser.id,
          status: 'ARCHIVED',
        },
        orderBy: {
          updated_at: 'desc',
        },
      });

      // Step 4: Convert database columns into GraphQL fields.
      return records.map((idea) => ({
        ...idea,
        ownerId: idea.owner_id,
        currentStep: idea.current_step,

        problemStatement: idea.problem_statement,
        targetUsers: idea.target_users,
        currentSolution: idea.current_solution,
        problemEvidence: idea.problem_evidence,

        solutionDescription: idea.solution_description,
        howItWorks: idea.how_it_works,
        uniqueValue: idea.unique_value,

        technologyApproach: idea.technology_approach,
        technologyDomain: idea.technology_domain,
        technologyReadiness: idea.technology_readiness,
        requiredTechnology: idea.required_technology,
        existingImplementation: idea.existing_implementation,

        validationMethod: idea.validation_method,
        validationAudience: idea.validation_audience,
        validationSampleSize: idea.validation_sample_size,
        validationFindings: idea.validation_findings,
        validationEvidence: idea.validation_evidence,

        collaborationNeeds: idea.collaboration_needs,
        funding: idea.funding,

        createdAt: idea.created_at,
        updatedAt: idea.updated_at,
      }));
    },
    users: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      const result =
        await context.pool.query(
          `
            SELECT
              id,
              name,
              email,
              created_at AS "createdAt",
              updated_at AS "updatedAt"
            FROM users
            ORDER BY created_at ASC
          `,
        );

      return result.rows;
    },

    
ideas: async (
  _parent: unknown,
  _args: unknown,
  context: GraphQLContext,
) => {
  const records = await context.prisma.ideas.findMany({
    where: {
      status: 'PUBLISHED',
      visibility: 'Public',
    },
    orderBy: {
      created_at: 'desc',
    },
  });

  return records.map((idea) => ({
    ...idea,
    ownerId: idea.owner_id,
    currentStep: idea.current_step,

    problemStatement: idea.problem_statement,
    targetUsers: idea.target_users,
    currentSolution: idea.current_solution,
    problemEvidence: idea.problem_evidence,

    solutionDescription: idea.solution_description,
    howItWorks: idea.how_it_works,
    uniqueValue: idea.unique_value,

    technologyApproach: idea.technology_approach,
    technologyDomain: idea.technology_domain,
    technologyReadiness: idea.technology_readiness,
    requiredTechnology: idea.required_technology,
    existingImplementation: idea.existing_implementation,

    validationMethod: idea.validation_method,
    validationAudience: idea.validation_audience,
    validationSampleSize: idea.validation_sample_size,
    validationFindings: idea.validation_findings,
    validationEvidence: idea.validation_evidence,

    collaborationNeeds: idea.collaboration_needs,

    createdAt: idea.created_at,
    updatedAt: idea.updated_at,
  }));
},


    /**
     * @resolver Query.idea
     *
     * @description
     * Retrieves a startup idea by ID with authorization.
     *
     * @database PostgreSQL
     * @orm Prisma
     *
     * @security
     * Public: Published ideas are visible to everyone.
     * Owner: Owners may access their own records.
     * Limited: Approved users may access Published/Limited ideas.
     *
     * @remarks
     * A login is not a backstage pass to everyone's ideas.
     */
    idea: async (
      _parent: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) => {
      // Step 1: Identify the current user.
      const currentUser = await getCurrentUser(
        context.pool,
        context.sessionToken,
      );

      // Step 2: Build authorization conditions.
      // Only records satisfying one condition may be retrieved.
      const record = await context.prisma.ideas.findFirst({
        where: {
          id: args.id,
          OR: [
            {
              status: 'PUBLISHED',
              visibility: 'Public',
            },
            ...(currentUser
              ? [
                  {
                    owner_id: currentUser.id,
                  },
                  {
                    status: 'PUBLISHED',
                    visibility: 'Limited',
                    idea_access: {
                      some: {
                        user_id: currentUser.id,
                        status: 'APPROVED',
                      },
                    },
                  },
                ]
              : []),
          ],
        },
      });

      // Step 3: Hide inaccessible or nonexistent records.
      if (!record) {
        return null;
      }

      // Step 4: Convert PostgreSQL names to GraphQL names.
      return {
        ...record,
        ownerId: record.owner_id,
        currentStep: record.current_step,

        problemStatement: record.problem_statement,
        targetUsers: record.target_users,
        currentSolution: record.current_solution,
        problemEvidence: record.problem_evidence,

        solutionDescription: record.solution_description,
        howItWorks: record.how_it_works,
        uniqueValue: record.unique_value,

        technologyApproach: record.technology_approach,
        technologyDomain: record.technology_domain,
        technologyReadiness: record.technology_readiness,
        requiredTechnology: record.required_technology,
        existingImplementation: record.existing_implementation,

        validationMethod: record.validation_method,
        validationAudience: record.validation_audience,
        validationSampleSize: record.validation_sample_size,
        validationFindings: record.validation_findings,
        validationEvidence: record.validation_evidence,

        collaborationNeeds: record.collaboration_needs,
        funding: record.funding,

        createdAt: record.created_at,
        updatedAt: record.updated_at,
      };
    },
    /**
     * @resolver Query.myIdeaAccessRequests
     *
     * @description
     * Returns access requests submitted for startup ideas
     * owned by the authenticated user.
     *
     * @database PostgreSQL / idea_access
     * @orm Prisma
     *
     * @security
     * Only requests for the owner's Published/Limited
     * ideas may be retrieved.
     *
     * @remarks
     * The idea owner decides who gets through the door.
     */
    myIdeaAccessRequests: async (
      _parent: unknown,
      args: { ideaId?: string | null },
      context: GraphQLContext,
    ) => {
      // Step 1: Validate the current session.
      const currentUser = await getCurrentUser(
        context.pool,
        context.sessionToken,
      );

      // Step 2: Anonymous visitors cannot view access requests.
      if (!currentUser) {
        return [];
      }

      // Step 3: Filter requests through the related idea.
      // This enforces ownership directly in PostgreSQL.
      const records = await context.prisma.idea_access.findMany({
        where: {
          ...(args.ideaId ? { idea_id: args.ideaId } : {}),
          ideas: {
            owner_id: currentUser.id,
            status: 'PUBLISHED',
            visibility: 'Limited',
          },
        },
        orderBy: {
          created_at: 'desc',
        },
      });

      // Step 4: Preserve GraphQL field naming conventions.
      return records.map((request) => ({
        id: request.id,
        ideaId: request.idea_id,
        userId: request.user_id,
        status: request.status,
        createdAt: request.created_at,
        updatedAt: request.updated_at,
      }));
    },

    /**
     * @resolver Query.myIdeaAccessStatus
     *
     * @description
     * Retrieves the current user's access-request status
     * for a specific startup idea.
     *
     * @database PostgreSQL / idea_access
     * @orm Prisma
     *
     * @security
     * Users can inspect only their own access requests.
     *
     * @remarks
     * You can check your application status.
     * You cannot check everyone else's.
     */
    myIdeaAccessStatus: async (
      _parent: unknown,
      args: { ideaId: string },
      context: GraphQLContext,
    ) => {
      // Step 1: Resolve the authenticated user.
      const currentUser = await getCurrentUser(
        context.pool,
        context.sessionToken,
      );

      if (!currentUser) {
        return null;
      }

      // Step 2: Retrieve the request for this user and idea.
      const record = await context.prisma.idea_access.findFirst({
        where: {
          idea_id: args.ideaId,
          user_id: currentUser.id,
        },
      });

      if (!record) {
        return null;
      }

      // Step 3: Return the GraphQL-compatible response.
      return {
        id: record.id,
        ideaId: record.idea_id,
        userId: record.user_id,
        status: record.status,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
      };
    },
  },
  Mutation: {
    register: async (
      _parent: unknown,
      args: {
        input: {
          name: string;
          email: string;
          password: string;
        };
      },
      context: GraphQLContext,
    ) => {
      const result =
        await registerUser(
          context.pool,
          args.input,
        );

      context.setSessionCookie?.(
        result.session.token,
      );

      return {
        user: result.user,
      };
    },

    login: async (
      _parent: unknown,
      args: {
        input: {
          email: string;
          password: string;
        };
      },
      context: GraphQLContext,
    ) => {
      const result =
        await loginUser(
          context.pool,
          args.input,
        );

      context.setSessionCookie?.(
        result.session.token,
      );

      return {
        user: result.user,
      };
    },

    logout: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      await logoutUser(
        context.pool,
        context.sessionToken,
      );

      context.clearSessionCookie?.();

      return true;
    },

    /**
     * @resolver Mutation.archiveIdea
     *
     * @description
     * Archives a startup idea owned by the authenticated user.
     *
     * @database PostgreSQL / ideas
     * @orm Prisma
     *
     * @security
     * The update requires matching owner_id and an idea
     * that is not already archived.
     *
     * @returns true when exactly one idea is archived.
     *
     * @remarks
     * Archiving is retirement, not deletion.
     * The idea may still have a comeback story.
     */
    archiveIdea: async (
      _parent: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) => {
      // Step 1: Validate the current user session.
      const currentUser = await getCurrentUser(
        context.pool,
        context.sessionToken,
      );

      if (!currentUser) {
        throw new Error(
          'You must be signed in to archive an idea.',
        );
      }

      // Step 2: Update only a non-archived idea owned by this user.
      // updateMany applies ownership and status checks atomically.
      const result = await context.prisma.ideas.updateMany({
        where: {
          id: args.id,
          owner_id: currentUser.id,
          status: {
            not: 'ARCHIVED',
          },
        },
        data: {
          status: 'ARCHIVED',
          updated_at: new Date(),
        },
      });

      // Step 3: Preserve the existing error behavior.
      if (result.count === 0) {
        throw new Error(
          'Idea not found or it has already been archived.',
        );
      }

      return true;
    },

    /**
     * @resolver Mutation.restoreIdea
     *
     * @description
     * Restores an archived startup idea to Draft status.
     *
     * @database PostgreSQL / ideas
     * @orm Prisma
     *
     * @security
     * Only the owner can restore an archived idea.
     *
     * @returns true when an archived idea is restored.
     *
     * @remarks
     * Every good idea deserves a second chance.
     */
    restoreIdea: async (
      _parent: unknown,
      args: { id: string },
      context: GraphQLContext,
    ) => {
      // Step 1: Validate the authenticated user.
      const currentUser = await getCurrentUser(
        context.pool,
        context.sessionToken,
      );

      if (!currentUser) {
        throw new Error(
          'You must be signed in to restore an idea.',
        );
      }

      // Step 2: Restore only an archived idea owned by this user.
      const result = await context.prisma.ideas.updateMany({
        where: {
          id: args.id,
          owner_id: currentUser.id,
          status: 'ARCHIVED',
        },
        data: {
          status: 'DRAFT',
          updated_at: new Date(),
        },
      });

      // Step 3: Report an invalid or unauthorized transition.
      if (result.count === 0) {
        throw new Error(
          'Archived idea not found or it is already active.',
        );
      }

      return true;
    },

    /**
     * @resolver Mutation.publishIdea
     *
     * @description
     * Publishes an owned startup idea using the selected
     * visibility setting.
     *
     * @database PostgreSQL / ideas
     * @orm Prisma
     *
     * @security
     * Archived ideas cannot be published directly.
     * Only the owner may publish an eligible idea.
     *
     * @returns true when publication succeeds.
     *
     * @remarks
     * Going public is exciting.
     * Accidentally publishing someone else's idea is not.
     */
    publishIdea: async (
      _parent: unknown,
      args: {
        id: string;
        visibility: 'Public' | 'Limited' | 'Private';
      },
      context: GraphQLContext,
    ) => {
      // Step 1: Validate the authenticated user.
      const currentUser = await getCurrentUser(
        context.pool,
        context.sessionToken,
      );

      if (!currentUser) {
        throw new Error(
          'You must be signed in to publish an idea.',
        );
      }

      // Step 2: Reject unexpected visibility values.
      // GraphQL validation should also enforce its enum.
      const allowedVisibility = [
        'Public',
        'Limited',
        'Private',
      ];

      if (!allowedVisibility.includes(args.visibility)) {
        throw new Error('Invalid idea visibility.');
      }

      // Step 3: Publish only an eligible, owned idea.
      const result = await context.prisma.ideas.updateMany({
        where: {
          id: args.id,
          owner_id: currentUser.id,
          status: {
            not: 'ARCHIVED',
          },
        },
        data: {
          status: 'PUBLISHED',
          visibility: args.visibility,
          updated_at: new Date(),
        },
      });

      // Step 4: Preserve the original mutation error behavior.
      if (result.count === 0) {
        throw new Error(
          'Idea not found or it cannot be published.',
        );
      }

      return true;
    },
    /**
     * @resolver Mutation.requestIdeaAccess
     * @description Creates or retrieves an access request for a Published/Limited idea.
     * @security The requester must be signed in and cannot own the idea.
     * @remarks Permission is requested, not assumed.
     */
    requestIdeaAccess: async (
      _parent: unknown,
      args: { ideaId: string },
      context: GraphQLContext,
    ) => {
      const currentUser = await getCurrentUser(
        context.pool,
        context.sessionToken,
      );

      if (!currentUser) {
        throw new Error('You must be signed in to request access.');
      }

      // Fetch only the fields needed to check eligibility.
      const idea = await context.prisma.ideas.findUnique({
        where: { id: args.ideaId },
        select: { owner_id: true, status: true, visibility: true },
      });

      if (!idea) {
        throw new Error('Idea not found.');
      }
      if (idea.owner_id === currentUser.id) {
        throw new Error('You already own this idea.');
      }
      if (idea.status !== 'PUBLISHED' || idea.visibility !== 'Limited') {
        throw new Error(
          'Access requests are only available for published Limited ideas.',
        );
      }

      // The compound unique key makes repeated requests idempotent.
      const request = await context.prisma.idea_access.upsert({
        where: {
          idea_id_user_id: {
            idea_id: args.ideaId,
            user_id: currentUser.id,
          },
        },
        create: {
          idea_id: args.ideaId,
          user_id: currentUser.id,
          status: 'PENDING',
        },
        update: {},
      });

      return {
        id: request.id,
        ideaId: request.idea_id,
        userId: request.user_id,
        status: request.status,
        createdAt: request.created_at,
        updatedAt: request.updated_at,
      };
    },

    /**
     * @resolver Mutation.approveIdeaAccess
     * @description Approves a pending access request for an owned Limited idea.
     * @security Ownership, visibility and pending status are checked atomically.
     */
    approveIdeaAccess: async (
      _parent: unknown,
      args: { accessId: string },
      context: GraphQLContext,
    ) => {
      const currentUser = await getCurrentUser(
        context.pool,
        context.sessionToken,
      );
      if (!currentUser) {
        throw new Error('You must be signed in to approve access.');
      }

      // Only an owner can approve a pending request for a published Limited idea.
      const result = await context.prisma.idea_access.updateMany({
        where: {
          id: args.accessId,
          status: 'PENDING',
          ideas: {
            owner_id: currentUser.id,
            visibility: 'Limited',
            status: 'PUBLISHED',
          },
        },
        data: {
          status: 'APPROVED',
          updated_at: new Date(),
        },
      });
      if (result.count === 0) {
        throw new Error('Access request not found or cannot be approved.');
      }
      return true;
    },

    /**
     * @resolver Mutation.rejectIdeaAccess
     * @description Rejects a pending access request for an owned Limited idea.
     * @security The same ownership and status checks apply as for approval.
     * @remarks Even rejection deserves a proper authorization check.
     */
    rejectIdeaAccess: async (
      _parent: unknown,
      args: { accessId: string },
      context: GraphQLContext,
    ) => {
      const currentUser = await getCurrentUser(
        context.pool,
        context.sessionToken,
      );
      if (!currentUser) {
        throw new Error('You must be signed in to reject access.');
      }

      const result = await context.prisma.idea_access.updateMany({
        where: {
          id: args.accessId,
          status: 'PENDING',
          ideas: {
            owner_id: currentUser.id,
            visibility: 'Limited',
            status: 'PUBLISHED',
          },
        },
        data: {
          status: 'REJECTED',
          updated_at: new Date(),
        },
      });
      if (result.count === 0) {
        throw new Error('Access request not found or cannot be rejected.');
      }
      return true;
    },

    saveDraft: async (
      _parent: unknown,
      args: {
        input: SaveDraftInput;
      },
      context: GraphQLContext,
    ) => {
      const currentUser =
        await getCurrentUser(
          context.pool,
          context.sessionToken,
        );

      if (!currentUser) {
        throw new Error(
          'You must be signed in to save a draft.',
        );
      }

      const input = args.input;

      const visibility =
        input.visibility ?? 'Private';

      const currentStep =
        validateStep(
          input.currentStep,
        );

      const funding =
        normaliseFunding(
          input.funding,
        );

      /*
       * We use one database connection so
       * the idea and research records are
       * saved together.
       */
      const client =
        await context.pool.connect();

      try {
        await client.query(
          'BEGIN',
        );

        let ideaId: string;

        if (input.ideaId) {
          const ownership =
            await client.query(
              `
                SELECT id
                FROM ideas
                WHERE id = $1
                  AND owner_id = $2
                LIMIT 1
              `,
              [
                input.ideaId,
                currentUser.id,
              ],
            );

          if (!ownership.rows[0]?.id) {
            throw new Error(
              'This idea does not exist or does not belong to your account.',
            );
          }

          const archivedCheck =
            await client.query(
              `
                SELECT status
                FROM ideas
                WHERE id = $1
                  AND owner_id = $2
                LIMIT 1
              `,
              [input.ideaId, currentUser.id],
            );

          if (
            archivedCheck.rows[0]?.status ===
            'ARCHIVED'
          ) {
            throw new Error(
              'This idea is archived and cannot be edited.',
            );
          }

          ideaId = String(
            ownership.rows[0].id,
          );

          const updateResult =
            await client.query(
              `
                UPDATE ideas
                SET
                  visibility = $1,
                  current_step = $2,

                  title = $3,
                  description = $4,
                  category = $5,
                  stage = $6,

                  problem_statement = $7,
                  target_users = $8,
                  current_solution = $9,
                  problem_evidence = $10,

                  solution_description = $11,
                  how_it_works = $12,
                  unique_value = $13,

                  technology_approach = $14,
                  technology_domain = $15,
                  technology_readiness = $16,
                  required_technology = $17,
                  existing_implementation = $18,

                  validation_method = $19,
                  validation_audience = $20,
                  validation_sample_size = $21,
                  validation_findings = $22,
                  validation_evidence = $23,

                  collaboration_needs = $24,
                  funding = $25,

                  updated_at = NOW()

                WHERE id = $26
                  AND owner_id = $27
              `,
              [
                visibility,
                currentStep,

                input.title.trim(),
                input.description.trim(),
                input.category.trim(),
                input.stage,

                input.problemStatement.trim(),
                input.targetUsers.trim(),
                input.currentSolution.trim(),
                input.problemEvidence.trim(),

                input.solutionDescription.trim(),
                input.howItWorks.trim(),
                input.uniqueValue.trim(),

                input.technologyApproach.trim(),
                input.technologyDomain.trim(),
                input.technologyReadiness.trim(),
                input.requiredTechnology.trim(),
                input.existingImplementation.trim(),

                input.validationMethod.trim(),
                input.validationAudience.trim(),
                input.validationSampleSize.trim(),
                input.validationFindings.trim(),
                input.validationEvidence.trim(),

                input.collaborationNeeds,
                funding,

                ideaId,
                currentUser.id,
              ],
            );

          if (!updateResult.rowCount) {
            throw new Error(
              'Unable to update your idea.',
            );
          }
        } else {
          const insertResult =
            await client.query(
              `
                INSERT INTO ideas (
                  owner_id,
                  status,
                  visibility,
                  current_step,

                  title,
                  description,
                  category,
                  stage,

                  problem_statement,
                  target_users,
                  current_solution,
                  problem_evidence,

                  solution_description,
                  how_it_works,
                  unique_value,

                  technology_approach,
                  technology_domain,
                  technology_readiness,
                  required_technology,
                  existing_implementation,

                  validation_method,
                  validation_audience,
                  validation_sample_size,
                  validation_findings,
                  validation_evidence,

                  collaboration_needs,
                  funding
                )

                VALUES (
                  $1,
                  'DRAFT',
                  $2,
                  $3,

                  $4,
                  $5,
                  $6,
                  $7,

                  $8,
                  $9,
                  $10,
                  $11,

                  $12,
                  $13,
                  $14,

                  $15,
                  $16,
                  $17,
                  $18,
                  $19,

                  $20,
                  $21,
                  $22,
                  $23,
                  $24,

                  $25,
                  $26
                )

                RETURNING id
              `,
              [
                currentUser.id,
                visibility,
                currentStep,

                input.title.trim(),
                input.description.trim(),
                input.category.trim(),
                input.stage,

                input.problemStatement.trim(),
                input.targetUsers.trim(),
                input.currentSolution.trim(),
                input.problemEvidence.trim(),

                input.solutionDescription.trim(),
                input.howItWorks.trim(),
                input.uniqueValue.trim(),

                input.technologyApproach.trim(),
                input.technologyDomain.trim(),
                input.technologyReadiness.trim(),
                input.requiredTechnology.trim(),
                input.existingImplementation.trim(),

                input.validationMethod.trim(),
                input.validationAudience.trim(),
                input.validationSampleSize.trim(),
                input.validationFindings.trim(),
                input.validationEvidence.trim(),

                input.collaborationNeeds,
                funding,
              ],
            );

          if (!insertResult.rows[0]?.id) {
            throw new Error(
              'Unable to create your idea.',
            );
          }

          ideaId = String(
            insertResult.rows[0].id,
          );
        }

        /*
         * Replace this idea's research rows
         * with the latest version.
         */
        await client.query(
          `
            DELETE FROM research_items
            WHERE idea_id = $1
          `,
          [ideaId],
        );

        for (
          const item of input.research
        ) {
          await client.query(
            `
              INSERT INTO research_items (
                idea_id,
                type,
                title,
                url,
                source,
                year,
                relevance
              )
              VALUES (
                $1,
                $2,
                $3,
                $4,
                $5,
                $6,
                $7
              )
            `,
            [
              ideaId,
              item.type.trim(),
              item.title.trim(),
              item.url?.trim() || null,
              item.source?.trim() || null,
              item.year ?? null,
              item.relevance.trim(),
            ],
          );
        }

        const savedIdea =
          await getIdeaById(
            client,
            ideaId,
          );

        if (!savedIdea) {
          throw new Error(
            'The idea was saved, but could not be loaded again.',
          );
        }

        await client.query(
          'COMMIT',
        );

        return savedIdea;
      } catch (error) {
        await client.query(
          'ROLLBACK',
        );

        throw error;
      } finally {
        client.release();
      }
    },
  },

  Idea: {
    createdAt: (
      idea: {
        createdAt: unknown;
      },
    ) =>
      formatDate(
        idea.createdAt,
      ),

    updatedAt: (
      idea: {
        updatedAt: unknown;
      },
    ) =>
      formatDate(
        idea.updatedAt,
      ),

    /**
     * @resolver Idea.research
     *
     * @description
     * Retrieves research records associated with an idea.
     *
     * @database PostgreSQL / research_items
     * @orm Prisma
     *
     * @security
     * Research is resolved through an authorized parent idea.
     */
    research: async (
      idea: { id: string },
      _args: unknown,
      context: GraphQLContext,
    ) => {
      // The parent idea has already passed its access checks.
      const records = await context.prisma.research_items.findMany({
        where: {
          idea_id: idea.id,
        },

        // Preserve the original SQL ordering.
        orderBy: {
          created_at: 'asc',
        },
      });

      return records.map((item) => ({
        id: item.id,
        type: item.type,
        title: item.title,
        url: item.url,
        source: item.source,
        year: item.year,
        relevance: item.relevance,
      }));
    },
    collaborationNeeds: (
      idea: {
        collaborationNeeds:
          | unknown
          | null;
      },
    ) =>
      Array.isArray(
        idea.collaborationNeeds,
      )
        ? idea.collaborationNeeds
        : [],

    funding: (
      idea: {
        funding:
          | unknown
          | null;
      },
    ) =>
      idea.funding ?? {
        needsFunding: '',
        amount: '',
        type: '',
        purpose: '',
        resources: [],
      },
  },

  User: {
    createdAt: (
      user: {
        createdAt: unknown;
      },
    ) =>
      formatDate(
        user.createdAt,
      ),

    updatedAt: (
      user: {
        updatedAt: unknown;
      },
    ) =>
      formatDate(
        user.updatedAt,
      ),
  },
};
