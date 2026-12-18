<#import "template.ftl" as layout>
<@layout.emailLayout title=msg("emailVerificationTitle")>
    <p style="margin:0 0 16px;">${msg("emailVerificationBodyHtml")?no_esc}</p>
    <@layout.button href=link label=msg("emailVerificationButton")/>
    <@layout.muted>${msg("emailVerificationWhy")}</@layout.muted>
    <@layout.muted>${msg("emailVerificationInfo", linkExpirationFormatter(linkExpiration))}</@layout.muted>
    <@layout.muted>${msg("emailVerificationWarningText")}</@layout.muted>
    <@layout.fallbackLink href=link label=msg("emailVerificationLinkLabel")/>
</@layout.emailLayout>
