'use client';

import { ProjectAccessSkeleton } from '@/components/skeleton';

import { formText } from '@/lib/form';
import { useWriteAvailability } from '@/components/billing/billing-notices';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useConfirm } from '@/components/confirmation';
import { FormError } from '@/components/auth-card';
import { GuestPanel } from '@/components/guests/guest-panel';
import { Dialog } from '@/components/ui-dialog';
import { Avatar, Button, Select } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useTeams } from '@/lib/teams';
import type { Member, Page, Project, ProjectAccess } from '@/lib/types';
import { useWorkspace } from '@/lib/workspace';
import { PROJECT_ACCESS } from '@/lib/access-options';

export function ProjectSharing({ project, onClose }: { project: Project; onClose: () => void }) {
  const ws = useWorkspace(); const qc = useQueryClient(); const confirm = useConfirm();
  const { readOnly } = useWriteAvailability(ws);
  const teams = useTeams(ws.id);
  const roster = useQuery({ queryKey: ['members', ws.id], queryFn: () => api.get<Page<Member>>(`/workspaces/${ws.id}/members`) });
  const access = useQuery({ queryKey: ['project-access', project.id], queryFn: () => api.get<ProjectAccess>(`/projects/${project.id}/access`) });
  // Which form's button shows the spinner; row actions share the same write.
  const [submitting, setSubmitting] = useState<'team' | 'member' | null>(null);
  const act = useMutation({ mutationFn: (write: () => Promise<ProjectAccess>) => write(), onSuccess: async (saved) => {
    qc.setQueryData(['project-access', project.id], saved);
    await Promise.all(['projects', 'project', 'teams', 'project-people', 'assignable'].map((key) => qc.invalidateQueries({ queryKey: [key] })));
  } });
  const sharedTeams = new Set(access.data?.teams.map((team) => team.id));
  const direct = new Set(access.data?.members.map((member) => member.userId));
  const availableTeams = (teams.data?.data ?? []).filter((team) => !sharedTeams.has(team.id));
  // The contract rejects direct grants to implicit workspace administrators (422).
  // Only the add-person choices are restricted; render the access response as returned.
  const availableMembers = (roster.data?.data ?? []).filter((member) => member.role === 'member' && member.status !== 'deactivated' && !direct.has(member.userId));
  const queryError = access.error ?? teams.error ?? roster.error;
  if (project.access !== 'admin') return null;
  return <Dialog title="Share project" onClose={onClose}>
    <p className="text-label text-muted-foreground">Share {project.name} with teams and people. Workspace owners and admins always have access. Team admins administer projects shared with their team.</p>
    <FormError message={act.error ? errorMessage(act.error) : queryError ? errorMessage(queryError) : null} />
    {queryError ? <Button variant="secondary" onClick={() => { void access.refetch(); void teams.refetch(); void roster.refetch(); }}>Retry access</Button> : null}
    {access.isPending ? <ProjectAccessSkeleton /> : access.data ? <>
      <section className="space-y-3" aria-label="Shared teams"><h3 className="font-semibold">Teams</h3>
        <ul className="divide-y divide-border">{access.data.teams.map((team) => <li key={team.id} className="flex items-center gap-2 py-2"><span className="min-w-0 flex-1 truncate text-label">{team.name} <span className="text-muted-foreground">· {team.memberCount} people</span></span><Button variant="ghost" disabled={act.isPending || readOnly} aria-label={`Unshare ${team.name}`} onClick={async () => {
          if (await confirm({ title: 'Unshare team?', description: `${team.name} will lose access to this project unless its people have another grant or shared team.`, confirmLabel: 'Unshare team' })) act.mutate(() => api.del<ProjectAccess>(`/projects/${project.id}/teams/${team.id}`));
        }}>Unshare</Button></li>)}</ul>
        {!access.data.teams.length ? <p className="text-label text-muted-foreground">No teams shared.</p> : null}
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); setSubmitting('team'); act.mutate(() => api.put<ProjectAccess>(`/projects/${project.id}/teams/${formText(form, 'team')}`), { onSettled: () => setSubmitting(null) }); }}>
          <Select name="team" aria-label="Team to share" required placeholder={availableTeams.length ? 'Choose team' : 'No other teams to share'} disabled={teams.isPending || Boolean(teams.error) || !availableTeams.length} className="min-w-0 flex-1" options={availableTeams.map((team) => ({ value: team.id, label: team.name }))} /><Button type="submit" loading={act.isPending && submitting === 'team'} disabled={act.isPending || readOnly || !availableTeams.length}>Share team</Button>
        </form>
      </section>
      <section className="space-y-3 border-t border-border pt-4" aria-label="Direct project members"><h3 className="font-semibold">People</h3>
        <ul className="divide-y divide-border">{access.data.members.map((member) => <li key={member.userId} className="flex flex-wrap items-center gap-2 py-2">
          <Avatar person={{ id: member.userId, ...member }} size={28} /><span className="min-w-0 flex-1 truncate text-label">{member.name}</span>
          <Select aria-label={`Project access for ${member.name}`} value={member.access} disabled={act.isPending || readOnly} className="w-36" options={PROJECT_ACCESS} onChange={(value) => act.mutate(() => api.put<ProjectAccess>(`/projects/${project.id}/members/${member.userId}`, { access: value }))} />
          <Button variant="ghost" disabled={act.isPending || readOnly} aria-label={`Remove direct access for ${member.name}`} onClick={async () => {
            if (await confirm({ title: 'Remove direct access?', description: `${member.name} keeps access through any shared teams.`, confirmLabel: 'Remove access' })) act.mutate(() => api.del<ProjectAccess>(`/projects/${project.id}/members/${member.userId}`));
          }}>Remove</Button>
        </li>)}</ul>
        <form className="flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); setSubmitting('member'); act.mutate(() => api.put<ProjectAccess>(`/projects/${project.id}/members/${formText(form, 'member')}`, { access: form.get('access') }), { onSettled: () => setSubmitting(null) }); }}>
          <Select name="member" aria-label="Person to share with" required placeholder={availableMembers.length ? 'Choose person' : 'No one else to share with'} className="min-w-0 flex-1" disabled={roster.isPending || Boolean(roster.error) || !availableMembers.length} options={availableMembers.map((member) => ({ value: member.userId, label: `${member.name}${member.status === 'invited' ? ' (invited)' : ''}` }))} />
          <Select name="access" aria-label="New project access" defaultValue="edit" className="w-36" options={PROJECT_ACCESS} /><Button type="submit" loading={act.isPending && submitting === 'member'} disabled={act.isPending || readOnly || !availableMembers.length}>Share with person</Button>
        </form>
      </section>
    </> : null}
    <GuestPanel projectId={project.id} canManage />
  </Dialog>;
}
