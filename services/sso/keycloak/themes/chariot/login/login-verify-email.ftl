<#-- Step 2 of the two-step registration: e-mail verification (FR-user-email-verification). -->
<#import "template.ftl" as layout>
<#-- Keycloak's own warning repeats the lead text below: only errors and confirmations are shown. -->
<@layout.registrationLayout displayInfo=true displayMessage=!(message?? && message.type == 'warning'); section>
    <#if section = "header">
        <span class="form-step">${msg('formStep', 2, 2)}</span>
        <h1 id="kc-page-title" class="form-title">${msg('verifyEmail.header')}</h1>
    <#elseif section = "form">
        <div class="verify-email">
            <p class="verify-email__lead">${msg('verifyEmail.locked')}</p>
            <p class="verify-email__address">
                ${msg('verifyEmail.sentTo')}<br/>
                <strong>${(user.email!'')}</strong>
            </p>
            <p class="verify-email__hint">${msg('verifyEmail.hint')}</p>

            <form id="kc-verify-email-form" class="form-submit" action="${url.loginAction}" method="post">
                <input class="${properties.kcButtonClass!} ${properties.kcButtonPrimaryClass!} ${properties.kcButtonBlockClass!} ${properties.kcButtonLargeClass!}"
                       type="submit" value="${msg('verifyEmail.resend')}"/>
            </form>
        </div>
    <#elseif section = "info">
        <p class="verify-email__hint">
            <#if isAppInitiatedAction??>
                <a href="${url.loginAction}&cancel-aia=true">${msg('doCancel')}</a>
            <#else>
                ${msg('verifyEmail.wrongAddress')} <a href="${url.loginRestartFlowUrl}">${msg('verifyEmail.restart')}</a>
            </#if>
        </p>
    </#if>
</@layout.registrationLayout>
