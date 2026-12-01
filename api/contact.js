
export default async function handler(req, res) {
  // Only accept POST requests
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed."
    });
  }

  try {
    const {
      name,
      email,
      phone,
      service,
      message,
      company
    } = req.body || {};

    // Honeypot spam protection
    if (company) {
      return res.status(200).json({ success: true });
    }

    // Validate required fields
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields."
      });
    }

    // Basic email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address."
      });
    }

    // Send email through Resend
    const response = await fetch(
      "https://api.resend.com/emails",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: "2 Brothers Excavation <forms@topherdesigns.com>",
          to: [process.env.CONTACT_EMAIL],
          reply_to: email,
          subject: `New Website Inquiry - ${name}`,
          text: `
New contact form submission

Name: ${name}
Email: ${email}
Phone: ${phone || "Not provided"}
Service: ${service || "Not specified"}

Message:
${message}
          `
        })
      }
    );

    const responseText = await response.text();
let result;

try {
  result = JSON.parse(responseText);
} catch {
  console.error("Contact endpoint returned non-JSON:", {
    status: response.status,
    response: responseText
  });
  throw new Error(`Contact endpoint returned an unexpected response (${response.status}).`);
}

    if (!response.ok) {
      console.error("Resend error:", result);

      return res.status(502).json({
        success: false,
        message: "Unable to send your message right now."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Message sent successfully!"
    });

  } catch (error) {
    console.error("Contact form error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again."
    });
  }
}
