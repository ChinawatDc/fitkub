import { env } from "@/lib/env";
import { getAppBaseUrl } from "@/lib/utils";

const MINT = "#047857";
const FOAM = "#F4FAF7";
const INK = "#1A2E24";
const MUTED = "#57534E";
const WHITE = "#FFFFFF";
const PEACH = "#FDEEE6";
const PEACH_INK = "#9A3412";

type FlexUriAction = { type: "uri"; label: string; uri: string };

type FlexText = {
  type: "text";
  text: string;
  wrap?: boolean;
  weight?: "regular" | "bold";
  size?: string;
  color?: string;
  align?: string;
  margin?: string;
  flex?: number;
};

type FlexButton = {
  type: "button";
  style?: "primary" | "secondary" | "link";
  color?: string;
  height?: "sm" | "md";
  action: FlexUriAction;
};

type FlexSeparator = { type: "separator"; margin?: string; color?: string };

type FlexBox = {
  type: "box";
  layout: "vertical" | "horizontal" | "baseline";
  contents: FlexComponent[];
  spacing?: string;
  paddingAll?: string;
  paddingTop?: string;
  paddingBottom?: string;
  backgroundColor?: string;
  cornerRadius?: string;
  margin?: string;
  flex?: number;
  justifyContent?: string;
  alignItems?: string;
};

type FlexImage = {
  type: "image";
  url: string;
  size?: string;
  aspectRatio?: string;
  aspectMode?: "cover" | "fit";
};

type FlexComponent = FlexText | FlexButton | FlexBox | FlexSeparator | FlexImage;

export type FlexBubble = {
  type: "bubble";
  size?: "nano" | "micro" | "kilo" | "mega" | "giga";
  hero?: FlexImage;
  header?: FlexBox;
  body?: FlexBox;
  footer?: FlexBox;
};

export type LineFlexMessage = {
  type: "flex";
  altText: string;
  contents: FlexBubble;
};

function header(kicker: string, title: string): FlexBox {
  return {
    type: "box",
    layout: "vertical",
    backgroundColor: MINT,
    paddingAll: "20px",
    spacing: "sm",
    contents: [
      { type: "text", text: kicker, color: "#D1FAE5", size: "sm" },
      {
        type: "text",
        text: title,
        color: WHITE,
        size: "xl",
        weight: "bold",
        wrap: true,
      },
    ],
  };
}

function bodyText(text: string): FlexBox {
  return {
    type: "box",
    layout: "vertical",
    backgroundColor: FOAM,
    paddingAll: "20px",
    contents: [
      { type: "text", text, wrap: true, color: INK, size: "sm" },
    ],
  };
}

function footerButtons(actions: FlexUriAction[]): FlexBox {
  return {
    type: "box",
    layout: "vertical",
    spacing: "sm",
    paddingAll: "16px",
    paddingTop: "8px",
    backgroundColor: FOAM,
    contents: actions.map((action, i) => ({
      type: "button",
      style: i === 0 ? "primary" : "secondary",
      color: i === 0 ? MINT : undefined,
      height: "sm",
      action,
    })),
  };
}

function bubble(
  altText: string,
  title: string,
  body: string,
  actions: FlexUriAction[],
  kicker = "ฟิตครับ",
): LineFlexMessage {
  return {
    type: "flex",
    altText,
    contents: {
      type: "bubble",
      size: "mega",
      header: header(kicker, title),
      body: bodyText(body),
      footer: footerButtons(actions),
    },
  };
}

export function verifyButtonsMessage(text: string, verifyUrl: string): LineFlexMessage {
  return bubble(
    "ยืนยันกลุ่ม FitKub",
    "ยืนยันกลุ่ม",
    text,
    [{ type: "uri", label: "ยืนยันกลุ่ม", uri: verifyUrl }],
  );
}

