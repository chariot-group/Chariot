<#-- Logout confirmation, themed. Keycloak shows it when a logout arrives without an ID token.
     It continues on its own only for « Back to sign in » of the e-mail step (flag set in this tab's
     sessionStorage by login-verify-email.ftl, so another site cannot trigger it); otherwise the
     user confirms (FR-user-email-verification). -->
<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=false; section>
    <#if section = "header">
        <h1 id="kc-page-title" class="form-title">${msg("logoutConfirmTitle")}</h1>
    <#elseif section = "form">
        <div id="kc-logout-confirm" class="verify-email">
            <p class="verify-email__lead">${msg("logoutConfirmHeader")}</p>
            <form id="kc-logout-confirm-form" class="verify-email__actions" action="${url.logoutConfirmAction}" method="POST">
                <input type="hidden" name="session_code" value="${logoutConfirm.code}">
                <input class="${properties.kcButtonClass!} ${properties.kcButtonPrimaryClass!} ${properties.kcButtonBlockClass!} ${properties.kcButtonLargeClass!}"
                       name="confirmLogout" id="kc-logout" type="submit" value="${msg("doLogout")}"/>
            </form>
            <#if !logoutConfirm.skipLink && (client.baseUrl)?has_content>
                <p class="verify-email__hint"><a href="${client.baseUrl}">${msg("backToApplication")}</a></p>
            </#if>
        </div>
        <script type="text/javascript">
            (function () {
                var flagged = false;
                try {
                    flagged = window.sessionStorage.getItem('chariot.backToSignIn') === '1';
                    window.sessionStorage.removeItem('chariot.backToSignIn');
                } catch (e) { flagged = false; }
                if (!flagged) return;
                var form = document.getElementById('kc-logout-confirm-form');
                var input = document.getElementById('kc-logout');
                if (form && input) {
                    // Keep the button name/value in the submission, as a real click would.
                    var hidden = document.createElement('input');
                    hidden.type = 'hidden';
                    hidden.name = input.name;
                    hidden.value = input.value;
                    form.appendChild(hidden);
                    form.submit();
                }
            })();
        </script>
    </#if>
</@layout.registrationLayout>
