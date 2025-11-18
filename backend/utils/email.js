import nodemailer from 'nodemailer';

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

export const sendLoginEmail = async (email, name, password) => {
  // If no SMTP configuration, log credentials instead
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.log('SMTP not configured. Login credentials:');
    console.log('Email:', email);
    console.log('Password:', password);
    console.log('Login URL:', `${process.env.CLIENT_URL}/login`);
    return;
  }

  try {
    const transporter = createTransporter();
    const loginUrl = `${process.env.CLIENT_URL}/login`;
    
    const mailOptions = {
      from: `"Chat App Admin" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Your Chat App Account Credentials',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
                .credentials { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
                .login-btn { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 10px 0; }
                .footer { text-align: center; margin-top: 20px; color: #666; font-size: 14px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Welcome to Chat App!</h1>
                </div>
                <div class="content">
                    <p>Hello <strong>${name}</strong>,</p>
                    <p>Your account has been created successfully. Here are your login details:</p>
                    
                    <div class="credentials">
                        <p><strong>Email:</strong> ${email}</p>
                        <p><strong>Password:</strong> ${password}</p>
                    </div>
                    
                    <p>Click the button below to login and change your password:</p>
                    <a href="${loginUrl}" class="login-btn">Login to Your Account</a>
                    
                    <p style="color: #666; margin-top: 20px;">
                        <strong>Important:</strong> For security reasons, you'll be asked to change your password on first login.
                    </p>
                </div>
                <div class="footer">
                    <p>This is an automated message. Please do not reply to this email.</p>
                </div>
            </div>
        </body>
        </html>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log('Login email sent to:', email);
  } catch (error) {
    console.error('Error sending email:', error);
    // Don't throw error, just log it
    console.log('Failed to send email. Credentials:', { email, password });
  }
};