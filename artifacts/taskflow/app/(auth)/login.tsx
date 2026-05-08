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
import { useLogin } from "@workspace/api-client-react";
import type { AuthUser } from "@/context/AuthContext";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const loginMutation = useLogin();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  function validate() {
    const errs: typeof errors = {};
    if (!email) errs.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = "Invalid email address";
    if (!password) errs.password = "Password is required";
    else if (password.length < 6) errs.password = "At least 6 characters";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleLogin() {
    if (!validate()) return;
    loginMutation.mutate(
      { data: { email: email.toLowerCase().trim(), password } },
      {
        onSuccess: async (data) => {
          await login(data.token, data.user as AuthUser);
          router.replace("/(tabs)/");
        },
        onError: () => {
          setErrors({ password: "Invalid email or password" });
        },
      }
    );
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.container, { paddingTop: topPad + 40 }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.logoWrap, { backgroundColor: colors.primary }]}>
        <Feather name="zap" size={28} color="#FFF" />
      </View>

      <Text style={[styles.title, { color: colors.foreground }]}>Welcome back</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        Sign in to your TaskFlow account
      </Text>

      <View style={styles.form}>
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
          placeholder="Your password"
          value={password}
          onChangeText={setPassword}
          leftIcon="lock"
          secureToggle
          error={errors.password}
        />
        <Button
          title="Sign In"
          onPress={handleLogin}
          loading={loginMutation.isPending}
          style={{ marginTop: 8 }}
        />
      </View>

      <TouchableOpacity onPress={() => router.push("/(auth)/register")} style={styles.link}>
        <Text style={[styles.linkText, { color: colors.mutedForeground }]}>
          Don't have an account?{" "}
          <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>
            Sign Up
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
    fontSize: 28,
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
  link: { marginTop: 24 },
  linkText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
