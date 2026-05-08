import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  TouchableOpacity,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useRegister } from "@workspace/api-client-react";
import type { AuthUser } from "@/context/AuthContext";

type RoleOption = "admin" | "manager" | "member";

const ROLES: { value: RoleOption; label: string; desc: string }[] = [
  { value: "admin", label: "Admin", desc: "Full access" },
  { value: "manager", label: "Manager", desc: "Manage projects & teams" },
  { value: "member", label: "Member", desc: "Work on tasks" },
];

export default function RegisterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const registerMutation = useRegister();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RoleOption>("member");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate() {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Name is required";
    if (!email) errs.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = "Invalid email address";
    if (!password) errs.password = "Password is required";
    else if (password.length < 6) errs.password = "At least 6 characters";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleRegister() {
    if (!validate()) return;
    registerMutation.mutate(
      { data: { name: name.trim(), email: email.toLowerCase().trim(), password, role } },
      {
        onSuccess: async (data) => {
          await login(data.token, data.user as AuthUser);
          router.replace("/(tabs)/");
        },
        onError: (err: any) => {
          const msg = err?.data?.error ?? "Registration failed";
          setErrors({ email: msg });
        },
      }
    );
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.container, { paddingTop: topPad + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.logoWrap, { backgroundColor: colors.primary }]}>
        <Feather name="zap" size={28} color="#FFF" />
      </View>

      <Text style={[styles.title, { color: colors.foreground }]}>Create account</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        Join your team on TaskFlow
      </Text>

      <View style={styles.form}>
        <Input
          label="Full Name"
          placeholder="John Doe"
          value={name}
          onChangeText={setName}
          leftIcon="user"
          error={errors.name}
        />
        <Input
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          leftIcon="mail"
          error={errors.email}
        />
        <Input
          label="Password"
          placeholder="Min 6 characters"
          value={password}
          onChangeText={setPassword}
          leftIcon="lock"
          secureToggle
          error={errors.password}
        />

        <View style={styles.roleSection}>
          <Text style={[styles.roleLabel, { color: colors.mutedForeground }]}>Role</Text>
          <View style={styles.roles}>
            {ROLES.map((r) => (
              <TouchableOpacity
                key={r.value}
                onPress={() => setRole(r.value)}
                style={[
                  styles.roleOption,
                  {
                    borderColor: role === r.value ? colors.primary : colors.border,
                    backgroundColor: role === r.value ? colors.accent : colors.card,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.roleOptionLabel,
                    { color: role === r.value ? colors.primary : colors.foreground },
                  ]}
                >
                  {r.label}
                </Text>
                <Text style={[styles.roleOptionDesc, { color: colors.mutedForeground }]}>
                  {r.desc}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Button
          title="Create Account"
          onPress={handleRegister}
          loading={registerMutation.isPending}
          style={{ marginTop: 8 }}
        />
      </View>

      <TouchableOpacity onPress={() => router.back()} style={styles.link}>
        <Text style={[styles.linkText, { color: colors.mutedForeground }]}>
          Already have an account?{" "}
          <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>
            Sign In
          </Text>
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 4,
    alignItems: "center",
    paddingBottom: 60,
  },
  logoWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    marginBottom: 6,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginBottom: 32,
  },
  form: { width: "100%", gap: 16 },
  roleSection: { gap: 8 },
  roleLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  roles: { flexDirection: "row", gap: 8 },
  roleOption: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 10,
    gap: 2,
  },
  roleOptionLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  roleOptionDesc: { fontSize: 11, fontFamily: "Inter_400Regular" },
  link: { marginTop: 24 },
  linkText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
