import { Resend } from "resend";
import { NextResponse } from "next/server";

const resend = new Resend(process.env.RESEND_API_KEY);

function buildEmailHtml(): string {
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>NeuroTrade Psychology Report</title>
  <!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
  <style type="text/css">
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background-color: #ECFDF5; -webkit-font-smoothing: antialiased; }
    table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    p, h1, h2, h3 { margin: 0; padding: 0; }
    a { text-decoration: none; }
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; }
      .header-pad { padding: 28px 24px !important; }
      .body-pad { padding: 28px 20px !important; }
      .footer-pad { padding: 24px 20px !important; }
      .day-col { display: block !important; width: 100% !important; padding: 0 0 12px 0 !important; }
      .metric-col { display: block !important; width: 100% !important; padding: 0 0 10px 0 !important; }
      .h1 { font-size: 26px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#ECFDF5;">

<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#ECFDF5;">
  <tr>
    <td align="center" style="padding:32px 16px;">

      <table class="email-container" width="600" cellpadding="0" cellspacing="0" role="presentation"
        style="max-width:600px;width:100%;background:#ffffff;border-radius:20px;overflow:hidden;
               box-shadow:0 8px 48px rgba(0,0,0,0.10);">

        <!-- ═══════════════════════════════════════════ -->
        <!-- HEADER                                      -->
        <!-- ═══════════════════════════════════════════ -->
        <tr>
          <td bgcolor="#1B4332" class="header-pad" style="padding:36px 44px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
              <!-- Logo row -->
              <tr>
                <td>
                  <table cellpadding="0" cellspacing="0" role="presentation">
                    <tr>
                      <td style="font-size:15px;font-weight:800;color:#74C69D;
                                 font-family:'Helvetica Neue',Arial,sans-serif;
                                 letter-spacing:-0.3px;line-height:1;">
                        &#9670;&nbsp;NeuroTrade
                      </td>
                    </tr>
                  </table>
                </td>
                <td align="right">
                  <p style="font-size:11px;font-weight:600;color:#40916C;
                             font-family:'Helvetica Neue',Arial,sans-serif;
                             letter-spacing:1.5px;text-transform:uppercase;">
                    National Bank
                  </p>
                </td>
              </tr>
              <!-- Rule -->
              <tr>
                <td colspan="2" style="padding-top:20px;padding-bottom:24px;">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr><td height="1" bgcolor="#2D6A4F" style="font-size:0;line-height:0;">&nbsp;</td></tr>
                  </table>
                </td>
              </tr>
              <!-- Eyebrow -->
              <tr>
                <td colspan="2" style="padding-bottom:10px;">
                  <p style="font-size:10px;font-weight:700;color:#40916C;
                             font-family:'Helvetica Neue',Arial,sans-serif;
                             letter-spacing:2.5px;text-transform:uppercase;">
                    Psychology Analysis Report
                  </p>
                </td>
              </tr>
              <!-- Title -->
              <tr>
                <td colspan="2" style="padding-bottom:10px;">
                  <h1 class="h1" style="font-size:32px;font-weight:800;color:#FFFFFF;
                               font-family:'Helvetica Neue',Arial,sans-serif;
                               letter-spacing:-1px;line-height:1.1;">
                    3-Day Trading<br>Behaviour Summary
                  </h1>
                </td>
              </tr>
              <!-- Subtitle -->
              <tr>
                <td colspan="2">
                  <p style="font-size:14px;color:#74C69D;
                             font-family:'Helvetica Neue',Arial,sans-serif;">
                    February 5 &ndash; 8, 2026 &nbsp;&middot;&nbsp; Elijah L.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>


        <!-- ═══════════════════════════════════════════ -->
        <!-- BODY                                        -->
        <!-- ═══════════════════════════════════════════ -->
        <tr>
          <td bgcolor="#FFFFFF" class="body-pad" style="padding:40px 44px;">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation">

              <!-- ─── SECTION LABEL: DAILY SESSIONS ─── -->
              <tr>
                <td style="padding-bottom:14px;">
                  <p style="font-size:10px;font-weight:700;color:#9CA3AF;
                             font-family:'Helvetica Neue',Arial,sans-serif;
                             letter-spacing:2px;text-transform:uppercase;">
                    Daily Sessions
                  </p>
                </td>
              </tr>

              <!-- 3 Day Cards -->
              <tr>
                <td>
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr>
                      <!-- Day 1: Calm -->
                      <td class="day-col" width="162" valign="top" style="padding-right:9px;">
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
                          style="border:1px solid #E5E7EB;border-radius:14px;overflow:hidden;">
                          <tr><td height="3" bgcolor="#40916C" style="font-size:0;line-height:0;">&nbsp;</td></tr>
                          <tr>
                            <td style="padding:18px 16px;">
                              <p style="font-size:10px;font-weight:700;color:#9CA3AF;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         letter-spacing:1.5px;text-transform:uppercase;
                                         margin-bottom:10px;">FEB 5</p>
                              <table cellpadding="0" cellspacing="0" role="presentation">
                                <tr>
                                  <td bgcolor="#DCFCE7" style="border-radius:20px;padding:3px 11px;">
                                    <span style="font-size:11px;font-weight:700;color:#166534;
                                                 font-family:'Helvetica Neue',Arial,sans-serif;">Calm</span>
                                  </td>
                                </tr>
                              </table>
                              <p style="font-size:40px;font-weight:800;color:#40916C;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         line-height:1;margin:10px 0 2px;">18</p>
                              <p style="font-size:9px;font-weight:600;color:#86EFAC;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         letter-spacing:1.2px;text-transform:uppercase;
                                         margin-bottom:8px;">Risk Score</p>
                              <p style="font-size:12px;color:#6B7280;line-height:1.55;
                                         font-family:'Helvetica Neue',Arial,sans-serif;">
                                Disciplined session. 62% win rate with balanced sizing.
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                      <!-- Day 2: Overtrader -->
                      <td class="day-col" width="162" valign="top" style="padding-left:4px;padding-right:4px;">
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
                          style="border:1px solid #E5E7EB;border-radius:14px;overflow:hidden;">
                          <tr><td height="3" bgcolor="#F97316" style="font-size:0;line-height:0;">&nbsp;</td></tr>
                          <tr>
                            <td style="padding:18px 16px;">
                              <p style="font-size:10px;font-weight:700;color:#9CA3AF;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         letter-spacing:1.5px;text-transform:uppercase;
                                         margin-bottom:10px;">FEB 6</p>
                              <table cellpadding="0" cellspacing="0" role="presentation">
                                <tr>
                                  <td bgcolor="#FFEDD5" style="border-radius:20px;padding:3px 11px;">
                                    <span style="font-size:11px;font-weight:700;color:#9A3412;
                                                 font-family:'Helvetica Neue',Arial,sans-serif;">Overtrader</span>
                                  </td>
                                </tr>
                              </table>
                              <p style="font-size:40px;font-weight:800;color:#F97316;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         line-height:1;margin:10px 0 2px;">72</p>
                              <p style="font-size:9px;font-weight:600;color:#FDBA74;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         letter-spacing:1.2px;text-transform:uppercase;
                                         margin-bottom:8px;">Risk Score</p>
                              <p style="font-size:12px;color:#6B7280;line-height:1.55;
                                         font-family:'Helvetica Neue',Arial,sans-serif;">
                                142 trades. Intensity spike post-lunch; selectivity declined.
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                      <!-- Day 3: Revenge -->
                      <td class="day-col" width="162" valign="top" style="padding-left:9px;">
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
                          style="border:1px solid #E5E7EB;border-radius:14px;overflow:hidden;">
                          <tr><td height="3" bgcolor="#EF4444" style="font-size:0;line-height:0;">&nbsp;</td></tr>
                          <tr>
                            <td style="padding:18px 16px;">
                              <p style="font-size:10px;font-weight:700;color:#9CA3AF;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         letter-spacing:1.5px;text-transform:uppercase;
                                         margin-bottom:10px;">FEB 7</p>
                              <table cellpadding="0" cellspacing="0" role="presentation">
                                <tr>
                                  <td bgcolor="#FEE2E2" style="border-radius:20px;padding:3px 11px;">
                                    <span style="font-size:11px;font-weight:700;color:#991B1B;
                                                 font-family:'Helvetica Neue',Arial,sans-serif;">Revenge</span>
                                  </td>
                                </tr>
                              </table>
                              <p style="font-size:40px;font-weight:800;color:#EF4444;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         line-height:1;margin:10px 0 2px;">88</p>
                              <p style="font-size:9px;font-weight:600;color:#FCA5A5;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         letter-spacing:1.2px;text-transform:uppercase;
                                         margin-bottom:8px;">Risk Score</p>
                              <p style="font-size:12px;color:#6B7280;line-height:1.55;
                                         font-family:'Helvetica Neue',Arial,sans-serif;">
                                Sizing 3.2&times; post-loss. Period&rsquo;s largest drawdown.
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- RULE -->
              <tr>
                <td style="padding:36px 0;">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr><td height="1" bgcolor="#F3F4F6" style="font-size:0;line-height:0;">&nbsp;</td></tr>
                  </table>
                </td>
              </tr>

              <!-- ─── SECTION LABEL: METRICS ─── -->
              <tr>
                <td style="padding-bottom:14px;">
                  <p style="font-size:10px;font-weight:700;color:#9CA3AF;
                             font-family:'Helvetica Neue',Arial,sans-serif;
                             letter-spacing:2px;text-transform:uppercase;">
                    Behavioural Metrics &mdash; 3-Day Aggregate
                  </p>
                </td>
              </tr>

              <!-- Metrics 2-col grid -->
              <tr>
                <td>
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr>
                      <td class="metric-col" width="50%" valign="top" style="padding-right:6px;padding-bottom:10px;">
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
                          style="background:#F9FAFB;border-radius:12px;border:1px solid #F3F4F6;">
                          <tr>
                            <td style="padding:18px 22px;">
                              <p style="font-size:10px;font-weight:600;color:#9CA3AF;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         text-transform:uppercase;letter-spacing:1px;
                                         margin-bottom:6px;">Win Rate</p>
                              <p style="font-size:28px;font-weight:800;color:#111827;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         line-height:1;">
                                54<span style="font-size:16px;font-weight:500;color:#9CA3AF;">%</span>
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                      <td class="metric-col" width="50%" valign="top" style="padding-left:6px;padding-bottom:10px;">
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
                          style="background:#F9FAFB;border-radius:12px;border:1px solid #F3F4F6;">
                          <tr>
                            <td style="padding:18px 22px;">
                              <p style="font-size:10px;font-weight:600;color:#9CA3AF;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         text-transform:uppercase;letter-spacing:1px;
                                         margin-bottom:6px;">Max Loss Streak</p>
                              <p style="font-size:28px;font-weight:800;color:#111827;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         line-height:1;">
                                7<span style="font-size:14px;font-weight:500;color:#9CA3AF;">&nbsp;trades</span>
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    <tr>
                      <td class="metric-col" width="50%" valign="top" style="padding-right:6px;">
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
                          style="background:#F9FAFB;border-radius:12px;border:1px solid #F3F4F6;">
                          <tr>
                            <td style="padding:18px 22px;">
                              <p style="font-size:10px;font-weight:600;color:#9CA3AF;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         text-transform:uppercase;letter-spacing:1px;
                                         margin-bottom:6px;">Profit Factor</p>
                              <p style="font-size:28px;font-weight:800;color:#111827;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         line-height:1;">0.91</p>
                            </td>
                          </tr>
                        </table>
                      </td>
                      <td class="metric-col" width="50%" valign="top" style="padding-left:6px;">
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
                          style="background:#F9FAFB;border-radius:12px;border:1px solid #F3F4F6;">
                          <tr>
                            <td style="padding:18px 22px;">
                              <p style="font-size:10px;font-weight:600;color:#9CA3AF;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         text-transform:uppercase;letter-spacing:1px;
                                         margin-bottom:6px;">Trade Intensity</p>
                              <p style="font-size:28px;font-weight:800;color:#111827;
                                         font-family:'Helvetica Neue',Arial,sans-serif;
                                         line-height:1;">
                                38<span style="font-size:14px;font-weight:500;color:#9CA3AF;">&nbsp;/hr</span>
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- RULE -->
              <tr>
                <td style="padding:36px 0;">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr><td height="1" bgcolor="#F3F4F6" style="font-size:0;line-height:0;">&nbsp;</td></tr>
                  </table>
                </td>
              </tr>

              <!-- ─── SECTION LABEL: BALANCE TREND ─── -->
              <tr>
                <td style="padding-bottom:16px;">
                  <p style="font-size:10px;font-weight:700;color:#9CA3AF;
                             font-family:'Helvetica Neue',Arial,sans-serif;
                             letter-spacing:2px;text-transform:uppercase;">
                    Account Balance Trajectory
                  </p>
                </td>
              </tr>

              <!-- Bar chart rows -->
              <!-- Feb 5 -->
              <tr>
                <td style="padding-bottom:10px;">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr>
                      <td width="48" style="font-size:12px;font-weight:600;color:#6B7280;
                                            font-family:'Helvetica Neue',Arial,sans-serif;
                                            padding-right:14px;white-space:nowrap;vertical-align:middle;">
                        Feb 5
                      </td>
                      <td style="vertical-align:middle;">
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                          <tr>
                            <td height="26" bgcolor="#40916C"
                              style="border-radius:5px;font-size:0;line-height:0;">&nbsp;</td>
                          </tr>
                        </table>
                      </td>
                      <td width="76" style="font-size:12px;font-weight:700;color:#111827;
                                            font-family:'Helvetica Neue',Arial,sans-serif;
                                            text-align:right;padding-left:14px;white-space:nowrap;
                                            vertical-align:middle;">$82,400</td>
                      <td width="52" style="font-size:11px;color:#9CA3AF;
                                            font-family:'Helvetica Neue',Arial,sans-serif;
                                            text-align:right;padding-left:8px;white-space:nowrap;
                                            vertical-align:middle;">&mdash;</td>
                    </tr>
                  </table>
                </td>
              </tr>
              <!-- Feb 6 -->
              <tr>
                <td style="padding-bottom:10px;">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr>
                      <td width="48" style="font-size:12px;font-weight:600;color:#6B7280;
                                            font-family:'Helvetica Neue',Arial,sans-serif;
                                            padding-right:14px;white-space:nowrap;vertical-align:middle;">
                        Feb 6
                      </td>
                      <td style="vertical-align:middle;">
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                          <tr>
                            <td width="85%" height="26" bgcolor="#F97316"
                              style="border-radius:5px;font-size:0;line-height:0;">&nbsp;</td>
                            <td width="15%" style="font-size:0;">&nbsp;</td>
                          </tr>
                        </table>
                      </td>
                      <td width="76" style="font-size:12px;font-weight:700;color:#111827;
                                            font-family:'Helvetica Neue',Arial,sans-serif;
                                            text-align:right;padding-left:14px;white-space:nowrap;
                                            vertical-align:middle;">$70,150</td>
                      <td width="52" style="font-size:11px;color:#EF4444;
                                            font-family:'Helvetica Neue',Arial,sans-serif;
                                            text-align:right;padding-left:8px;white-space:nowrap;
                                            vertical-align:middle;">&#9660;&nbsp;14.9%</td>
                    </tr>
                  </table>
                </td>
              </tr>
              <!-- Feb 7 -->
              <tr>
                <td>
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr>
                      <td width="48" style="font-size:12px;font-weight:600;color:#6B7280;
                                            font-family:'Helvetica Neue',Arial,sans-serif;
                                            padding-right:14px;white-space:nowrap;vertical-align:middle;">
                        Feb 7
                      </td>
                      <td style="vertical-align:middle;">
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                          <tr>
                            <td width="68%" height="26" bgcolor="#EF4444"
                              style="border-radius:5px;font-size:0;line-height:0;">&nbsp;</td>
                            <td width="32%" style="font-size:0;">&nbsp;</td>
                          </tr>
                        </table>
                      </td>
                      <td width="76" style="font-size:12px;font-weight:700;color:#111827;
                                            font-family:'Helvetica Neue',Arial,sans-serif;
                                            text-align:right;padding-left:14px;white-space:nowrap;
                                            vertical-align:middle;">$55,800</td>
                      <td width="52" style="font-size:11px;color:#EF4444;
                                            font-family:'Helvetica Neue',Arial,sans-serif;
                                            text-align:right;padding-left:8px;white-space:nowrap;
                                            vertical-align:middle;">&#9660;&nbsp;20.4%</td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- RULE -->
              <tr>
                <td style="padding:36px 0;">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr><td height="1" bgcolor="#F3F4F6" style="font-size:0;line-height:0;">&nbsp;</td></tr>
                  </table>
                </td>
              </tr>

              <!-- ─── SECTION LABEL: ACTIONS ─── -->
              <tr>
                <td style="padding-bottom:4px;">
                  <p style="font-size:10px;font-weight:700;color:#9CA3AF;
                             font-family:'Helvetica Neue',Arial,sans-serif;
                             letter-spacing:2px;text-transform:uppercase;">
                    Recommended Actions
                  </p>
                </td>
              </tr>

              <!-- Action 1 -->
              <tr>
                <td style="padding-top:16px;border-top:1px solid #F9FAFB;">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr>
                      <td width="28" valign="top" style="padding-top:1px;">
                        <table cellpadding="0" cellspacing="0" role="presentation">
                          <tr>
                            <td width="22" height="22" bgcolor="#EF4444"
                              style="border-radius:50%;text-align:center;
                                     font-size:10px;font-weight:700;color:#FFFFFF;
                                     font-family:'Helvetica Neue',Arial,sans-serif;
                                     line-height:22px;">1</td>
                          </tr>
                        </table>
                      </td>
                      <td style="padding-left:14px;">
                        <p style="font-size:14px;font-weight:700;color:#111827;
                                   font-family:'Helvetica Neue',Arial,sans-serif;
                                   margin-bottom:3px;">Position Cap &mdash; Set Immediately</p>
                        <p style="font-size:13px;color:#6B7280;line-height:1.55;
                                   font-family:'Helvetica Neue',Arial,sans-serif;">
                          Sizing 3.2&times; normal after losses. Hard cap at 0.5&times; until P&amp;L resets to flat.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              <!-- Action 2 -->
              <tr>
                <td style="padding-top:16px;padding-bottom:0;border-top:1px solid #F9FAFB;">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr>
                      <td width="28" valign="top" style="padding-top:1px;">
                        <table cellpadding="0" cellspacing="0" role="presentation">
                          <tr>
                            <td width="22" height="22" bgcolor="#EF4444"
                              style="border-radius:50%;text-align:center;
                                     font-size:10px;font-weight:700;color:#FFFFFF;
                                     font-family:'Helvetica Neue',Arial,sans-serif;
                                     line-height:22px;">2</td>
                          </tr>
                        </table>
                      </td>
                      <td style="padding-left:14px;">
                        <p style="font-size:14px;font-weight:700;color:#111827;
                                   font-family:'Helvetica Neue',Arial,sans-serif;
                                   margin-bottom:3px;">Hard Stop Reset</p>
                        <p style="font-size:13px;color:#6B7280;line-height:1.55;
                                   font-family:'Helvetica Neue',Arial,sans-serif;">
                          Losses averaged 2.8&times; larger than wins. Reset daily stop-loss to &minus;1% of account.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              <!-- Action 3 -->
              <tr>
                <td style="padding-top:16px;border-top:1px solid #F9FAFB;">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr>
                      <td width="28" valign="top" style="padding-top:1px;">
                        <table cellpadding="0" cellspacing="0" role="presentation">
                          <tr>
                            <td width="22" height="22" bgcolor="#F97316"
                              style="border-radius:50%;text-align:center;
                                     font-size:10px;font-weight:700;color:#FFFFFF;
                                     font-family:'Helvetica Neue',Arial,sans-serif;
                                     line-height:22px;">3</td>
                          </tr>
                        </table>
                      </td>
                      <td style="padding-left:14px;">
                        <p style="font-size:14px;font-weight:700;color:#111827;
                                   font-family:'Helvetica Neue',Arial,sans-serif;
                                   margin-bottom:3px;">Trade Frequency Cap</p>
                        <p style="font-size:13px;color:#6B7280;line-height:1.55;
                                   font-family:'Helvetica Neue',Arial,sans-serif;">
                          Cap entries at 10/hr on high-intensity days. The Feb 6 overtrading pattern must not repeat.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              <!-- Action 4 -->
              <tr>
                <td style="padding-top:16px;border-top:1px solid #F9FAFB;">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr>
                      <td width="28" valign="top" style="padding-top:1px;">
                        <table cellpadding="0" cellspacing="0" role="presentation">
                          <tr>
                            <td width="22" height="22" bgcolor="#40916C"
                              style="border-radius:50%;text-align:center;
                                     font-size:10px;font-weight:700;color:#FFFFFF;
                                     font-family:'Helvetica Neue',Arial,sans-serif;
                                     line-height:22px;">4</td>
                          </tr>
                        </table>
                      </td>
                      <td style="padding-left:14px;">
                        <p style="font-size:14px;font-weight:700;color:#111827;
                                   font-family:'Helvetica Neue',Arial,sans-serif;
                                   margin-bottom:3px;">Replicate Feb 5 Discipline</p>
                        <p style="font-size:13px;color:#6B7280;line-height:1.55;
                                   font-family:'Helvetica Neue',Arial,sans-serif;">
                          62% win rate with calm sizing on Feb 5. Review that session&rsquo;s entry criteria and reapply.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

            </table>
          </td>
        </tr>

        <!-- ═══════════════════════════════════════════ -->
        <!-- FOOTER                                      -->
        <!-- ═══════════════════════════════════════════ -->
        <tr>
          <td bgcolor="#1B4332" class="footer-pad" style="padding:32px 44px;">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
              <tr>
                <td align="center" style="padding-bottom:20px;">
                  <p style="font-size:14px;font-weight:700;color:#74C69D;
                             font-family:'Helvetica Neue',Arial,sans-serif;
                             letter-spacing:-0.2px;">&#9670;&nbsp;NeuroTrade</p>
                </td>
              </tr>
              <tr>
                <td style="padding-bottom:20px;">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                    <tr><td height="1" bgcolor="#2D6A4F" style="font-size:0;line-height:0;">&nbsp;</td></tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td align="center" style="padding-bottom:10px;">
                  <p style="font-size:12px;color:#52875E;line-height:1.7;
                             font-family:'Helvetica Neue',Arial,sans-serif;">
                    This report was automatically generated by NeuroTrade Analytics.<br>
                    Psychology classification is powered by an ML model trained on behavioural trading patterns.
                  </p>
                </td>
              </tr>
              <tr>
                <td align="center">
                  <p style="font-size:11px;color:#2D6A4F;
                             font-family:'Helvetica Neue',Arial,sans-serif;">
                    &copy; 2026 NeuroTrade &middot; National Bank &middot; QHacks 2026
                    &middot; <a href="#" style="color:#40916C;text-decoration:underline;">Unsubscribe</a>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>

</body>
</html>`;
}

export async function POST() {
  try {
    const { data, error } = await resend.emails.send({
      from: "NeuroTrade Reports <onboarding@clipreceipt.com>",
      to: ["deryawelijah@gmail.com"],
      subject: "NeuroTrade \u00b7 3-Day Psych. Report (Feb 5\u20138, 2026)",
      html: buildEmailHtml(),
    });

    if (error) {
      return NextResponse.json({ error }, { status: 400 });
    }

    return NextResponse.json({ success: true, id: data?.id });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
