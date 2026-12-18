<#-- Step 2 of the two-step registration: e-mail verification (FR-user-email-verification). -->
<#import "template.ftl" as layout>
<#-- Keycloak's own warning repeats the text below: only errors and confirmations are shown. -->
<@layout.registrationLayout displayInfo=true displayMessage=!(message?? && message.type == 'warning'); section>
    <#if section = "header">
        <span class="form-step">${msg('formStep', 2, 2)}</span>
        <h1 id="kc-page-title" class="form-title">${msg('verifyEmail.header')}</h1>
    <#elseif section = "form">
        <div class="verify-email">
            <#-- One text level under the title, then one muted hint. -->
            <p class="verify-email__lead">${kcSanitize(msg('verifyEmail.sentTo', (user.email!'')))?no_esc}</p>
            <p class="verify-email__hint">${msg('verifyEmail.hint')}</p>

            <form id="kc-verify-email-form" class="verify-email__actions" action="${url.loginAction}" method="post">
                <input class="${properties.kcButtonClass!} ${properties.kcButtonPrimaryClass!} ${properties.kcButtonBlockClass!} ${properties.kcButtonLargeClass!}"
                       type="submit" value="${msg('verifyEmail.resend')}"/>
            </form>
        </div>
    <#elseif section = "info">
        <p class="verify-email__hint">
            <#if isAppInitiatedAction??>
                <a href="${url.loginAction}&cancel-aia=true">${msg('doCancel')}</a>
            <#else>
                <#-- « Back to sign in » must never sign in directly: if the link was validated meanwhile (another tab),
                     a session exists, so it goes through logout first, then back to the application's sign-in.
                     The restart URL stays as the no-script fallback. -->
                ${msg('verifyEmail.wrongAddress')}
                <a id="kc-back-to-sign-in" href="${url.loginRestartFlowUrl}"
                   data-logout-url="${url.loginRestartFlowUrl?keep_before('/login-actions/')}/protocol/openid-connect/logout"
                   data-client-id="${(client.clientId)!''}">${msg('verifyEmail.restart')}</a>
            </#if>
        </p>
        <script type="text/javascript">
            (function () {
                var link = document.getElementById('kc-back-to-sign-in');
                if (!link) return;
                // The application URL travels in Keycloak's client_data parameter (base64url JSON, « ru »).
                var appUrl = null;
                try {
                    var data = new URLSearchParams(window.location.search).get('client_data');
                    if (data) {
                        var json = JSON.parse(atob(data.replace(/-/g, '+').replace(/_/g, '/')));
                        appUrl = json && json.ru;
                    }
                } catch (e) { appUrl = null; }
                var clientId = link.getAttribute('data-client-id');
                if (!appUrl || !clientId) return;
                link.addEventListener('click', function (event) {
                    event.preventDefault();
                    // Lets the themed logout confirmation continue on its own for this navigation only.
                    try { window.sessionStorage.setItem('chariot.backToSignIn', '1'); } catch (e) { /* fallback: confirm page */ }
                    window.location.assign(link.getAttribute('data-logout-url')
                        + '?client_id=' + encodeURIComponent(clientId)
                        + '&post_logout_redirect_uri=' + encodeURIComponent(appUrl));
                });
            })();
        </script>
    </#if>
</@layout.registrationLayout>
