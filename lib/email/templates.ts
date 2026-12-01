export const orderConfirmationTemplate = (data: {
  orderId: string;
  customerName: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  total: number;
  shippingAddress?: string;
}) => {
  const itemsHtml = data.items
    .map(
      (item) => `
    <tr>
      <td style="padding: 8px; border-bottom: 1px solid #eee;">${item.name}</td>
      <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
      <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">$${item.price.toFixed(2)}</td>
    </tr>
  `
    )
    .join("");

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Order Confirmation</title>
</head>
<body style="font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4;">
  <div style="max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    <div style="background-color: #4F46E5; color: #ffffff; padding: 20px; text-align: center;">
      <h1 style="margin: 0;">Order Confirmed!</h1>
    </div>
    <div style="padding: 30px;">
      <p style="font-size: 16px;">Hi ${data.customerName},</p>
      <p style="font-size: 16px;">Thank you for your order! We've received your order and are preparing it for shipment.</p>
      
      <div style="background-color: #f9fafb; padding: 15px; border-radius: 4px; margin: 20px 0;">
        <p style="margin: 0; font-size: 14px; color: #666;">Order Number</p>
        <p style="margin: 5px 0 0 0; font-size: 18px; font-weight: bold;">#${data.orderId.slice(0, 8).toUpperCase()}</p>
      </div>

      <h2 style="font-size: 18px; margin-top: 30px;">Order Details</h2>
      <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
        <thead>
          <tr>
            <th style="padding: 8px; border-bottom: 2px solid #ddd; text-align: left;">Item</th>
            <th style="padding: 8px; border-bottom: 2px solid #ddd; text-align: center;">Qty</th>
            <th style="padding: 8px; border-bottom: 2px solid #ddd; text-align: right;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="padding: 12px 8px; font-weight: bold; text-align: right;">Total:</td>
            <td style="padding: 12px 8px; font-weight: bold; text-align: right; font-size: 18px; color: #4F46E5;">$${data.total.toFixed(2)}</td>
          </tr>
        </tfoot>
      </table>

      ${data.shippingAddress
      ? `
      <h2 style="font-size: 18px; margin-top: 30px;">Shipping Address</h2>
      <p style="margin: 10px 0; color: #666;">${data.shippingAddress.replace(/\n/g, "<br>")}</p>
      `
      : ""
    }

      <p style="font-size: 14px; color: #666; margin-top: 30px;">You will receive a shipping confirmation email once your order is on its way.</p>
    </div>
    <div style="background-color: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #666;">
      <p style="margin: 0;">Thank you for shopping with us!</p>
    </div>
  </div>
</body>
</html>
  `;
};

export const shippingConfirmationTemplate = (data: {
  orderId: string;
  customerName: string;
  trackingNumber?: string;
  carrier?: string;
  estimatedDelivery?: string;
}) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Your Order Has Shipped</title>
</head>
<body style="font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4;">
  <div style="max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    <div style="background-color: #10B981; color: #ffffff; padding: 20px; text-align: center;">
      <h1 style="margin: 0;">📦 Your Order Has Shipped!</h1>
    </div>
    <div style="padding: 30px;">
      <p style="font-size: 16px;">Hi ${data.customerName},</p>
      <p style="font-size: 16px;">Great news! Your order is on its way to you.</p>
      
      <div style="background-color: #f9fafb; padding: 15px; border-radius: 4px; margin: 20px 0;">
        <p style="margin: 0; font-size: 14px; color: #666;">Order Number</p>
        <p style="margin: 5px 0 0 0; font-size: 18px; font-weight: bold;">#${data.orderId.slice(0, 8).toUpperCase()}</p>
      </div>

      ${data.trackingNumber
      ? `
      <div style="background-color: #DBEAFE; padding: 15px; border-radius: 4px; margin: 20px 0;">
        <p style="margin: 0; font-size: 14px; color: #1E40AF;">Tracking Number</p>
        <p style="margin: 5px 0 0 0; font-size: 18px; font-weight: bold; color: #1E3A8A;">${data.trackingNumber}</p>
        ${data.carrier ? `<p style="margin: 5px 0 0 0; font-size: 14px; color: #1E40AF;">Carrier: ${data.carrier}</p>` : ""}
      </div>
      `
      : ""
    }

      ${data.estimatedDelivery
      ? `
      <p style="font-size: 16px; margin-top: 20px;">
        <strong>Estimated Delivery:</strong> ${data.estimatedDelivery}
      </p>
      `
      : ""
    }

      <p style="font-size: 14px; color: #666; margin-top: 30px;">Track your package using the tracking number above on the carrier's website.</p>
    </div>
    <div style="background-color: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #666;">
      <p style="margin: 0;">Thank you for your order!</p>
    </div>
  </div>
</body>
</html>
  `;
};

