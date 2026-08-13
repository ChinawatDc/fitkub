import React from "react";
import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { pdfBrandIconPath } from "@/lib/export/pdf-fonts";

export type MonthlyReportLocale = "th" | "en";

export type MonthlyReportData = {
  locale: MonthlyReportLocale;
  year: number;
  month: number;
  displayName: string;
  avgCal: number;
  totalCal: number;
  meals: number;
  confirmed: number;
  weightStart: string | null;
  weightEnd: string | null;
  habitDays: number;
  generatedAtLabel: string;
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 48,
    paddingBottom: 56,
    paddingHorizontal: 40,
    fontSize: 11,
    color: "#1a2e24",
    fontFamily: "Sarabun",
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 28,
    borderBottomWidth: 1,
    borderBottomColor: "#047857",
    paddingBottom: 12,
  },
  headerCenter: { flex: 1, alignItems: "center" },
  brandIcon: { width: 36, height: 36, objectFit: "contain" },
  title: { fontSize: 16, fontFamily: "Sarabun", fontWeight: 700, color: "#064e3b" },
  subtitle: { fontSize: 10, marginTop: 4, color: "#57534e", fontFamily: "Sarabun" },
  spacer: { width: 36 },
  table: { marginTop: 8, borderWidth: 1, borderColor: "#d1d5db" },
  row: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  rowLast: { flexDirection: "row" },
  cellLabel: {
    width: "42%",
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: "#f4faf7",
    fontFamily: "Sarabun",
    fontWeight: 700,
    fontSize: 10,
  },
  cellValue: {
    width: "58%",
    paddingVertical: 8,
    paddingHorizontal: 10,
    fontSize: 10,
    fontFamily: "Sarabun",
  },
  footer: {
    position: "absolute",
    bottom: 28,
    right: 40,
    left: 40,
    flexDirection: "row",
    justifyContent: "flex-end",
    borderTopWidth: 1,
    borderTopColor: "#d1d5db",
    paddingTop: 8,
  },
  footerText: { fontSize: 9, color: "#57534e", textAlign: "right", fontFamily: "Sarabun" },
  disclaimer: { marginTop: 16, fontSize: 9, color: "#78716c", fontFamily: "Sarabun" },
});

function t(locale: MonthlyReportLocale, th: string, en: string) {
  return locale === "th" ? th : en;
}

export function MonthlyReportDocument({ data }: { data: MonthlyReportData }) {
  const monthLabel =
    data.locale === "th"
      ? `${data.month}/${data.year + 543}`
      : `${String(data.month).padStart(2, "0")}/${data.year}`;

  const rows: [string, string][] = [
    [t(data.locale, "ผู้ใช้", "User"), data.displayName],
    [t(data.locale, "แคลอรีเฉลี่ยต่อวัน", "Avg calories / day"), `~${data.avgCal} kcal`],
    [
      t(data.locale, "แคลอรีรวม / จำนวนมื้อ", "Total kcal / meals"),
      `${Math.round(data.totalCal)} / ${data.meals}`,
    ],
    [t(data.locale, "มื้อที่ยืนยัน", "Confirmed meals"), String(data.confirmed)],
    [
      t(data.locale, "น้ำหนักต้น → ปลายเดือน", "Weight start → end"),
      data.weightStart && data.weightEnd
        ? `${data.weightStart} → ${data.weightEnd} kg`
        : t(data.locale, "ไม่มีข้อมูล", "No data"),
    ],
    [t(data.locale, "วันที่บันทึกนิสัย", "Habit log days"), String(data.habitDays)],
  ];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.spacer} />
          <View style={styles.headerCenter}>
            <Text style={styles.title}>
              {t(data.locale, "สรุปรายเดือน FitKub", "FitKub Monthly Report")}
            </Text>
            <Text style={styles.subtitle}>{monthLabel}</Text>
          </View>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image */}
          <Image src={pdfBrandIconPath()} style={styles.brandIcon} />
        </View>

        <View style={styles.table}>
          {rows.map(([label, value], i) => (
            <View key={label} style={i === rows.length - 1 ? styles.rowLast : styles.row}>
              <Text style={styles.cellLabel}>{label}</Text>
              <Text style={styles.cellValue}>{value}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.disclaimer}>
          {t(
            data.locale,
            "ตัวเลขโภชนาการเป็นประมาณการ — ข้อมูลของคุณเอง อย่าแชร์หากอ่อนไหว",
            "Nutrition figures are estimates — your private data; do not share if sensitive.",
          )}
        </Text>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {data.generatedAtLabel}
            {"\n"}
            {t(data.locale, "ฟิตครับ", "FitKub")}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