export function welcomeMemberButtonsMessage(
  groupDbId: string,
  baseUrl = getAppBaseUrl(),
): LineFlexMessage {
  const addFriend =
    env.lineOaAddFriendUrl || `${baseUrl}/liff/onboarding`;
  const joinUrl = `${baseUrl}/liff/verify?group_id=${groupDbId}`;
  return bubble(
    "ยินดีต้อนรับ FitKub",
    "ตั้งค่าในแชทส่วนตัว",
    "ยินดีต้อนรับ!\n1) กดเข้าร่วมกลุ่ม (ผูกบัญชี)\n2) เพิ่มเพื่อน FitKub\n3) ตั้งโปรไฟล์ในแชทส่วนตัว — แล้วค่อยส่งรูปอาหารในแชทส่วนตัว",
    [
      { type: "uri", label: "เข้าร่วมกลุ่ม", uri: joinUrl },
      { type: "uri", label: "เพิ่มเพื่อน FitKub", uri: addFriend },
      { type: "uri", label: "ตั้งโปรไฟล์", uri: `${baseUrl}/liff/onboarding` },
    ],
  );
}

export function groupReadyButtonsMessage(
  groupDbId: string,
  baseUrl = getAppBaseUrl(),
): LineFlexMessage {
  const addFriend =
    env.lineOaAddFriendUrl || `${baseUrl}/liff/onboarding`;
  const joinUrl = `${baseUrl}/liff/verify?group_id=${groupDbId}`;
  return bubble(
    "กลุ่ม FitKub พร้อมใช้",
    "กลุ่มพร้อมใช้แล้ว",
    "กลุ่มพร้อมใช้แล้ว!\nสมาชิกทุกคนกด「เข้าร่วมกลุ่ม」จากนั้นเพิ่มเพื่อนบอทและตั้งโปรไฟล์ในแชทส่วนตัว (ส่งรูปที่แชทส่วนตัว ไม่ใช่ในกลุ่ม)",
    [
      { type: "uri", label: "เข้าร่วมกลุ่ม", uri: joinUrl },
      { type: "uri", label: "เพิ่มเพื่อน FitKub", uri: addFriend },
      { type: "uri", label: "ตั้งโปรไฟล์", uri: `${baseUrl}/liff/onboarding` },
    ],
  );
}

export function dmOnboardingButtonsMessage(baseUrl = getAppBaseUrl()): LineFlexMessage {
  return bubble(
    "ตั้งโปรไฟล์ FitKub",
    "เริ่มใช้งาน",
    "ตั้งโปรไฟล์เพื่อคำนวณแคลอรี/วันและรับแผนมื้อในแชทนี้",
    [
      { type: "uri", label: "ตั้งโปรไฟล์", uri: `${baseUrl}/liff/onboarding` },
      { type: "uri", label: "เปิดวันนี้", uri: `${baseUrl}/liff/dashboard` },
    ],
  );
}

/** DM-only shortcut for users with users.is_admin. */
export function adminOpenButtonsMessage(baseUrl = getAppBaseUrl()): LineFlexMessage {
  return bubble(
    "แอดมิน FitKub",
    "เปิดหลังบ้าน",
    "เปิดหน้าแอดมินใน LIFF — จัดการกลุ่ม ผู้ใช้ สลิป และ cron",
    [{ type: "uri", label: "เปิดแอดมิน", uri: `${baseUrl}/liff/admin` }],
  );
}

const mealLabel: Record<string, string> = {
  breakfast: "เช้า",
  lunch: "กลางวัน",
  dinner: "เย็น",
  snack: "ของว่าง",
};

const confidenceLabel: Record<string, string> = {
  low: "ต่ำ",
  medium: "ปานกลาง",
  high: "สูง",
};

