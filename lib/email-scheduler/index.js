'use strict';

var nodemailer = require('nodemailer');
var cron = require('node-cron');

var DEFAULT_RECIPIENT = 'richard.forster@accordmarketing.com';

function createTransporter(config) {
  return nodemailer.createTransport({
    host: config.host || process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(config.port || process.env.SMTP_PORT || '587', 10),
    secure: config.secure !== undefined ? config.secure : process.env.SMTP_SECURE === 'true',
    auth: {
      user: config.user || process.env.SMTP_USER,
      pass: config.pass || process.env.SMTP_PASS
    }
  });
}

function buildEmailOptions(config) {
  var now = new Date();
  return {
    from: config.from || process.env.SMTP_FROM || config.user || process.env.SMTP_USER,
    to: config.to || DEFAULT_RECIPIENT,
    subject: config.subject || ('Hourly Update - ' + now.toUTCString()),
    text: config.text || ('This is your scheduled hourly email.\n\nSent at: ' + now.toUTCString()),
    html: config.html || (
      '<p>This is your scheduled hourly email.</p>' +
      '<p><strong>Sent at:</strong> ' + now.toUTCString() + '</p>'
    )
  };
}

function sendEmail(transporter, config, callback) {
  var mailOptions = buildEmailOptions(config);
  transporter.sendMail(mailOptions, function(err, info) {
    if (err) {
      console.error('[email-scheduler] Failed to send email:', err.message);
      if (callback) callback(err);
      return;
    }
    console.log('[email-scheduler] Email sent to ' + mailOptions.to + ' at ' + new Date().toUTCString() + ' — messageId: ' + info.messageId);
    if (callback) callback(null, info);
  });
}

function start(config, callback) {
  config = config || {};
  var transporter = createTransporter(config);

  // Send immediately on start, then every hour
  sendEmail(transporter, config, callback);

  var task = cron.schedule('0 * * * *', function() {
    sendEmail(transporter, config, callback);
  });

  console.log('[email-scheduler] Hourly email scheduler started. Recipient: ' + (config.to || DEFAULT_RECIPIENT));
  return task;
}

module.exports = { start: start, sendEmail: sendEmail, createTransporter: createTransporter };
