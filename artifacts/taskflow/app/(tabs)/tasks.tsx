import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Platform,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListMyTasks,
  useCreateTask,
  useUpdateTask,
  useListProjects,
  getListMyTasksQueryKey,
  getGetDashboardStatsQueryKey,
} from "@workspace/api-client-react";
import { TaskCard } from "@/components/TaskCard";
import { Button } from "@/components/ui/Button";
import { router } from "expo-router";
import type { Task } from "@workspace/api-client-react";

type FilterStatus = "all" | "todo" | "in_progress" | "done";

const FILTER_OPTIONS: { value: FilterStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "done", label: "Done" },
];

export default function TasksScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { data: tasks, isLoading, refetch, isRefetching } = useListMyTasks();
  const { data: projects } = useListProjects();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();

  const [filter, setFilter] = useState<FilterStatus>("all");
  const [showModal, setShowModal] = useState(false);
  const [tTitle, setTTitle] = useState("");
  const [tDesc, setTDesc] = useState("");
  const [tPriority, setTPriority] = useState<"low" | "medium" | "high">("medium");
  const [tProjectId, setTProjectId] = useState<number | null>(null);
  const [titleErr, setTitleErr] = useState("");
  const [projectErr, setProjectErr] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const filtered = (tasks ?? []).filter(
    (t) => filter === "all" || t.status === filter
  );

  function openCreate() {
    setTTitle(""); setTDesc(""); setTPriority("medium");
    setTProjectId(projects?.[0]?.id ?? null);
    setTitleErr(""); setProjectErr("");
    setShowModal(true);
  }

  function handleCreate() {
    if (!tTitle.trim()) { setTitleErr("Title is required"); return; }
    if (!tProjectId) { setProjectErr("Select a project"); return; }
    createTask.mutate(
      { data: { title: tTitle.trim(), description: tDesc.trim(), priority: tPriority, projectId: tProjectId } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListMyTasksQueryKey() });
          qc.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
          setShowModal(false);
        },
        onError: () => Alert.alert("Error", "Failed to create task"),
      }
    );
  }

  function handleStatusChange(task: Task, newStatus: string) {
    updateTask.mutate(
      { id: task.id, data: { status: newStatus as Task["status"] } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListMyTasksQueryKey() });
          qc.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        },
      }
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: topPad + 16, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>My Tasks</Text>
        <TouchableOpacity
          onPress={openCreate}
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
        >
          <Feather name="plus" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.filterBar, { borderBottomColor: colors.border }]}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {FILTER_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            onPress={() => setFilter(opt.value)}
            style={[
              styles.filterChip,
              {
                backgroundColor: filter === opt.value ? colors.primary : colors.muted,
              },
            ]}
          >
            <Text
              style={[
                styles.filterText,
                { color: filter === opt.value ? "#FFF" : colors.mutedForeground },
              ]}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TaskCard
              task={item}
              onPress={() =>
                router.push({ pathname: "/task/[id]", params: { id: String(item.id) } })
              }
              onStatusChange={(status) => handleStatusChange(item, status)}
            />
          )}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 },
          ]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!(filtered.length > 0)}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="check-square" size={48} color={colors.border} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                {filter === "all" ? "No tasks yet" : `No ${filter.replace("_", " ")} tasks`}
              </Text>
              {filter === "all" && (
                <Button title="Create Task" onPress={openCreate} style={{ marginTop: 16 }} />
              )}
            </View>
          }
        />
      )}

      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowModal(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Task</Text>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <Feather name="x" size={22} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Title *</Text>
            <TextInput
              style={[styles.textInput, { color: colors.foreground, backgroundColor: colors.card, borderColor: titleErr ? colors.destructive : colors.border }]}
              value={tTitle}
              onChangeText={(t) => { setTTitle(t); setTitleErr(""); }}
              placeholder="Task title"
              placeholderTextColor={colors.mutedForeground}
            />
            {titleErr ? <Text style={{ color: colors.destructive, fontSize: 12 }}>{titleErr}</Text> : null}

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 16 }]}>Description</Text>
            <TextInput
              style={[styles.textArea, { color: colors.foreground, backgroundColor: colors.card, borderColor: colors.border }]}
              value={tDesc}
              onChangeText={setTDesc}
              placeholder="Optional description"
              placeholderTextColor={colors.mutedForeground}
              multiline
            />

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 16 }]}>Priority</Text>
            <View style={styles.row}>
              {(["low", "medium", "high"] as const).map((p) => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setTPriority(p)}
                  style={[
                    styles.chip,
                    {
                      borderColor: tPriority === p ? colors.primary : colors.border,
                      backgroundColor: tPriority === p ? colors.accent : colors.card,
                    },
                  ]}
                >
                  <Text style={{ color: tPriority === p ? colors.primary : colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 13 }}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground, marginTop: 16 }]}>Project *</Text>
            {(projects ?? []).map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => { setTProjectId(p.id); setProjectErr(""); }}
                style={[
                  styles.projectOption,
                  {
                    borderColor: tProjectId === p.id ? colors.primary : colors.border,
                    backgroundColor: tProjectId === p.id ? colors.accent : colors.card,
                  },
                ]}
              >
                <Feather name="folder" size={14} color={tProjectId === p.id ? colors.primary : colors.mutedForeground} />
                <Text style={{ color: tProjectId === p.id ? colors.primary : colors.foreground, fontFamily: "Inter_400Regular", fontSize: 14, flex: 1 }}>
                  {p.name}
                </Text>
                {tProjectId === p.id && <Feather name="check" size={14} color={colors.primary} />}
              </TouchableOpacity>
            ))}
            {projectErr ? <Text style={{ color: colors.destructive, fontSize: 12 }}>{projectErr}</Text> : null}
            {(projects ?? []).length === 0 && (
              <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
                Create a project first
              </Text>
            )}

            <Button
              title="Create Task"
              onPress={handleCreate}
              loading={createTask.isPending}
              style={{ marginTop: 24, marginBottom: 40 }}
              disabled={(projects ?? []).length === 0}
            />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBar: { flexGrow: 0, paddingVertical: 12, borderBottomWidth: 1 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  list: { padding: 20 },
  empty: { alignItems: "center", paddingTop: 80, gap: 8 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  modalBody: { padding: 20 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 6 },
  textInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    minHeight: 80,
    textAlignVertical: "top",
  },
  row: { flexDirection: "row", gap: 8 },
  chip: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
  },
  projectOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
});
