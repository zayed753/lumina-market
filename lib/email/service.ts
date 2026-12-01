import { Resend } from "resend";

let resendClient: Resend | null = null;

export const getResendClient = () => {
  if (!resendClient) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.warn("RESEND_API_KEY not found");
      return null;
    }
    resendClient = new Resend(apiKey);
  }
  return resendClient;
};

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
}

export const sendEmail = async (options: EmailOptions) => {
  const client = getResendClient();
  if (!client) {
    console.error("Email service not configured");
    return { success: false, error: "Email service not configured" };
  }

  try {
    const result = await client.emails.send({
      from: options.from || process.env.EMAIL_FROM || "noreply@example.com",
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
    return { success: true, data: result };
  } catch (error: any) {
    console.error("Failed to send email:", error);
    return { success: false, error: error.message };
  }
};
