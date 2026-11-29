import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import type {
  ChangeRequestDto,
  ChangeStatus,
  IncidentDto,
  IncidentTriageResponse,
  ProblemDto,
  ServiceRequestDto,
} from '@scribble-it/types';
import { useMobileAuth } from '../../../src/context/MobileAuthContext';
import { formatMobileApiError } from '../../../src/services/mobileApiClient';
import { useMobileTheme } from '../../../src/theme/brandTheme';
import { useResponsiveLayout } from '../../../src/theme/responsive';
import { StatusBadge } from '../../../src/components/StatusBadge';

const CHANGE_NEXT_STATUSES: Record<ChangeStatus, ChangeStatus[]> = {
  draft: ['cab_review', 'cancelled'],
  cab_review: ['scheduled', 'cancelled'],
  scheduled: ['implementation', 'cancelled'],
  implementation: ['verification', 'cancelled'],
  verification: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export default function AndroidRecordDetailScreen() {
  const palette = useMobileTheme();
  const layout = useResponsiveLayout();
  const { kind, id } = useLocalSearchParams<{ kind: string; id: string }>();
  const { apiClient, hasScope, session, me, isOffline, queueOfflineMutation } = useMobileAuth();

  const [loading, setLoading] = useState(true);
  const [incident, setIncident] = useState<IncidentDto | null>(null);
  const [requestRec, setRequestRec] = useState<ServiceRequestDto | null>(null);
  const [problem, setProblem] = useState<ProblemDto | null>(null);
  const [changeRec, setChangeRec] = useState<ChangeRequestDto | null>(null);
  const [workNote, setWorkNote] = useState('');
  const [advisoryAi, setAdvisoryAi] = useState<IncidentTriageResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadRecord = useCallback(async () => {
    if (!apiClient || !id || !kind) {
      setLoading(false);
      return;
    }
    setFeedback(null);
    try {
      if (kind === 'incident') {
        const res = await apiClient.itsm.listIncidents({ page_size: 100 });
        setIncident(res.items.find(i => i.id === id) || null);
      } else if (kind === 'request') {
        const res = await apiClient.itsm.listRequests({ page_size: 100 });
        setRequestRec(res.items.find(r => r.id === id) || null);
      } else if (kind === 'problem') {
        const res = await apiClient.itsm.listProblems({ page_size: 100 });
        setProblem(res.items.find(p => p.id === id) || null);
      } else if (kind === 'change') {
        const res = await apiClient.itsm.listChanges({ page_size: 100 });
        setChangeRec(res.items.find(c => c.id === id) || null);
      }
    } catch (err) {
      setFeedback(formatMobileApiError(err, 'Unable to load record details.'));
    } finally {
      setLoading(false);
    }
  }, [apiClient, id, kind]);

  useEffect(() => {
    void loadRecord();
  }, [loadRecord]);

  const handleAddIncidentWorkNote = async () => {
    if (!incident || !workNote.trim()) {
      setFeedback('Enter a work note before posting.');
      return;
    }
    if (isOffline || !apiClient) {
      const queued = await queueOfflineMutation({
        kind: 'add_incident_note',
        payload: { incidentId: incident.id, note: workNote.trim() },
      });
      if (queued) {
        setWorkNote('');
        setFeedback('Offline: Work note queued locally for automatic sync.');
      }
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      const added = await apiClient.itsm.addIncidentActivity(incident.id, {
        activity_type: 'work_note',
        action: 'work_note_added',
        note: workNote.trim(),
      });
      setIncident(prev =>
        prev ? { ...prev, activities: [added, ...(prev.activities || [])] } : prev
      );
      setWorkNote('');
      setFeedback('Work note added to incident timeline.');
    } catch (err) {
      setFeedback(formatMobileApiError(err, 'Unable to post work note.'));
    } finally {
      setBusy(false);
    }
  };

  const handleResolveIncident = async () => {
    if (!apiClient || !incident) return;
    setBusy(true);
    setFeedback(null);
    try {
      const updated = await apiClient.itsm.resolveIncident(
        incident.id,
        workNote.trim() || 'Resolved via SCRIBBLE-IT Android Operations App'
      );
      setIncident(updated);
      setWorkNote('');
      setFeedback('Incident marked as Resolved.');
    } catch (err) {
      setFeedback(formatMobileApiError(err, 'Unable to resolve incident.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCloseIncident = async () => {
    if (!apiClient || !incident) return;
    setBusy(true);
    setFeedback(null);
    try {
      const updated = await apiClient.itsm.closeIncident(
        incident.id,
        workNote.trim() || 'Closed via SCRIBBLE-IT Android client'
      );
      setIncident(updated);
      setWorkNote('');
      setFeedback('Incident closed.');
    } catch (err) {
      setFeedback(formatMobileApiError(err, 'Unable to close incident.'));
    } finally {
      setBusy(false);
    }
  };

  const handleAdvisoryAiTriage = async () => {
    if (!apiClient || !incident) return;
    setBusy(true);
    setFeedback(null);
    try {
      const suggestion = await apiClient.ai.triageIncident({
        id: incident.id,
        title: incident.title,
        description: incident.description,
        category: incident.category,
        priority: incident.priority,
      });
      setAdvisoryAi(suggestion);
    } catch (err) {
      setFeedback(formatMobileApiError(err, 'Advisory AI service unavailable.'));
    } finally {
      setBusy(false);
    }
  };

  const handleApproveReject = async (approvalId: string, decision: 'approved' | 'rejected') => {
    if (!apiClient || !requestRec) return;
    setBusy(true);
    setFeedback(null);
    try {
      const updated = await apiClient.itsm.decideRequestApproval(requestRec.id, approvalId, {
        decision,
        note: workNote.trim() || `Human ${decision} via Android client`,
      });
      setRequestRec(updated);
      setWorkNote('');
      setFeedback(`Approval stage updated: ${decision}`);
    } catch (err) {
      setFeedback(formatMobileApiError(err, 'Failed to submit approval decision.'));
    } finally {
      setBusy(false);
    }
  };

  const handleFulfillRequest = async () => {
    if (!apiClient || !requestRec) return;
    setBusy(true);
    setFeedback(null);
    try {
      const updated = await apiClient.itsm.fulfillRequest(
        requestRec.id,
        workNote.trim() || 'Fulfilled via SCRIBBLE-IT Android Operations App',
        true
      );
      setRequestRec(updated);
      setWorkNote('');
      setFeedback('Service Request marked completed.');
    } catch (err) {
      setFeedback(formatMobileApiError(err, 'Failed to fulfill service request.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCabVote = async (seatId: string, vote: 'approve' | 'reject' | 'abstain') => {
    if (!apiClient || !changeRec) return;
    setBusy(true);
    setFeedback(null);
    try {
      const updated = await apiClient.itsm.castCabVote(changeRec.id, seatId, {
        vote,
        comment: workNote.trim() || `Human CAB vote (${vote}) via Android`,
      });
      setChangeRec(updated);
      setWorkNote('');
      setFeedback(`Human CAB vote recorded: ${vote}`);
    } catch (err) {
      setFeedback(formatMobileApiError(err, 'Failed to record CAB vote.'));
    } finally {
      setBusy(false);
    }
  };

  const handleTransitionChange = async (nextStatus: ChangeStatus) => {
    if (!apiClient || !changeRec) return;
    setBusy(true);
    setFeedback(null);
    try {
      const updated = await apiClient.itsm.transitionChangeStatus(
        changeRec.id,
        nextStatus,
        workNote.trim() || `Transitioned to ${nextStatus} from Android`
      );
      setChangeRec(updated);
      setWorkNote('');
      setFeedback(`Change status updated to ${nextStatus}.`);
    } catch (err) {
      setFeedback(formatMobileApiError(err, 'Failed to transition change status.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[
        styles.container,
        {
          paddingHorizontal: layout.horizontalPadding,
          maxWidth: layout.contentMaxWidth,
          width: '100%',
          alignSelf: 'center',
        },
      ]}
    >
      {feedback && (
        <View style={[styles.card, { backgroundColor: palette.surfaceElevated, borderColor: palette.primary }]}>
          <Text style={{ color: palette.textPrimary, fontSize: 13 }}>{feedback}</Text>
        </View>
      )}

      {/* Incident View */}
      {kind === 'incident' && incident && (
        <>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <StatusBadge label={`${incident.priority} · ${incident.status}`} tone="info" />
            <Text style={[styles.title, { color: palette.textPrimary }]}>{incident.title}</Text>
            <Text style={[styles.bodyText, { color: palette.textSecondary }]}>
              {incident.description}
            </Text>
            <Text style={[styles.meta, { color: palette.textMuted }]}>
              Requester: {incident.requester_name} · Group: {incident.assignment_group || 'Unassigned'}
            </Text>
          </View>

          {hasScope('incidents:write') && (
            <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Operator Actions
              </Text>
              <TextInput
                accessibilityLabel="Work Note or Resolution Comment"
                value={workNote}
                onChangeText={setWorkNote}
                placeholder="Work note, resolution details, or closure note..."
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  { borderColor: palette.border, backgroundColor: palette.background, color: palette.textPrimary },
                ]}
              />
              <View style={styles.rowGap}>
                <Pressable
                  disabled={busy}
                  onPress={() => void handleAddIncidentWorkNote()}
                  style={[styles.secondaryBtn, { borderColor: palette.primary }]}
                >
                  <Text style={[styles.secondaryBtnText, { color: palette.primary }]}>
                    {isOffline ? 'Queue Note Offline' : 'Add Work Note'}
                  </Text>
                </Pressable>
                {incident.status !== 'resolved' && incident.status !== 'closed' && (
                  <Pressable
                    disabled={busy || isOffline}
                    onPress={() => void handleResolveIncident()}
                    style={[styles.primaryBtn, { backgroundColor: palette.primary, opacity: isOffline ? 0.6 : 1 }]}
                  >
                    <Text style={styles.whiteBtnText}>Resolve</Text>
                  </Pressable>
                )}
                {incident.status === 'resolved' && (
                  <Pressable
                    disabled={busy || isOffline}
                    onPress={() => void handleCloseIncident()}
                    style={[styles.primaryBtn, { backgroundColor: palette.success, opacity: isOffline ? 0.6 : 1 }]}
                  >
                    <Text style={styles.whiteBtnText}>Close Incident</Text>
                  </Pressable>
                )}
                <Pressable
                  disabled={busy || isOffline}
                  onPress={() => void handleAdvisoryAiTriage()}
                  style={[styles.secondaryBtn, { borderColor: palette.border, opacity: isOffline ? 0.6 : 1 }]}
                >
                  <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
                    AI Advisory Triage
                  </Text>
                </Pressable>
              </View>

              {advisoryAi && (
                <View style={[styles.aiBox, { borderColor: palette.accentCyan }]}>
                  <Text style={[styles.aiHeading, { color: palette.accentCyan }]}>
                    Advisory Suggestion Only (Human Operator Action Required)
                  </Text>
                  <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
                    Suggested Priority: {advisoryAi.recommendedPriority} · Category:{' '}
                    {advisoryAi.recommendedCategory} · Queue: {advisoryAi.suggestedQueue}
                  </Text>
                  <Text style={{ color: palette.textSecondary, fontSize: 12 }}>
                    {advisoryAi.rootCauseHypothesis}
                  </Text>
                </View>
              )}
            </View>
          )}

          {(incident.activities || []).length > 0 && (
            <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Activity Timeline ({incident.activities.length})
              </Text>
              {incident.activities.slice(0, 12).map(act => (
                <View
                  key={act.id}
                  style={[styles.stageCard, { borderColor: palette.border, backgroundColor: palette.background }]}
                >
                  <Text style={{ color: palette.textPrimary, fontWeight: '700', fontSize: 12 }}>
                    {act.author_name} · {act.action}
                  </Text>
                  {act.note ? (
                    <Text style={{ color: palette.textSecondary, fontSize: 12 }}>{act.note}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </>
      )}

      {/* Service Request View */}
      {kind === 'request' && requestRec && (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <StatusBadge label={requestRec.status} tone="warning" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {requestRec.catalog_item_name}
          </Text>
          <Text style={[styles.bodyText, { color: palette.textSecondary }]}>
            {requestRec.description}
          </Text>
          <Text style={[styles.meta, { color: palette.textMuted }]}>
            Requester: {requestRec.requester_name} · Dept: {requestRec.department} · Stage {requestRec.current_stage}
          </Text>

          {(hasScope('requests:approve') || hasScope('incidents:write')) && (
            <TextInput
              accessibilityLabel="Approval or Fulfillment Note"
              value={workNote}
              onChangeText={setWorkNote}
              placeholder="Decision reason or fulfillment notes..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { borderColor: palette.border, backgroundColor: palette.background, color: palette.textPrimary },
              ]}
            />
          )}

          {hasScope('incidents:write') && requestRec.status === 'fulfillment' && (
            <Pressable
              disabled={busy || isOffline}
              onPress={() => void handleFulfillRequest()}
              style={[styles.primaryBtn, { backgroundColor: palette.success, alignSelf: 'flex-start' }]}
            >
              <Text style={styles.whiteBtnText}>Fulfill &amp; Complete Request</Text>
            </Pressable>
          )}

          {hasScope('requests:approve') && (requestRec.approvals || []).length > 0 && (
            <View style={styles.subList}>
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Human Approval Stages
              </Text>
              {(requestRec.approvals || []).map(stage => (
                <View
                  key={stage.id}
                  style={[styles.stageCard, { borderColor: palette.border, backgroundColor: palette.background }]}
                >
                  <Text style={{ color: palette.textPrimary, fontWeight: '700', fontSize: 13 }}>
                    {stage.title} ({stage.status})
                  </Text>
                  <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                    Approver: {stage.assigned_approver_email}
                  </Text>
                  {stage.status === 'pending' && (
                    <View style={styles.rowGap}>
                      <Pressable
                        disabled={busy || isOffline}
                        onPress={() => void handleApproveReject(stage.id, 'approved')}
                        style={[styles.smallBtn, { backgroundColor: palette.success }]}
                      >
                        <Text style={styles.whiteBtnText}>Approve</Text>
                      </Pressable>
                      <Pressable
                        disabled={busy || isOffline}
                        onPress={() => void handleApproveReject(stage.id, 'rejected')}
                        style={[styles.smallBtn, { backgroundColor: palette.danger }]}
                      >
                        <Text style={styles.whiteBtnText}>Reject</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Problem View */}
      {kind === 'problem' && problem && (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <StatusBadge label={`${problem.severity} · ${problem.status}`} tone="info" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>{problem.title}</Text>
          <Text style={[styles.bodyText, { color: palette.textSecondary }]}>{problem.description}</Text>
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>Root Cause Analysis</Text>
          <Text style={[styles.bodyText, { color: palette.textSecondary }]}>
            {problem.root_cause_analysis || 'Pending RCA notes.'}
          </Text>
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>Workaround</Text>
          <Text style={[styles.bodyText, { color: palette.textSecondary }]}>
            {problem.workaround || 'No workaround documented.'}
          </Text>
        </View>
      )}

      {/* Change & CAB View */}
      {kind === 'change' && changeRec && (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <StatusBadge label={`${changeRec.change_type} · ${changeRec.status}`} tone="info" />
          <Text style={[styles.title, { color: palette.textPrimary }]}>{changeRec.title}</Text>
          <Text style={[styles.bodyText, { color: palette.textSecondary }]}>{changeRec.reason}</Text>
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>Implementation Plan</Text>
          <Text style={[styles.bodyText, { color: palette.textSecondary }]}>
            {changeRec.implementation_plan}
          </Text>
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>Rollback Plan</Text>
          <Text style={[styles.bodyText, { color: palette.textSecondary }]}>
            {changeRec.rollback_plan}
          </Text>

          {(hasScope('incidents:write') || hasScope('changes:cab_vote')) && (
            <TextInput
              accessibilityLabel="Change Lifecycle or CAB Note"
              value={workNote}
              onChangeText={setWorkNote}
              placeholder="Transition note or CAB vote justification..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { borderColor: palette.border, backgroundColor: palette.background, color: palette.textPrimary },
              ]}
            />
          )}

          {hasScope('incidents:write') && CHANGE_NEXT_STATUSES[changeRec.status].length > 0 && (
            <View style={styles.subList}>
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Workflow Status Transitions
              </Text>
              <View style={styles.rowGap}>
                {CHANGE_NEXT_STATUSES[changeRec.status].map(nextStatus => (
                  <Pressable
                    key={nextStatus}
                    disabled={busy || isOffline}
                    onPress={() => void handleTransitionChange(nextStatus)}
                    style={[
                      styles.smallBtn,
                      {
                        backgroundColor:
                          nextStatus === 'cancelled' ? palette.danger : palette.primary,
                      },
                    ]}
                  >
                    <Text style={styles.whiteBtnText}>Move to {nextStatus.replace('_', ' ')}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {(changeRec.cab_seats || []).length > 0 && (
            <View style={styles.subList}>
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                Human CAB Voting Seats
              </Text>
              {(changeRec.cab_seats || []).map(seat => {
                const canVote =
                  hasScope('changes:cab_vote') &&
                  (seat.assigned_member_email === session?.email ||
                    Boolean(me?.is_super_admin || session?.portalType === 'super_admin'));
                return (
                  <View
                    key={seat.id}
                    style={[styles.stageCard, { borderColor: palette.border, backgroundColor: palette.background }]}
                  >
                    <Text style={{ color: palette.textPrimary, fontWeight: '700', fontSize: 13 }}>
                      {seat.seat_name} — {seat.vote}
                    </Text>
                    <Text style={{ color: palette.textMuted, fontSize: 12 }}>
                      {seat.assigned_member_email}
                    </Text>
                    {canVote && seat.vote === 'pending' && (
                      <View style={styles.rowGap}>
                        <Pressable
                          disabled={busy || isOffline}
                          onPress={() => void handleCabVote(seat.id, 'approve')}
                          style={[styles.smallBtn, { backgroundColor: palette.success }]}
                        >
                          <Text style={styles.whiteBtnText}>Approve</Text>
                        </Pressable>
                        <Pressable
                          disabled={busy || isOffline}
                          onPress={() => void handleCabVote(seat.id, 'reject')}
                          style={[styles.smallBtn, { backgroundColor: palette.danger }]}
                        >
                          <Text style={styles.whiteBtnText}>Reject</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { paddingVertical: 16, gap: 14, paddingBottom: 36 },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  title: { fontSize: 18, fontWeight: '800' },
  sectionTitle: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  bodyText: { fontSize: 13, lineHeight: 19 },
  meta: { fontSize: 12 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  primaryBtn: { borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 },
  secondaryBtn: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 },
  secondaryBtnText: { fontSize: 13, fontWeight: '700' },
  smallBtn: { borderRadius: 6, paddingHorizontal: 12, paddingVertical: 8 },
  whiteBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  aiBox: { borderWidth: 1, borderRadius: 8, padding: 10, gap: 4, marginTop: 6 },
  aiHeading: { fontSize: 12, fontWeight: '800' },
  subList: { gap: 8, marginTop: 8 },
  stageCard: { borderWidth: 1, borderRadius: 8, padding: 10, gap: 6 },
});
