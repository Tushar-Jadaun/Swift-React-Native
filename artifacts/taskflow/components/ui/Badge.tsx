import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useColors } from "@/hooks/useColors";

type BadgeVariant = "todo" | "in_progress" | "done" | "low" | "medium" | "high" | "active" | "archived" | "admin" | "manager" | "member";

interface BadgeProps {
  label: string;
  variant: BadgeVariant;
}

export function Badge({ label, variant }: BadgeProps) {
  const colors = useColors();

  const config: Record<BadgeVariant, { bg: string; text: string }> = {
    todo: { bg: colors.muted, text: colors.statusTodo },
    in_progress: { bg: colors.accent, text: colors.statusInProgress },
    done: { bg: "#DCFCE7", text: colors.statusDone },
    low: { bg: "#DCFCE7", text: colors.priorityLow },
    medium: { bg: "#FEF3C7", text: colors.priorityMedium },
    high: { bg: "#FEE2E2", text: colors.priorityHigh },
    active: { bg: "#DCFCE7", text: colors.success },
    archived: { bg: colors.muted, text: colors.mutedForeground },
    admin: { bg: "#EDE9FE", text: "#7C3AED" },
    manager: { bg: "#DBEAFE", text: colors.primary },
    member: { bg: colors.muted, text: colors.mutedForeground },
  };

  const c = config[variant] ?? { bg: colors.muted, text: colors.mutedForeground };

  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.text, { color: c.text }]}>{label}</Text>
    </View>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const labels: Record<string, string> = {
    todo: "To Do",
    in_progress: "In Progress",
    done: "Done",
  };
  return <Badge label={labels[status] ?? status} variant={status as BadgeVariant} />;
}

export function PriorityBadge({ priority }: { priority: string }) {
  const labels: Record<string, string> = {
    low: "Low",
    medium: "Medium",
    high: "High",
  };
  return <Badge label={labels[priority] ?? priority} variant={priority as BadgeVariant} />;
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
});