export function dailyPlanFlexMessage(input: {
  displayName: string;
  calorieBudget: number;
  tdee: number;
  meals: Array<{ meal_type: string; suggestion: string; calories: number; suggested_time?: string }>;
  workouts: Array<{ title: string; detail: string; minutes: number }>;
  eatingStyleLabel?: string | null;
  ifWindow?: { start: string; end: string; protocol: string } | null;
  dashboardUrl: string;
}): LineFlexMessage {
  const mealLines = input.meals
    .slice(0, 4)
    .map((m) => {
      const label = mealLabel[m.meal_type] || m.meal_type;
      const time = m.suggested_time ? ` ${m.suggested_time}` : "";
      return `${label}${time}: ${m.suggestion} (~${m.calories})`;
    })
    .join("\n");
  const workoutLines = input.workouts
    .slice(0, 3)
    .map((w) => `${w.title} ${w.minutes} นาที — ${w.detail}`)
    .join("\n");

  const styleBits: string[] = [];
  if (input.eatingStyleLabel) styleBits.push(input.eatingStyleLabel);
  if (input.ifWindow) {
    styleBits.push(`IF ${input.ifWindow.protocol} ${input.ifWindow.start}–${input.ifWindow.end}`);
  }

  const rows: FlexComponent[] = [
    {
      type: "text",
      text: input.displayName,
      weight: "bold",
      size: "xl",
      color: INK,
      wrap: true,
    },
    {
      type: "text",
      text: `แคลอรี/วัน ~${input.calorieBudget} kcal · TDEE ~${input.tdee}`,
      size: "sm",
      color: MUTED,
      margin: "sm",
      wrap: true,
    },
  ];

  if (styleBits.length) {
    rows.push({
      type: "text",
      text: styleBits.join(" · "),
      size: "sm",
      color: MINT,
      margin: "sm",
      wrap: true,
      weight: "bold",
    });
  }

  rows.push(
    {
      type: "text",
      text: "แนะนำมื้อ (ประมาณการ)",
      weight: "bold",
      size: "sm",
      color: MINT,
      margin: "lg",
    },
    {
      type: "text",
      text: mealLines || "—",
      size: "sm",
      color: INK,
      wrap: true,
      margin: "sm",
    },
    {
      type: "text",
      text: "ออกกำลังกาย",
      weight: "bold",
      size: "sm",
      color: MINT,
      margin: "lg",
    },
    {
      type: "text",
      text: workoutLines || "—",
      size: "sm",
      color: INK,
      wrap: true,
      margin: "sm",
    },
    {
      type: "box",
      layout: "vertical",
      margin: "lg",
      paddingAll: "10px",
      backgroundColor: PEACH,
      cornerRadius: "12px",
      contents: [
        {
          type: "text",
          text: "ประมาณการ — ปรับตามร่างกายได้",
          size: "xs",
          color: PEACH_INK,
          weight: "bold",
        },
      ],
    },
  );

  return {
    type: "flex",
    altText: `แผนวันนี้ของ ${input.displayName}`,
    contents: {
      type: "bubble",
      size: "mega",
      header: header("ฟิตครับ", "แผนวันนี้"),
      body: {
        type: "box",
        layout: "vertical",
        backgroundColor: FOAM,
        paddingAll: "20px",
        contents: rows,
      },
      footer: footerButtons([{ type: "uri", label: "ดูวันนี้", uri: input.dashboardUrl }]),
    },
  };
}

export function foodAnalysisFlexMessage(input: {
  foodName: string;
  mealType: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  confidence: string;
  notes?: string | null;
  editUrl: string;
  imageUrl?: string;
}): LineFlexMessage {
  const meal =
    input.mealType === "snack"
      ? "ดึก / ของว่าง"
      : mealLabel[input.mealType] || input.mealType;
  const conf = confidenceLabel[input.confidence] || input.confidence;
  const altText = `ประมาณการ: ${input.foodName} ~${input.calories} kcal`;

  const rows: FlexComponent[] = [
    {
      type: "text",
      text: input.foodName,
      wrap: true,
      weight: "bold",
      size: "xl",
      color: INK,
    },
    {
      type: "text",
      text: `มื้อ${meal} · ความมั่นใจ ${conf}`,
      size: "sm",
      color: MUTED,
      wrap: true,
    },
    {
      type: "text",
      text: `~${input.calories} kcal`,
      size: "xxl",
      weight: "bold",
      color: MINT,
      margin: "md",
    },
    {
      type: "box",
      layout: "horizontal",
      margin: "md",
      spacing: "sm",
      contents: [
        macroChip("P", `${input.proteinG}g`),
        macroChip("C", `${input.carbsG}g`),
        macroChip("F", `${input.fatG}g`),
      ],
    },
    {
      type: "box",
      layout: "vertical",
      margin: "lg",
      paddingAll: "10px",
      backgroundColor: PEACH,
      cornerRadius: "12px",
      contents: [
        {
          type: "text",
          text: "ประมาณการ — ยังไม่แม่น 100%",
          size: "xs",
          color: PEACH_INK,
          weight: "bold",
        },
      ],
    },
  ];

  if (input.notes) {
    rows.push({
      type: "text",
      text: input.notes,
      wrap: true,
      size: "xs",
      color: MUTED,
      margin: "md",
    });
  }

  const bubbleContents: FlexBubble = {
    type: "bubble",
    size: "mega",
    header: header("ฟิตครับ", "ผลวิเคราะห์อาหาร"),
    body: {
      type: "box",
      layout: "vertical",
      backgroundColor: FOAM,
      paddingAll: "20px",
      contents: rows,
    },
    footer: footerButtons([{ type: "uri", label: "แก้ไขค่า", uri: input.editUrl }]),
  };

  if (input.imageUrl) {
    bubbleContents.hero = {
      type: "image",
      url: input.imageUrl,
      size: "full",
      aspectRatio: "20:13",
      aspectMode: "cover",
    };
  }

  return {
    type: "flex",
    altText,
    contents: bubbleContents,
  };
}

