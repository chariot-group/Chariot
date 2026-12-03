<#-- Generic Keycloak information page, themed; never a dead end.
     E-mail validation (FR-user-email-verification, « Link landing »): the link must land on Chariot with no
     intermediate page. The « is this address yours » page proceeds on its own, and the « validated » /
     « account updated » pages redirect to the application with the emailValidated marker (toast).
     Each page keeps its button as a no-script fallback. -->
<#import "template.ftl" as layout>
<#-- Keycloak passes messageHeader either as a message key or already translated: match both. -->
<#function isHeader keys>
    <#local header = messageHeader!''>
    <#list keys as key>
        <#if header == key || header == msg(key)><#return true></#if>
    </#list>
    <#return false>
</#function>
<#assign emailConfirmPage = isHeader(['confirmEmailAddressVerificationHeader']) && actionUri?has_content>
<#assign emailValidatedPage = isHeader(['emailVerifiedMessageHeader', 'emailVerifiedAlreadyMessageHeader'])
    || (message?? && message.summary == msg('accountUpdatedMessage'))>
<#assign appUrl = pageRedirectUri!((client.baseUrl)!'')>
<#if emailValidatedPage && appUrl?has_content>
    <#assign appUrl = appUrl + (appUrl?contains('?')?then('&', '?')) + 'emailValidated=1'>
</#if>
<#assign autoUrl = emailConfirmPage?then(actionUri!'', (emailValidatedPage && appUrl?has_content)?then(appUrl, ''))>
<@layout.registrationLayout displayMessage=false; section>
    <#if section = "header">
        <h1 id="kc-page-title" class="form-title">
            <#if emailConfirmPage || emailValidatedPage>
                ${msg('verifyEmail.validating')}
            <#elseif messageHeader??>
                ${kcSanitize(msg("${messageHeader}"))?no_esc}
            <#else>
                ${message.summary}
            </#if>
        </h1>
    <#elseif section = "form">
        <div id="kc-info-message" class="verify-email">
            <p class="verify-email__lead" role="status">${message.summary}<#if requiredActions??><#list requiredActions>: <strong><#items as reqActionItem>${kcSanitize(msg("requiredAction.${reqActionItem}"))?no_esc}<#sep>, </#items></strong></#list></#if></p>
            <#if !skipLink??>
                <#if emailConfirmPage>
                    <a class="btn info-action" href="${actionUri}">${msg('info.proceed')}</a>
                <#elseif appUrl?has_content>
                    <a class="btn info-action" href="${appUrl}">${msg('info.backToApplication')}</a>
                <#elseif actionUri?has_content>
                    <a class="btn info-action" href="${actionUri}">${msg('info.proceed')}</a>
                <#else>
                    <p class="verify-email__hint">${msg('info.closePage')}</p>
                </#if>
            </#if>
        </div>
        <#if autoUrl?has_content>
            <#-- The URL travels HTML-escaped in an attribute: the browser decodes it, no JS string escaping. -->
            <span id="kc-auto-continue" data-url="${autoUrl}" hidden></span>
            <script type="text/javascript">
                window.location.replace(document.getElementById('kc-auto-continue').getAttribute('data-url'));
            </script>
        </#if>
    </#if>
</@layout.registrationLayout>
