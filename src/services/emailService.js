
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

async function sendOtpEmail(email, otp) {
    await transporter.sendMail({
        from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM}>`,
        to: email,
        subject: 'Kode OTP - Dapur Tumpeng Ibu Sri Rahayu',
        text: `Kode OTP pendaftaran akun Anda adalah ${otp}. Kode ini berlaku selama 5 menit.`,
        html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6;">
                <h2>Verifikasi Email</h2>
                <p>Gunakan kode OTP berikut untuk melanjutkan pendaftaran:</p>
                <h1 style="letter-spacing: 5px;">${otp}</h1>
                <p>Kode berlaku selama 5 menit.</p>
                <p>Jangan berikan kode ini kepada siapa pun.</p>
            </div>
        `,
    });
}

module.exports = { sendOtpEmail };