export function exerciseAnalysisFlexMessage(input: {
  activityName: string;
  activityType: string;
  durationMin: number | null;
  distanceKm: number | null;
  caloriesBurned: number;
  confidence: string;
  notes?: string | null;
  editUrl: string;
  imageUrl?: string;
}): LineFlexMessage {
  const conf = confidenceLabel[input.confidence] || input.confidence;
  const altText = `ประมาณการออกกำลัง: ${input.activityName} ~${input.caloriesBurned} kcal`;
  const detailParts: string[] = [];
  if (input.durationMin != null) detailParts.push(`${Math.round(input.durationMin)} นาที`);
  if (input.distanceKm != null) detailParts.push(`${input.distanceKm} กม.`);
  detailParts.push(`ประเภท ${input.activityType}`);

  const rows: FlexComponent[] = [
    {
      type: "text",
      text: input.activityName,
      wrap: true,
      weight: "bold",
      size: "xl",
      color: INK,
    },
    {
      type: "text",
      text: `${detailParts.join(" · ")} · ความมั่นใจ ${conf}`,
      size: "sm",
      color: MUTED,
      wrap: true,
    },
    {
      type: "text",
      text: `เผา ~${Math.round(input.caloriesBurned)} kcal`,
      size: "xxl",
      weight: "bold",
      color: MINT,
      margin: "md",
    },
    {
      type: "text",
      text: "ค่าประมาณการจากรูป — แก้ได้ใน LIFF",
      size: "xs",
      color: MUTED,
      wrap: true,
      margin: "md",
    },
  ];
  if (input.notes) {
    rows.push({
      type: "text",
      text: input.notes,
      size: "sm",
      color: MUTED,
      wrap: true,
      margin: "sm",
    });
  }

  const bubbleContents: FlexBubble = {
    type: "bubble",
    size: "mega",
    header: header("FitKub · ออกกำลัง", "บันทึกจากรูป"),
    body: {
      type: "box",
      layout: "vertical",
      backgroundColor: FOAM,
      paddingAll: "20px",
      contents: rows,
    },
    footer: footerButtons([{ type: "uri", label: "แก้ไขค่า", uri: input.editUrl }]),
  };

  if (input.imageUrl) {
    bubbleContents.hero = {
      type: "image",
      url: input.imageUrl,
      size: "full",
      aspectRatio: "20:13",
      aspectMode: "cover",
    };
  }

  return {
    type: "flex",
    altText,
    contents: bubbleContents,
  };
}

function macroChip(label: string, value: string): FlexBox {
  return {
    type: "box",
    layout: "vertical",
    flex: 1,
    backgroundColor: WHITE,
    cornerRadius: "12px",
    paddingAll: "8px",
    alignItems: "center",
    contents: [
      { type: "text", text: label, size: "xs", color: MUTED, align: "center" },
      {
        type: "text",
        text: value,
        size: "sm",
        weight: "bold",
        color: INK,
        align: "center",
      },
    ],
  };
}
