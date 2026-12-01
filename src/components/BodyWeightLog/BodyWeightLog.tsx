import { BodyWeightChart } from "@/components/BodyWeightChart/BodyWeightChart";
import { BodyWeightDatePicker } from "@/components/BodyWeightDatePicker/BodyWeightDatePicker";
import { useDialog } from "@/components/ConfirmDialog/DialogProvider";
import { ScalePressable } from "@/components/ScalePressable/ScalePressable";
import {
  Action,
  Heading,
  Panel,
} from "@/components/ScreenControls/ScreenControls";
import { ThemeSheet } from "@/components/ThemeSheet/ThemeSheet";
import { Text, TextInput } from "@/components/Typography/Typography";
import { useBodyWeight } from "@/hooks/useBodyWeight";
import { useTheme } from "@/theme/ThemeContext";
import { measurementFields, type BodyWeightEntry } from "@/types/bodyWeight";
import { dateKey, formatWorkoutDate, todayInputDate } from "@/utils/date";
import { displayNumber } from "@/utils/stats";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

export function BodyWeightLog() {
  const colors = useTheme(),
    dialog = useDialog();
  const { entries, error, save: saveEntry, remove, pending } = useBodyWeight();
  const [form, setForm] = useState<{
    original: BodyWeightEntry | null;
    date: string;
    value: string;
  } | null>(null);
  const [selected, setSelected] = useState(0),
    [expanded, setExpanded] = useState(false);
  const [screenFocused, setScreenFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setScreenFocused(true);
      return () => setScreenFocused(false);
    }, []),
  );
  const [formError, setFormError] = useState(""),
    [duplicate, setDuplicate] = useState<BodyWeightEntry | null>(null);
  const field = measurementFields[selected];
  const measured = entries.filter((entry) => entry[field.key] !== null);
  const openForm = (original: BodyWeightEntry | null) => {
    setForm({
      original,
      date: original ? dateKey(original.date) : todayInputDate(),
      value: original?.[field.key] != null ? String(original[field.key]) : "",
    });
    setFormError("");
    setDuplicate(null);
  };
  const save = async () => {
    if (!form || pending) return;
    const date = dateKey(form.date),
      text = form.value.trim().replace(",", "."),
      value = Number(text);
    if (!date || date > todayInputDate()) {
      setFormError("Выберите дату не позже сегодняшней");
      return;
    }
    if (
      !text ||
      !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) ||
      !Number.isFinite(value) ||
      value <= 0
    ) {
      setFormError("Введите значение больше нуля");
      return;
    }
    if (
      form.original &&
      dateKey(form.original.date) === date &&
      form.original[field.key] === value
    ) {
      setForm(null);
      return;
    }
    const existing = entries.find(
      (entry) =>
        entry.id !== form.original?.id &&
        dateKey(entry.date) === date &&
        entry[field.key] !== null,
    );
    if (existing) {
      setDuplicate(existing);
      setFormError("На эту дату уже есть замер этого показателя");
      return;
    }
    try {
      await saveEntry({ date, value, field: field.key, id: form.original?.id });
      setForm(null);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Не удалось сохранить замер",
      );
    }
  };
  const confirmDelete = (entry: BodyWeightEntry) =>
    dialog.show({
      title: "Удалить замер?",
      message: `${field.label}: ${displayNumber(entry[field.key]!)} ${field.unit}, ${formatWorkoutDate(entry.date)}`,
      buttons: [
        { text: "Отмена", style: "cancel" },
        {
          text: "Удалить",
          style: "destructive",
          onPress: async () => {
            try {
              await remove({ id: entry.id, field: field.key });
            } catch {
              dialog.show({
                title: "Не удалось удалить замер",
                message: "Попробуйте ещё раз.",
              });
            }
          },
        },
      ],
    });
  return (
    <>
      <Panel>
        <View style={styles.header}>
          <Heading>Замеры тела</Heading>
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Открыть модель тела"
            onPress={() => router.push("/body-measurements" as Href)}
            style={styles.icon}
          >
            <Ionicons
              name="body-outline"
              size={24}
              color={colors.textPrimary}
            />
          </ScalePressable>
        </View>
        {!!error && (
          <Text accessibilityRole="alert" style={{ color: colors.danger }}>
            {error}
          </Text>
        )}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabs}
        >
          {measurementFields.map((item, index) => (
            <ScalePressable
              key={item.key}
              accessibilityRole="button"
              accessibilityState={{ selected: selected === index }}
              onPress={() => setSelected(index)}
              style={[
                styles.tab,
                {
                  backgroundColor:
                    selected === index ? colors.accent : colors.surfaceElevated,
                },
              ]}
            >
              <Text
                style={{
                  color:
                    selected === index
                      ? colors.textInverse
                      : colors.textPrimary,
                }}
              >
                {item.label}
              </Text>
            </ScalePressable>
          ))}
        </ScrollView>
        <BodyWeightChart entries={entries} colors={colors} field={field.key} />
        <View style={styles.actions}>
          <Action
            grow
            selected
            title="Добавить замер"
            disabled={pending}
            onPress={() => openForm(null)}
          />
          {!!measured.length && (
            <Action
              grow
              title={
                expanded ? "Скрыть историю" : `История (${measured.length})`
              }
              onPress={() => setExpanded(!expanded)}
            />
          )}
        </View>
        {expanded &&
          measured.map((entry) => (
            <View
              key={entry.id}
              style={[styles.entry, { borderTopColor: colors.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textPrimary }}>
                  {displayNumber(entry[field.key]!)} {field.unit}
                </Text>
                <Text style={{ color: colors.textSecondary }}>
                  {formatWorkoutDate(entry.date)}
                </Text>
              </View>
              <ScalePressable
                accessibilityRole="button"
                accessibilityLabel={`Изменить замер за ${formatWorkoutDate(entry.date)}`}
                onPress={() => openForm(entry)}
                style={styles.icon}
              >
                <Ionicons
                  name="create-outline"
                  size={21}
                  color={colors.textPrimary}
                />
              </ScalePressable>
              <ScalePressable
                accessibilityRole="button"
                accessibilityLabel={`Удалить замер за ${formatWorkoutDate(entry.date)}`}
                onPress={() => confirmDelete(entry)}
                style={styles.icon}
              >
                <Ionicons
                  name="trash-outline"
                  size={20}
                  color={colors.danger}
                />
              </ScalePressable>
            </View>
          ))}
      </Panel>
      {form && screenFocused && (
        <ThemeSheet onClose={() => setForm(null)}>
          <View style={styles.header}>
            <Heading>
              {form.original ? "Изменить замер" : "Новый замер"}
            </Heading>
            <ScalePressable
              accessibilityRole="button"
              accessibilityLabel="Открыть модель тела"
              onPress={() => {
                setScreenFocused(false);
                router.push("/body-measurements" as Href);
              }}
              style={styles.icon}
            >
              <Ionicons
                name="body-outline"
                size={24}
                color={colors.textPrimary}
              />
            </ScalePressable>
          </View>
          <View style={{ gap: 6 }}>
            <Text style={{ color: colors.textSecondary }}>
              {field.label}, {field.unit}
            </Text>
            <TextInput
              accessibilityLabel={`${field.label}, ${field.unit}`}
              value={form.value}
              placeholder="Не указан"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
              editable={!pending}
              onChangeText={(value) => {
                setForm({ ...form, value });
                setFormError("");
              }}
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                },
              ]}
            />
          </View>
          <BodyWeightDatePicker
            value={form.date}
            disabled={pending}
            onChange={(date) => {
              setForm({ ...form, date });
              setDuplicate(null);
              setFormError("");
            }}
          />
          {!!formError && (
            <Text accessibilityRole="alert" style={{ color: colors.danger }}>
              {formError}
            </Text>
          )}
          {duplicate && (
            <Action
              title="Открыть существующий замер"
              onPress={() => openForm(duplicate)}
            />
          )}
          <View style={styles.actions}>
            <Action
              grow
              title="Отмена"
              disabled={pending}
              onPress={() => setForm(null)}
            />
            <Action
              grow
              selected
              title={pending ? "Сохраняем…" : "Сохранить"}
              disabled={pending}
              onPress={save}
            />
          </View>
        </ThemeSheet>
      )}
    </>
  );
}
const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  actions: { flexDirection: "row", gap: 8 },
  tabs: { gap: 8 },
  tab: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12 },
  input: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 24,
  },
  entry: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 6,
  },
  icon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
