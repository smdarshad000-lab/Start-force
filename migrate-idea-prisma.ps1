
<#
.SYNOPSIS
    Migrate Start-Force idea details and research to Prisma.

.DESCRIPTION
    Replaces only the Query.idea and Idea.research resolvers.
    Preserves the rest of the GraphQL schema.

.SECURITY
    Public ideas are accessible to everyone.
    Owners can access their own ideas.
    Approved users can access Published/Limited ideas.

.NOTES
    Project: Start-Force
    ORM: Prisma
    Database: PostgreSQL

    Good migrations change code.
    Great migrations know how to undo themselves.
#>

$ErrorActionPreference = "Stop"

# Step 1: Navigate to the project root.
Set-Location "D:\Github\Start-force"

# Step 2: Identify the schema and create a backup.
$path = ".\backend\src\graphql\schema.ts"

$backup = "$path.before_idea_prisma_$(Get-Date -Format 'yyyyMMdd_HHmmss').backup"

Copy-Item $path $backup -ErrorAction Stop

# Step 3: Read the complete schema.
$content = Get-Content $path -Raw

# Step 4: Identify exact resolver boundaries.
$ideaStartMarker = "    idea: async ("
$ideaEndMarker = "    myIdeaAccessRequests: async ("

$researchStartMarker = "    research: async ("
$researchEndMarker = "    collaborationNeeds: ("

function Replace-Resolver {
    param(
        [string]$Source,
        [string]$StartMarker,
        [string]$EndMarker,
        [string]$Replacement
    )

    # Locate the resolver without relying on line numbers.
    $start = $Source.IndexOf($StartMarker)
    $end = $Source.IndexOf($EndMarker, $start)

    if ($start -lt 0 -or $end -le $start) {
        throw "Resolver boundaries not found: $StartMarker"
    }

    # Reject ambiguous matches to avoid modifying the wrong section.
    if ($Source.LastIndexOf($StartMarker) -ne $start) {
        throw "Multiple resolver matches found: $StartMarker"
    }

    return $Source.Substring(0, $start) +
           $Replacement +
           $Source.Substring($end)
}

# Step 5: Define the Prisma idea resolver.
$ideaReplacement = @'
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

'@

# Step 6: Define the Prisma research resolver.
$researchReplacement = @'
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

'@

# Step 7: Apply both replacements in memory.
$updated = Replace-Resolver `
    -Source $content `
    -StartMarker $ideaStartMarker `
    -EndMarker $ideaEndMarker `
    -Replacement $ideaReplacement

$updated = Replace-Resolver `
    -Source $updated `
    -StartMarker $researchStartMarker `
    -EndMarker $researchEndMarker `
    -Replacement $researchReplacement

# Step 8: Verify the schema was not truncated.
if (
    $updated.Length -lt 30000 -or
    -not $updated.Contains("export const typeDefs") -or
    -not $updated.Contains("export const resolvers")
) {
    throw "Schema integrity verification failed."
}

try {
    # Step 9: Save the updated source.
    [System.IO.File]::WriteAllText(
        (Resolve-Path $path).Path,
        $updated,
        [System.Text.UTF8Encoding]::new($false)
    )

    # Step 10: Verify TypeScript compilation.
    pnpm --filter @stat-force/api typecheck

    if ($LASTEXITCODE -ne 0) {
        throw "Backend TypeScript verification failed."
    }

    Write-Host "PASS: Prisma idea and research migration." -ForegroundColor Green
    Write-Host "Backup:" $backup
}
catch {
    # Step 11: Restore the original file if verification fails.
    Copy-Item $backup $path -Force

    Write-Host "Original schema restored." -ForegroundColor Yellow

    throw
}
