import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Platform,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetTask,
  useUpdateTask,
  useDeleteTask,
  getListMyTasksQueryKey,
  getGetDashboardStatsQueryKey,
  getGetTaskQueryKey,
  getListProjectTasksQueryKey,
} from "@workspace/api-client-react";
import { StatusBadge, PriorityBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Task } from "@workspace/api-client-react";

type TaskStatus = "todo" | "in_progress" | "done";
type TaskPriority = "low" | "medium" | "high";

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const taskId = parseInt(id, 10);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();

  const { data: task, isLoading } = useGetTask(taskId);
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [showEdit, setShowEdit] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editStatus, setEditStatus] = useState<TaskStatus>("todo");
  const [editPriority, setEditPriority] = useState<TaskPriority>("medium");
  const [editDue, setEditDue] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  function openEdit(t: Task) {
    setEditTitle(t.title);
    setEditDesc(t.description ?? "");
    setEditStatus(t.status as TaskStatus);
    setEditPriority(t.priority as TaskPriority);
    setEditDue(t.dueDate ?? "");
    setShowEdit(true);
  }

  function invalidateAll(t: Task) {
    qc.invalidateQueries({ queryKey: getListMyTasksQueryKey() });
    qc.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    qc.invalidateQueries({ queryKey: getGetTaskQueryKey(taskId) });
    qc.invalidateQueries({ queryKey: getListProjectTasksQueryKey(t.projectId) });
  }

  function handleSave() {
    if (!editTitle.trim()) return;
    updateTask.mutate(
      {
        id: taskId,
        data: {
          title: editTitle.trim(),
          description: editDesc || null,
          status: editStatus,
          priority: editPriority,
          dueDate: editDue || null,
        },
      },
      {
        onSuccess: (t) => {
          invalidateAll(t);
          setShowEdit(false);
        },
      }
    );
  }

  function handleStatusChange(newStatus: TaskStatus) {
    if (!task) return;
    updateTask.mutate(
      { id: taskId, data: { status: newStatus } },
      { onSuccess: (t) => invalidateAll(t) }
    );
  }

  function handleDelete() {
    Alert.alert("Delete Task", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteTask.mutate(
            { id: taskId },
            {
              onSuccess: () => {
                if (task) {
                  qc.invalidateQueries({ queryKey: getListMyTasksQueryKey() });
                  qc.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
                  qc.invalidateQueries({ queryKey: getListProjectTasksQueryKey(task.projectId) });
                }
                router.back();
              },
            }
          );
        },
      },
    ]);
  }

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!task) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.mutedForeground }}>Task not found</Text>
      </View>
    );
  }

  const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
  const STATUS_LABELS: Record<TaskStatus, string> = {
    todo: "To Do",
    in_progress: "In Progress",
    done: "Done",
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Task Detail</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => openEdit(task)} style={styles.iconBtn}>
            <Feather name="edit-2" size={18} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDelete} style={styles.iconBtn}>
            <Feather name="trash-2" size={18} color={colors.destructive} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.badges}>
          <PriorityBadge priority={task.priority} />
          <StatusBadge status={task.status} />
        </View>

        <Text style={[styles.title, { color: colors.foreground }]}>{task.title}</Text>

        {task.description && (
          <Text style={[styles.desc, { color: colors.mutedForeground }]}>{task.description}</Text>
        )}

        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <InfoRow icon="folder" label="Project" value={task.projectName} colors={colors} />
          {task.assigneeName && (
            <InfoRow icon="user" label="Assignee" value={task.assigneeName} colors={colors} />
          )}
          {task.dueDate && (
            <InfoRow icon="calendar" label="Due Date" value={task.dueDate} colors={colors} />
          )}
          <InfoRow
            icon="clock"
            label="Created"
            value={new Date(task.createdAt).toLocaleDateString()}
            colors={colors}
          />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Change Status</Text>
        <View style={styles.statusRow}>
          {STATUSES.map((s) => (
            <TouchableOpacity
              key={s}
              onPress={() => handleStatusChange(s)}
              style={[
                styles.statusChip,
                {
                  borderColor: task.status === s ? colors.primary : colors.border,
                  backgroundColor: task.status === s ? colors.accent : colors.card,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusChipText,
                  { color: task.status === s ? colors.primary : colors.mutedForeground },
                ]}
              >
                {STATUS_LABELS[s]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Modal visible={showEdit} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowEdit(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Edit Task</Text>
            <TouchableOpacity onPress={() => setShowEdit(false)}>
              <Feather name="x" size={22} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Title</Text>
            <TextInput
              style={[styles.textInput, { color: colors.foreground, backgroundColor: colors.card, borderColor: colors.border }]}
              value={editTitle}
              onChangeText={setEditTitle}
              placeholderTextColor={colors.mutedForeground}
            />
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 14 }]}>Description</Text>
            <TextInput
              style={[styles.textArea, { color: colors.foreground, backgroundColor: colors.card, borderColor: colors.border }]}
              value={editDesc}
              onChangeText={setEditDesc}
              multiline
              placeholderTextColor={colors.mutedForeground}
            />
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 14 }]}>Status</Text>
            <View style={styles.statusRow}>
              {STATUSES.map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => setEditStatus(s)}
                  style={[
                    styles.statusChip,
                    { borderColor: editStatus === s ? colors.primary : colors.border, backgroundColor: editStatus === s ? colors.accent : colors.card },
                  ]}
                >
                  <Text style={{ color: editStatus === s ? colors.primary : colors.mutedForeground, fontSize: 12, fontFamily: "Inter_500Medium" }}>
                    {STATUS_LABELS[s]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 14 }]}>Priority</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {(["low", "medium", "high"] as const).map((p) => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setEditPriority(p)}
                  style={[
                    styles.statusChip,
                    { borderColor: editPriority === p ? colors.primary : colors.border, backgroundColor: editPriority === p ? colors.accent : colors.card },
                  ]}
                >
                  <Text style={{ color: editPriority === p ? colors.primary : colors.mutedForeground, fontSize: 12, fontFamily: "Inter_500Medium" }}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 14 }]}>Due Date (YYYY-MM-DD)</Text>
            <TextInput
              style={[styles.textInput, { color: colors.foreground, backgroundColor: colors.card, borderColor: colors.border }]}
              value={editDue}
              onChangeText={setEditDue}
              placeholder="2025-12-31"
              placeholderTextColor={colors.mutedForeground}
            />
            <Button title="Save Changes" onPress={handleSave} loading={updateTask.isPending} style={{ marginTop: 24, marginBottom: 40 }} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function InfoRow({ icon, label, value, colors }: { icon: any; label: string; value: string; colors: any }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoLeft}>
        <Feather name={icon} size={14} color={colors.mutedForeground} />
        <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{label}</Text>
      </View>
      <Text style={[styles.infoValue, { color: colors.foreground }]} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  backBtn: { padding: 4 },
  headerTitle: { flex: 1, fontSize: 18, fontFamily: "Inter_600SemiBold" },
  headerActions: { flexDirection: "row", gap: 8 },
  iconBtn: { padding: 6 },
  container: { padding: 20, gap: 16 },
  badges: { flexDirection: "row", gap: 8 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", lineHeight: 30 },
  desc: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 },
  infoCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },
  infoLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  infoValue: { fontSize: 13, fontFamily: "Inter_500Medium", maxWidth: "60%" },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  statusRow: { flexDirection: "row", gap: 8 },
  statusChip: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: "center",
  },
  statusChipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  modal: { flex: 1 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, borderBottomWidth: 1 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  modalBody: { padding: 20 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 6 },
  textInput: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  textArea: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular", minHeight: 80, textAlignVertical: "top" },
});
