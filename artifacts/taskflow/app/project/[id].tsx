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
  FlatList,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetProject,
  useListProjectTasks,
  useCreateTask,
  useDeleteProject,
  useUpdateProject,
  getListProjectsQueryKey,
  getGetProjectQueryKey,
  getListProjectTasksQueryKey,
  getGetDashboardStatsQueryKey,
} from "@workspace/api-client-react";
import { TaskCard } from "@/components/TaskCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const projectId = parseInt(id, 10);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();

  const { data: project, isLoading } = useGetProject(projectId);
  const { data: tasks, isLoading: tasksLoading } = useListProjectTasks(projectId);
  const createTask = useCreateTask();
  const deleteProject = useDeleteProject();
  const updateProject = useUpdateProject();

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState<"low" | "medium" | "high">("medium");
  const [titleErr, setTitleErr] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  function handleCreateTask() {
    if (!taskTitle.trim()) { setTitleErr("Title required"); return; }
    createTask.mutate(
      { data: { title: taskTitle.trim(), priority: taskPriority, projectId } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListProjectTasksQueryKey(projectId) });
          qc.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
          qc.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
          setShowTaskModal(false);
          setTaskTitle("");
        },
      }
    );
  }

  function handleArchive() {
    const newStatus = project?.status === "active" ? "archived" : "active";
    updateProject.mutate(
      { id: projectId, data: { status: newStatus } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListProjectsQueryKey() });
          qc.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
        },
      }
    );
  }

  function handleDelete() {
    Alert.alert("Delete Project", "All tasks will be deleted. This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteProject.mutate(
            { id: projectId },
            {
              onSuccess: () => {
                qc.invalidateQueries({ queryKey: getListProjectsQueryKey() });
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

  if (!project) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.mutedForeground }}>Project not found</Text>
      </View>
    );
  }

  const todoCount = (tasks ?? []).filter((t) => t.status === "todo").length;
  const inProgressCount = (tasks ?? []).filter((t) => t.status === "in_progress").length;
  const doneCount = (tasks ?? []).filter((t) => t.status === "done").length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>
          {project.name}
        </Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={handleArchive} style={styles.iconBtn}>
            <Feather
              name={project.status === "active" ? "archive" : "refresh-cw"}
              size={18}
              color={colors.mutedForeground}
            />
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
        <View style={styles.metaRow}>
          <Badge
            label={project.status === "active" ? "Active" : "Archived"}
            variant={project.status as "active" | "archived"}
          />
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>
            Owner: {project.ownerName}
          </Text>
        </View>

        {project.description && (
          <Text style={[styles.desc, { color: colors.mutedForeground }]}>
            {project.description}
          </Text>
        )}

        <View style={styles.statsRow}>
          <View style={[styles.stat, { backgroundColor: colors.muted }]}>
            <Text style={[styles.statVal, { color: colors.statusTodo }]}>{todoCount}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>To Do</Text>
          </View>
          <View style={[styles.stat, { backgroundColor: colors.muted }]}>
            <Text style={[styles.statVal, { color: colors.statusInProgress }]}>{inProgressCount}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>In Progress</Text>
          </View>
          <View style={[styles.stat, { backgroundColor: colors.muted }]}>
            <Text style={[styles.statVal, { color: colors.statusDone }]}>{doneCount}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Done</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Tasks</Text>
          <TouchableOpacity
            onPress={() => { setTaskTitle(""); setTitleErr(""); setShowTaskModal(true); }}
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
          >
            <Feather name="plus" size={16} color="#FFF" />
            <Text style={styles.addBtnText}>Add Task</Text>
          </TouchableOpacity>
        </View>

        {tasksLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (tasks ?? []).length === 0 ? (
          <View style={styles.emptyTasks}>
            <Feather name="check-square" size={36} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No tasks yet</Text>
          </View>
        ) : (
          (tasks ?? []).map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onPress={() =>
                router.push({ pathname: "/task/[id]", params: { id: String(task.id) } })
              }
            />
          ))
        )}

        {project.members.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: colors.foreground, marginTop: 24 }]}>
              Members ({project.memberCount})
            </Text>
            {project.members.map((m) => (
              <View
                key={m.userId}
                style={[styles.memberRow, { borderBottomColor: colors.border }]}
              >
                <View style={[styles.memberAvatar, { backgroundColor: colors.secondary }]}>
                  <Text style={[styles.memberInitial, { color: colors.primary }]}>
                    {m.name[0]?.toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.memberName, { color: colors.foreground }]}>{m.name}</Text>
                  <Text style={[styles.memberEmail, { color: colors.mutedForeground }]}>{m.email}</Text>
                </View>
                <Badge
                  label={m.memberRole}
                  variant={m.memberRole as "owner" | "manager" | "member"}
                />
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <Modal visible={showTaskModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowTaskModal(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Task</Text>
            <TouchableOpacity onPress={() => setShowTaskModal(false)}>
              <Feather name="x" size={22} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>
          <View style={styles.modalBody}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Title *</Text>
            <TextInput
              style={[styles.textInput, { color: colors.foreground, backgroundColor: colors.card, borderColor: titleErr ? colors.destructive : colors.border }]}
              value={taskTitle}
              onChangeText={(t) => { setTaskTitle(t); setTitleErr(""); }}
              placeholder="Task title"
              placeholderTextColor={colors.mutedForeground}
            />
            {titleErr ? <Text style={{ color: colors.destructive, fontSize: 12 }}>{titleErr}</Text> : null}

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 16 }]}>Priority</Text>
            <View style={styles.priorityRow}>
              {(["low", "medium", "high"] as const).map((p) => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setTaskPriority(p)}
                  style={[
                    styles.chip,
                    { borderColor: taskPriority === p ? colors.primary : colors.border, backgroundColor: taskPriority === p ? colors.accent : colors.card },
                  ]}
                >
                  <Text style={{ color: taskPriority === p ? colors.primary : colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 13 }}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Button title="Add Task" onPress={handleCreateTask} loading={createTask.isPending} style={{ marginTop: 24 }} />
          </View>
        </View>
      </Modal>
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
  container: { padding: 20, gap: 0 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  meta: { fontSize: 13, fontFamily: "Inter_400Regular" },
  desc: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, marginBottom: 16 },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 24 },
  stat: { flex: 1, borderRadius: 12, padding: 12, alignItems: "center", gap: 4 },
  statVal: { fontSize: 24, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  addBtnText: { color: "#FFF", fontSize: 13, fontFamily: "Inter_500Medium" },
  emptyTasks: { alignItems: "center", paddingVertical: 40, gap: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  memberRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  memberAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  memberInitial: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  memberName: { fontSize: 14, fontFamily: "Inter_500Medium" },
  memberEmail: { fontSize: 12, fontFamily: "Inter_400Regular" },
  modal: { flex: 1 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, borderBottomWidth: 1 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  modalBody: { padding: 20 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 6 },
  textInput: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  priorityRow: { flexDirection: "row", gap: 8 },
  chip: { flex: 1, borderWidth: 1.5, borderRadius: 8, paddingVertical: 8, alignItems: "center" },
});
