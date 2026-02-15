import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";

import { colors } from "../../src/theme/colors";
import { PAGE_PAD, gridStylesWithCols, ui } from "../../src/theme/ui";

import { createCustomer } from "../../src/storage/customers";

function clean(v: any) {
  return String(v ?? "").trim();
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        gap: 12,
      }}
    >
      <Text style={{ color: colors.text, fontSize: 16, fontWeight: "900" }}>{title}</Text>
      {children}
    </View>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={ui.label}>{label}</Text>
      {children}
    </View>
  );
}

export default function AddCustomerScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  const isWide = width >= 768; // tablet+
  const grid = useMemo(() => gridStylesWithCols(isWide ? 2 : 1, 12), [isWide]);

  const save = async () => {
    if (!clean(name)) {
      Alert.alert("Name required", "Please enter a customer name.");
      return;
    }
    const c = await createCustomer({
      name: clean(name),
      phone: clean(phone),
      email: clean(email),
      address: clean(address),
      notes: clean(notes),
    });

    // After creating, go straight to new job with this customer selected:
    router.replace(`/(drawer)/work-order/new?customerId=${encodeURIComponent(c.id)}`);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[ui.page, ui.pageWeb, { gap: 12, paddingBottom: PAGE_PAD + 24 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={{ color: colors.text, fontSize: 22, fontWeight: "900" }}>Add Customer</Text>

      <Card title="Customer Info">
        <View style={grid.container}>
          <View style={grid.item}>
            <Field label="Name *">
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Customer name"
                placeholderTextColor={colors.mutedText}
                style={ui.input}
              />
            </Field>
          </View>

          <View style={grid.item}>
            <Field label="Phone">
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="(###) ###-####"
                placeholderTextColor={colors.mutedText}
                keyboardType="phone-pad"
                style={ui.input}
              />
            </Field>
          </View>

          <View style={grid.item}>
            <Field label="Email">
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="name@email.com"
                placeholderTextColor={colors.mutedText}
                autoCapitalize="none"
                keyboardType="email-address"
                style={ui.input}
              />
            </Field>
          </View>

          <View style={grid.item}>
            <Field label="Address">
              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder="Street, City, State"
                placeholderTextColor={colors.mutedText}
                style={ui.input}
              />
            </Field>
          </View>
        </View>
      </Card>

      <Card title="Notes">
        <Field label="Notes">
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Optional"
            placeholderTextColor={colors.mutedText}
            style={[ui.input, { minHeight: 110, textAlignVertical: "top" }]}
            multiline
          />
        </Field>
      </Card>

      <View style={grid.container}>
        <View style={grid.item}>
          <Pressable onPress={() => router.back()} style={[ui.buttonGhost, { width: "100%" }]}>
            <Text style={ui.buttonGhostText}>Cancel</Text>
          </Pressable>
        </View>

        <View style={grid.item}>
          <Pressable onPress={save} style={[ui.buttonPrimary, { width: "100%" }]}>
            <Text style={ui.buttonPrimaryText}>Save</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