export const bookingConfirmationTemplate = (data: {
  bookingId: string;
  customerName: string;
  serviceName: string;
  startTime: string;
  endTime: string;
  date: string;
  notes?: string;
}) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Booking Confirmed</title>
</head>
<body style="font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4;">
  <div style="max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    <div style="background-color: #8B5CF6; color: #ffffff; padding: 20px; text-align: center;">
      <h1 style="margin: 0;">📅 Booking Confirmed!</h1>
    </div>
    <div style="padding: 30px;">
      <p style="font-size: 16px;">Hi ${data.customerName},</p>
      <p style="font-size: 16px;">Your booking has been confirmed. We look forward to seeing you!</p>
      
      <div style="background-color: #f9fafb; padding: 20px; border-radius: 4px; margin: 20px 0;">
        <h2 style="font-size: 18px; margin-top: 0; color: #8B5CF6;">${data.serviceName}</h2>
        <p style="margin: 10px 0; font-size: 16px;"><strong>Date:</strong> ${data.date}</p>
        <p style="margin: 10px 0; font-size: 16px;"><strong>Time:</strong> ${data.startTime} - ${data.endTime}</p>
        <p style="margin: 10px 0; font-size: 14px; color: #666;">Booking ID: ${data.bookingId.slice(0, 8).toUpperCase()}</p>
      </div>

      ${data.notes
      ? `
      <div style="background-color: #FEF3C7; padding: 15px; border-radius: 4px; margin: 20px 0;">
        <p style="margin: 0; font-size: 14px; color: #92400E;"><strong>Note:</strong> ${data.notes}</p>
      </div>
      `
      : ""
    }

      <p style="font-size: 14px; color: #666; margin-top: 30px;">Please arrive 5-10 minutes before your scheduled time. If you need to reschedule or cancel, please contact us as soon as possible.</p>
    </div>
    <div style="background-color: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #666;">
      <p style="margin: 0;">See you soon!</p>
    </div>
  </div>
</body>
</html>
  `;
};

export const welcomeEmailTemplate = (data: { customerName: string; email: string }) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Welcome!</title>
</head>
<body style="font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4;">
  <div style="max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    <div style="background-color: #4F46E5; color: #ffffff; padding: 30px; text-align: center;">
      <h1 style="margin: 0; font-size: 32px;">Welcome to Our Store! 🎉</h1>
    </div>
    <div style="padding: 30px;">
      <p style="font-size: 18px; margin-top: 0;">Hi ${data.customerName},</p>
      <p style="font-size: 16px;">Thank you for joining us! We're excited to have you as part of our community.</p>
      
      <div style="background-color: #f9fafb; padding: 20px; border-radius: 4px; margin: 30px 0;">
        <h2 style="font-size: 20px; margin-top: 0;">What's Next?</h2>
        <ul style="padding-left: 20px; color: #666;">
          <li style="margin: 10px 0;">Browse our latest products</li>
          <li style="margin: 10px 0;">Book services at your convenience</li>
          <li style="margin: 10px 0;">Get exclusive offers in your inbox</li>
        </ul>
      </div>

      <div style="text-align: center; margin: 30px 0;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}" style="display: inline-block; background-color: #4F46E5; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 4px; font-weight: bold;">Start Shopping</a>
      </div>

      <p style="font-size: 14px; color: #666;">If you have any questions, feel free to reach out to our support team.</p>
    </div>
    <div style="background-color: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #666;">
      <p style="margin: 0;">Happy shopping! 🛍️</p>
    </div>
  </div>
</body>
</html>
  `;
};
