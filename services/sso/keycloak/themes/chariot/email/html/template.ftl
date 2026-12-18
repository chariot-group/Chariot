<#--
  Shared layout of every Chariot e-mail (docs/design.md tokens, FR-user-email-verification).
  Tables and inline styles only: mail clients drop most <style> rules and never render SVG.
  Keycloak's base templates call emailLayout too, so their mails get the same frame.
-->
<#macro emailLayout title="">
<!DOCTYPE html>
<html lang="${locale!"en"}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="dark">
    <meta name="supported-color-schemes" content="dark">
    <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#0c0c0f;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0c0c0f;">
    <tr>
        <td align="center" style="padding:40px 16px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
                <tr>
                    <td align="center" style="padding:0 0 24px;">
                        <img src="${properties.logoUrl}" width="64" height="64" alt="Chariot" style="display:block;border:0;outline:none;text-decoration:none;width:64px;height:64px;">
                    </td>
                </tr>
                <tr>
                    <td style="background-color:#17171a;border:1px solid #353538;border-radius:15px;padding:40px 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:16px;line-height:1.6;color:#b7b7bb;">
                        <#if title?has_content>
                            <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:700;color:#f7f7f7;">${title}</h1>
                        </#if>
                        <#nested>
                    </td>
                </tr>
                <tr>
                    <td align="center" style="padding:24px 16px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:13px;line-height:1.6;color:#98989c;">
                        &copy; ${.now?string("yyyy")} Chariot. ${msg("emailFooterCopyright")}<br>
                        ${msg("emailFooterSupport")}
                    </td>
                </tr>
            </table>
        </td>
    </tr>
</table>
</body>
</html>
</#macro>

<#-- Primary action: solid primary fill, white text, pill radius (design.md 5.1). -->
<#macro button href label>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
    <tr>
        <td align="center" bgcolor="#4e00de" style="border-radius:36px;background-color:#4e00de;">
            <a href="${href}" style="display:inline-block;padding:14px 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:36px;">${label}</a>
        </td>
    </tr>
</table>
</#macro>

<#-- Secondary text block. -->
<#macro muted>
<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#98989c;"><#nested></p>
</#macro>

<#-- Fallback link when the button does not work. -->
<#macro fallbackLink href label>
<p style="margin:24px 0 0;padding-top:24px;border-top:1px solid #353538;font-size:13px;line-height:1.6;color:#98989c;">
    ${label}<br>
    <a href="${href}" style="color:#a98bff;text-decoration:underline;word-break:break-all;">${href}</a>
</p>
</#macro>
