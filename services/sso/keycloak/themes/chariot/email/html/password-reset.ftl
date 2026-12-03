<#import "template.ftl" as layout>
<@layout.emailLayout title=msg("passwordResetTitle")>
    <p style="margin:0 0 16px;">${msg("passwordResetBodyHtml")?no_esc}</p>
    <@layout.button href=link label=msg("passwordResetButton")/>
    <@layout.muted>${msg("passwordResetInfo")}</@layout.muted>
    <@layout.muted>${msg("passwordResetWarningText")}</@layout.muted>
    <@layout.fallbackLink href=link label=msg("passwordResetLinkLabel")/>
</@layout.emailLayout>
