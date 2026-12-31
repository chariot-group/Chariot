<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false>
<!DOCTYPE html>
<html class="${properties.kcHtmlClass!}"<#if realm.internationalizationEnabled> lang="${locale.currentLanguageTag}"</#if>>

<head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <meta name="robots" content="noindex, nofollow">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <#-- Color theme before the first paint (FR-frontend-design, Color theme). The app sends its device
         preference on every redirect (`chariot_theme` query parameter); it is remembered on this origin
         for later Keycloak pages. Missing or invalid: Dark. Mirrors THEME_INIT_SCRIPT (web lib/theme.ts). -->
    <script>
        (function () {
            var key = "chariot_theme";
            var valid = function (v) { return v === "dark" || v === "light" || v === "system"; };
            var preference = null;
            try { preference = new URLSearchParams(window.location.search).get(key); } catch (e) {}
            try {
                if (valid(preference)) { window.localStorage.setItem(key, preference); }
                else { preference = window.localStorage.getItem(key); }
            } catch (e) {}
            if (!valid(preference)) { preference = "dark"; }
            var theme = preference === "system"
                ? (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")
                : preference;
            document.documentElement.setAttribute("data-theme", theme);
        })();
    </script>

    <#if properties.meta?has_content>
        <#list properties.meta?split(' ') as meta>
            <meta name="${meta?split('==')[0]}" content="${meta?split('==')[1]}"/>
        </#list>
    </#if>
    <#assign themeVersion=properties.themeVersion!'1'>
    <title>${msg("loginTitle",(realm.displayName!''))}</title>
    <link rel="icon" href="${url.resourcesPath}/img/favicon.ico" />
    <link rel="icon" href="${url.resourcesPath}/img/favicon.svg" type="image/svg+xml" />
    <#if properties.stylesCommon?has_content>
        <#list properties.stylesCommon?split(' ') as style>
            <link href="${url.resourcesCommonPath}/${style}?v=${themeVersion}" rel="stylesheet" />
        </#list>
    </#if>
    <#if properties.styles?has_content>
        <#list properties.styles?split(' ') as style>
            <link href="${url.resourcesPath}/${style}?v=${themeVersion}" rel="stylesheet" />
        </#list>
    </#if>
    <#-- Theme CSS inlined: first paint does not wait for a stylesheet round trip on slow networks.
         @see FR-web-first-load-performance (Slow-network authentication round trip, requirement 15) -->
    <#if properties.inlineStyles?has_content>
        <style>
        <#list properties.inlineStyles?split(' ') as style>
<#include "resources/" + style parse=false>
        </#list>
        </style>
        <#-- url() inside inlined CSS resolves against the page URL: re-point theme assets. -->
        <style>
            body { background-image: url("${url.resourcesPath}/img/background.svg") !important; }
            :root[data-theme="light"] body { background-image: url("${url.resourcesPath}/img/background-light.svg") !important; }
            @font-face { font-family: FontAwesome; src: url("${url.resourcesPath}/fonts/fontawesome-webfont.woff2") format("woff2"); font-weight: 400; font-style: normal; font-display: block; }
        </style>
    </#if>
    <#if properties.scripts?has_content>
        <#list properties.scripts?split(' ') as script>
            <script src="${url.resourcesPath}/${script}?v=${themeVersion}" type="text/javascript"></script>
        </#list>
    </#if>
    <#if scripts??>
        <#list scripts as script>
            <script src="${script}" type="text/javascript"></script>
        </#list>
    </#if>
    <script type="text/javascript">
        document.addEventListener('DOMContentLoaded', function() {
            const toggleBtns = document.querySelectorAll('.toggle-password');
            toggleBtns.forEach(function(toggleBtn) {
                toggleBtn.setAttribute('aria-pressed', 'false');
                toggleBtn.addEventListener('click', function() {
                    const passwordWrapper = this.closest('.password-wrapper');
                    const passwordInput = passwordWrapper.querySelector('input');
                    const eyeOpen = this.querySelector('.eye-open');
                    const eyeClosed = this.querySelector('.eye-closed');
                    
                    if (passwordInput.type === 'password') {
                        passwordInput.type = 'text';
                        eyeOpen.style.display = 'none';
                        eyeClosed.style.display = 'block';
                        this.setAttribute('aria-pressed', 'true');
                    } else {
                        passwordInput.type = 'password';
                        eyeOpen.style.display = 'block';
                        eyeClosed.style.display = 'none';
                        this.setAttribute('aria-pressed', 'false');
                    }
                });
            });
        });
    </script>
</head>

<body class="${properties.kcBodyClass!}">
<div class="${properties.kcLoginClass!} login-pf-page">
    <!-- Logo en haut à droite -->
    <div class="logo-container">
        <img src="${url.resourcesPath}/img/logo.svg" width="87" height="34" alt="Chariot Logo" class="logo-image"/>
    </div>

    <div id="kc-container" class="${properties.kcContainerClass!}">
        <div id="kc-container-wrapper" class="${properties.kcContainerWrapperClass!}">
            
            <div id="kc-content">
                <div id="kc-content-wrapper">

                    <#-- App-initiated actions should not see warning messages about the need to complete the action -->
                    <#-- during login.                                                                               -->
                    <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
                        <div class="alert alert-${message.type}">
                            <#if message.type = 'success'><span class="${properties.kcFeedbackSuccessIcon!}"></span></#if>
                            <#if message.type = 'warning'><span class="${properties.kcFeedbackWarningIcon!}"></span></#if>
                            <#if message.type = 'error'><span class="${properties.kcFeedbackErrorIcon!}"></span></#if>
                            <#if message.type = 'info'><span class="${properties.kcFeedbackInfoIcon!}"></span></#if>
                            <span class="kc-feedback-text">${kcSanitize(message.summary)?no_esc}</span>
                        </div>
                    </#if>

                    <div id="kc-form" class="${properties.kcFormCardClass!} card-pf">
                        <div id="kc-header" class="${properties.kcHeaderClass!}">
                            <div id="kc-header-wrapper" class="${properties.kcHeaderWrapperClass!}">
                                <#nested "header">
                            </div>
                        </div>
                        
                        <div id="kc-form-wrapper">
                            <#nested "form">

                            <#if displayInfo>
                                <div id="kc-info" class="${properties.kcSignUpClass!}">
                                    <div id="kc-info-wrapper" class="${properties.kcInfoAreaWrapperClass!}">
                                        <#nested "info">
                                    </div>
                                </div>
                            </#if>
                        </div>
                    </div>

                </div>
            </div>

        </div>
    </div>
</div>
</body>
</html>
</#macro>
