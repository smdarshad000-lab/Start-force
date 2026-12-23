
<#
.SYNOPSIS
    Migrate Start-Force idea lifecycle mutations to Prisma.

.DESCRIPTION
    Replaces only archiveIdea, restoreIdea, and publishIdea
    in backend/src/graphql/schema.ts.

    Preserves ownership and status-transition rules.
    Creates a timestamped backup and automatically restores
    the original source if TypeScript verification fails.

.SECURITY
    Database updates require an authenticated owner.
    Ownership and allowed status transitions are enforced
    atomically by Prisma updateMany().

.NOTES
    Project: Start-Force
    Database: PostgreSQL
    ORM: Prisma
    API: GraphQL

    A successful migration changes the engine,
    not the rules of the road.
#>

$ErrorActionPreference = "Stop"

# Step 1: Navigate to the project root.
Set-Location "D:\Github\Start-force"

# Step 2: Locate and validate the complete GraphQL schema.
$schemaPath = ".\backend\src\graphql\schema.ts"

if (-not (Test-Path $schemaPath)) {
    throw "GraphQL schema not found."
}

$source = Get-Content $schemaPath -Raw

if ($source.Length -lt 30000) {
    throw "GraphQL schema appears incomplete."
}

# Step 3: Identify the exact lifecycle mutation boundaries.
$startMarker = "    archiveIdea: async ("
$endMarker = "    requestIdeaAccess: async ("

$start = $source.IndexOf($startMarker)
$end = $source.IndexOf($endMarker, $start)

if (
    $start -lt 0 -or
    $end -le $start -or
    $source.LastIndexOf($startMarker) -ne $start
) {
    throw "Unable to identify unique lifecycle mutation boundaries."
}

# Step 4: Define the Prisma implementations.
$replacement = @'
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

'@

# Step 5: Construct the updated schema in memory.
$updated = $source.Substring(0, $start) +
           $replacement +
           $source.Substring($end)

# Step 6: Verify that required GraphQL definitions remain.
if (
    $updated.Length -lt 30000 -or
    -not $updated.Contains("export const typeDefs") -or
    -not $updated.Contains("export const resolvers") -or
    -not $updated.Contains("requestIdeaAccess: async")
) {
    throw "Schema integrity verification failed."
}

# Step 7: Create a backup before changing source code.
$backupPath = "$schemaPath.before_lifecycle_prisma_$(Get-Date -Format 'yyyyMMdd_HHmmss').backup"

Copy-Item $schemaPath $backupPath -ErrorAction Stop

try {
    # Step 8: Write the updated schema.
    [System.IO.File]::WriteAllText(
        (Resolve-Path $schemaPath).Path,
        $updated,
        [System.Text.UTF8Encoding]::new($false)
    )

    # Step 9: Verify TypeScript compilation.
    pnpm --filter @stat-force/api typecheck

    if ($LASTEXITCODE -ne 0) {
        throw "Backend TypeScript verification failed."
    }

    Write-Host ""
    Write-Host "PASS: archiveIdea migrated to Prisma." -ForegroundColor Green
    Write-Host "PASS: restoreIdea migrated to Prisma." -ForegroundColor Green
    Write-Host "PASS: publishIdea migrated to Prisma." -ForegroundColor Green
    Write-Host "Backup:" $backupPath
}
catch {
    # Step 10: Restore the original schema if verification fails.
    Copy-Item $backupPath $schemaPath -Force

    Write-Host "Migration failed. Original schema restored." -ForegroundColor Yellow

    throw
}
