
<#
.SYNOPSIS
    Migrate Start-Force access-request queries to Prisma.

.DESCRIPTION
    Replaces only Query.myIdeaAccessRequests and
    Query.myIdeaAccessStatus in the GraphQL schema.

    Preserves the existing authorization rules,
    creates a timestamped backup, and rolls back
    automatically if TypeScript verification fails.

.SECURITY
    Access requests are restricted by ownership
    and authenticated user identity.

.NOTES
    Project: Start-Force
    Database: PostgreSQL
    ORM: Prisma
    API: GraphQL

    Authorization is not a popularity contest.
#>

$ErrorActionPreference = "Stop"

# Step 1: Locate the project and source file.
Set-Location "D:\Github\Start-force"

$schemaPath = ".\backend\src\graphql\schema.ts"

if (-not (Test-Path $schemaPath)) {
    throw "GraphQL schema not found."
}

# Step 2: Load the complete source without changing it.
$source = Get-Content $schemaPath -Raw

if ($source.Length -lt 30000) {
    throw "Schema appears incomplete. Migration cancelled."
}

# Step 3: Identify the exact resolver boundaries.
$startMarker = "    myIdeaAccessRequests: async ("
$endMarker = "  Mutation: {"

$start = $source.IndexOf($startMarker)
$end = $source.IndexOf($endMarker, $start)

if (
    $start -lt 0 -or
    $end -le $start -or
    $source.LastIndexOf($startMarker) -ne $start
) {
    throw "Unable to identify unique access-query boundaries."
}

# Step 4: Define both Prisma resolvers.
$replacement = @'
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

'@

# Step 5: Construct the updated source in memory.
$updated = $source.Substring(0, $start) +
           $replacement +
           $source.Substring($end)

# Step 6: Verify required GraphQL declarations remain.
if (
    $updated.Length -lt 30000 -or
    -not $updated.Contains("export const typeDefs") -or
    -not $updated.Contains("export const resolvers") -or
    -not $updated.Contains("Mutation: {")
) {
    throw "Schema integrity check failed."
}

# Step 7: Back up the original source.
$backupPath = "$schemaPath.before_access_queries_$(Get-Date -Format 'yyyyMMdd_HHmmss').backup"

Copy-Item $schemaPath $backupPath -ErrorAction Stop

try {
    # Step 8: Save the updated GraphQL source.
    [System.IO.File]::WriteAllText(
        (Resolve-Path $schemaPath).Path,
        $updated,
        [System.Text.UTF8Encoding]::new($false)
    )

    # Step 9: Validate TypeScript.
    pnpm --filter @stat-force/api typecheck

    if ($LASTEXITCODE -ne 0) {
        throw "Backend TypeScript verification failed."
    }

    Write-Host ""
    Write-Host "PASS: Access-request queries migrated to Prisma." -ForegroundColor Green
    Write-Host "Backup:" $backupPath
}
catch {
    # Step 10: Restore the original schema on failure.
    Copy-Item $backupPath $schemaPath -Force

    Write-Host "Migration failed. Original schema restored." -ForegroundColor Yellow

    throw
}
