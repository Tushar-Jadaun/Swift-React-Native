import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useGetDashboardStats } from "@workspace/api-client-react";
import { StatCard } from "@/components/StatCard";
import { TaskCard } from "@/components/TaskCard";
import { router } from "expo-router";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { data: stats, isLoading, refetch, isRefetching } = useGetDashboardStats();

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.container, { paddingTop: topPad + 16 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={refetch}
          tintColor={colors.primary}
        />
      }
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            {greeting()},
          </Text>
          <Text style={[styles.name, { color: colors.foreground }]}>
            {user?.name ?? "…"}
          </Text>
        </View>
        <View
          style={[styles.roleBadge, { backgroundColor: colors.secondary }]}
        >
          <Text style={[styles.roleText, { color: colors.primary }]}>
            {user?.role ?? ""}
          </Text>
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : stats ? (
        <>
          {stats.overdueCount > 0 && (
            <View
              style={[
                styles.alert,
                { backgroundColor: "#FEE2E2", borderColor: colors.destructive + "40" },
              ]}
            >
              <Text style={[styles.alertText, { color: colors.destructive }]}>
                ⚠ {stats.overdueCount} overdue task{stats.overdueCount !== 1 ? "s" : ""}
              </Text>
            </View>
          )}

          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Overview</Text>
          <View style={styles.statsRow}>
            <StatCard
              title="Projects"
              value={stats.totalProjects}
              icon="folder"
              color={colors.primary}
            />
            <StatCard
              title="My Tasks"
              value={stats.totalTasks}
              icon="check-square"
              color={colors.success}
            />
          </View>
          <View style={styles.statsRow}>
            <StatCard
              title="To Do"
              value={stats.tasksByStatus.todo}
              icon="circle"
              color={colors.statusTodo}
            />
            <StatCard
              title="In Progress"
              value={stats.tasksByStatus.in_progress}
              icon="play"
              color={colors.statusInProgress}
            />
            <StatCard
              title="Done"
              value={stats.tasksByStatus.done}
              icon="check"
              color={colors.statusDone}
            />
          </View>

          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Priority breakdown
          </Text>
          <View style={styles.statsRow}>
            <StatCard
              title="High"
              value={stats.tasksByPriority.high}
              icon="alert-circle"
              color={colors.priorityHigh}
            />
            <StatCard
              title="Medium"
              value={stats.tasksByPriority.medium}
              icon="alert-triangle"
              color={colors.priorityMedium}
            />
            <StatCard
              title="Low"
              value={stats.tasksByPriority.low}
              icon="info"
              color={colors.priorityLow}
            />
          </View>

          {stats.recentTasks.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                Recent tasks
              </Text>
              {stats.recentTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onPress={() =>
                    router.push({
                      pathname: "/task/[id]",
                      params: { id: String(task.id) },
                    })
                  }
                />
              ))}
            </>
          )}
        </>
      ) : null}

      <View style={{ height: Platform.OS === "web" ? 34 : insets.bottom + 20 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 0 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  greeting: { fontSize: 14, fontFamily: "Inter_400Regular" },
  name: { fontSize: 24, fontFamily: "Inter_700Bold", marginTop: 2 },
  roleBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  roleText: { fontSize: 12, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" },
  sectionTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 12,
    marginTop: 20,
  },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  alert: {
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  alertText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
