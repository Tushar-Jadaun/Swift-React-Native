import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { StatusBadge, PriorityBadge } from "./ui/Badge";
import type { Task } from "@workspace/api-client-react";

interface TaskCardProps {
  task: Task;
  onPress: () => void;
  onStatusChange?: (status: string) => void;
}

export function TaskCard({ task, onPress, onStatusChange }: TaskCardProps) {
  const colors = useColors();

  const isOverdue =
    task.dueDate &&
    task.dueDate < new Date().toISOString().split("T")[0]! &&
    task.status !== "done";

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
    >
      <View style={styles.header}>
        <View style={styles.badges}>
          <PriorityBadge priority={task.priority} />
          <StatusBadge status={task.status} />
        </View>
        {onStatusChange && task.status !== "done" && (
          <TouchableOpacity
            onPress={() =>
              onStatusChange(task.status === "todo" ? "in_progress" : "done")
            }
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name={task.status === "todo" ? "play" : "check-circle"}
              size={18}
              color={task.status === "todo" ? colors.statusInProgress : colors.statusDone}
            />
          </TouchableOpacity>
        )}
      </View>

      <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={2}>
        {task.title}
      </Text>

      <View style={styles.meta}>
        <View style={styles.metaRow}>
          <Feather name="folder" size={12} color={colors.mutedForeground} />
          <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
            {task.projectName}
          </Text>
        </View>
        {task.dueDate && (
          <View style={styles.metaRow}>
            <Feather
              name="calendar"
              size={12}
              color={isOverdue ? colors.destructive : colors.mutedForeground}
            />
            <Text
              style={[
                styles.metaText,
                { color: isOverdue ? colors.destructive : colors.mutedForeground },
              ]}
            >
              {task.dueDate}
            </Text>
          </View>
        )}
        {task.assigneeName && (
          <View style={styles.metaRow}>
            <Feather name="user" size={12} color={colors.mutedForeground} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {task.assigneeName}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  badges: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  title: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    lineHeight: 22,
  },
  meta: { flexDirection: "row", gap: 12, flexWrap: "wrap" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
