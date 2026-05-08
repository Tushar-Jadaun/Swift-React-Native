import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { Badge } from "./ui/Badge";
import type { Project } from "@workspace/api-client-react";

interface ProjectCardProps {
  project: Project;
  onPress: () => void;
}

export function ProjectCard({ project, onPress }: ProjectCardProps) {
  const colors = useColors();

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
    >
      <View style={styles.header}>
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: colors.secondary },
          ]}
        >
          <Feather name="folder" size={20} color={colors.primary} />
        </View>
        <Badge
          label={project.status === "active" ? "Active" : "Archived"}
          variant={project.status as "active" | "archived"}
        />
      </View>

      <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
        {project.name}
      </Text>
      {project.description && (
        <Text style={[styles.desc, { color: colors.mutedForeground }]} numberOfLines={2}>
          {project.description}
        </Text>
      )}

      <View style={styles.footer}>
        <View style={styles.stat}>
          <Feather name="check-square" size={13} color={colors.mutedForeground} />
          <Text style={[styles.statText, { color: colors.mutedForeground }]}>
            {project.taskCount} tasks
          </Text>
        </View>
        <View style={styles.stat}>
          <Feather name="users" size={13} color={colors.mutedForeground} />
          <Text style={[styles.statText, { color: colors.mutedForeground }]}>
            {project.memberCount} members
          </Text>
        </View>
        <View style={styles.stat}>
          <Feather name="user" size={13} color={colors.mutedForeground} />
          <Text style={[styles.statText, { color: colors.mutedForeground }]}>
            {project.ownerName}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  desc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  footer: { flexDirection: "row", gap: 14, flexWrap: "wrap" },
  stat: { flexDirection: "row", alignItems: "center", gap: 4 },
  statText: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
