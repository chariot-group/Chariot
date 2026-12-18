<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=!messagesPerField.existsError('firstName','lastName','email','username','password','password-confirm'); section>
    <#if section = "header">
        <#-- Step 1 of the two-step registration; step 2 is login-verify-email.ftl (FR-user-email-verification). -->
        <span class="form-step">${msg('formStep', 1, 2)}</span>
        <h1 id="kc-page-title" class="form-title">${msg('register.header')}</h1>
    <#elseif section = "form">
        <form id="kc-form-card" class="${properties.kcFormClass!}" action="${url.registrationAction}" method="post">
            <div class="form-fields-row">
                <div class="form-column">
                    <#if !realm.registrationEmailAsUsername>
                        <div class="${properties.kcFormGroupClass!}">
                            <input type="text" id="username" name="username"
                                value="${(register.formData.username!'')}" autocomplete="username"
                                autocapitalize="none" spellcheck="false"
                                aria-invalid="<#if messagesPerField.existsError('username')>true</#if>"
                                placeholder="${msg("username")}"
                            />

                            <#if messagesPerField.existsError('username')>
                                <span id="input-error-username" aria-live="polite">
                                    ${kcSanitize(messagesPerField.get('username'))?no_esc}
                                </span>
                            </#if>
                        </div>
                    </#if>

                    <div class="${properties.kcFormGroupClass!}">
                        <input type="text" id="firstName" name="firstName"
                            value="${(register.formData.firstName!'')}"
                            aria-invalid="<#if messagesPerField.existsError('firstName')>true</#if>"
                            placeholder="${msg('firstName')}"
                        />

                        <#if messagesPerField.existsError('firstName')>
                            <span id="input-error-firstname" aria-live="polite">
                                ${kcSanitize(messagesPerField.get('firstName'))?no_esc}
                            </span>
                        </#if>
                    </div>

                    <div class="${properties.kcFormGroupClass!}">
                        <input type="text" id="lastName" name="lastName"
                            value="${(register.formData.lastName!'')}"
                            aria-invalid="<#if messagesPerField.existsError('lastName')>true</#if>"
                            placeholder="${msg('lastName')}"
                        />

                        <#if messagesPerField.existsError('lastName')>
                            <span id="input-error-lastname" aria-live="polite">
                                ${kcSanitize(messagesPerField.get('lastName'))?no_esc}
                            </span>
                        </#if>
                    </div>
                </div>
                <div class="form-column">

                    <div class="${properties.kcFormGroupClass!}">
                        <input type="text" id="email" name="email"
                            value="${(register.formData.email!'')}" autocomplete="email"
                            aria-invalid="<#if messagesPerField.existsError('email')>true</#if>"
                            placeholder="${msg("email")}"
                        />

                        <#if messagesPerField.existsError('email')>
                            <span id="input-error-email" aria-live="polite">
                                ${kcSanitize(messagesPerField.get('email'))?no_esc}
                            </span>
                        </#if>
                    </div>

                    <#if passwordRequired??>
                        <div class="${properties.kcFormGroupClass!}">
                            <div class="password-wrapper">
                                <input type="password" id="password" name="password"
                                    autocomplete="new-password"
                                    aria-invalid="<#if messagesPerField.existsError('password','password-confirm')>true</#if>"
                                    placeholder="${msg('password')}"
                                />
                                <button type="button" class="toggle-password" aria-label="${msg('login.togglePasswordLabel')}">
                                    <svg class="eye-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path class="eye-open" d="M12 5C7 5 2.73 8.11 1 12.5C2.73 16.89 7 20 12 20C17 20 21.27 16.89 23 12.5C21.27 8.11 17 5 12 5ZM12 17.5C9.24 17.5 7 15.26 7 12.5C7 9.74 9.24 7.5 12 7.5C14.76 7.5 17 9.74 17 12.5C17 15.26 14.76 17.5 12 17.5ZM12 9.5C10.34 9.5 9 10.84 9 12.5C9 14.16 10.34 15.5 12 15.5C13.66 15.5 15 14.16 15 12.5C15 10.84 13.66 9.5 12 9.5Z" fill="currentColor"/>
                                        <path class="eye-closed" style="display: none;" d="M12 7C14.76 7 17 9.24 17 12C17 12.65 16.87 13.26 16.64 13.83L19.56 16.75C21.07 15.49 22.26 13.86 23 12C21.27 7.61 17 4.5 12 4.5C10.6 4.5 9.26 4.75 8.04 5.2L10.17 7.33C10.74 7.11 11.35 7 12 7ZM2 4.27L4.28 6.55L4.74 7.01C3.08 8.3 1.78 10.02 1 12C2.73 16.39 7 19.5 12 19.5C13.55 19.5 15.03 19.2 16.38 18.66L16.8 19.08L19.73 22L21 20.73L3.27 3L2 4.27ZM7.53 9.8L9.08 11.35C9.03 11.56 9 11.78 9 12C9 13.66 10.34 15 12 15C12.22 15 12.44 14.97 12.65 14.92L14.2 16.47C13.53 16.8 12.79 17 12 17C9.24 17 7 14.76 7 12C7 11.21 7.2 10.47 7.53 9.8ZM11.84 9.02L14.99 12.17L15.01 12.01C15.01 10.35 13.67 9.01 12.01 9.01L11.84 9.02Z" fill="currentColor"/>
                                    </svg>
                                </button>
                            </div>

                            <#if messagesPerField.existsError('password')>
                                <span id="input-error-password" class="${properties.kcInputErrorMessageClass!}" aria-live="polite">
                                    ${kcSanitize(messagesPerField.get('password'))?no_esc}
                                </span>
                            </#if>
                        </div>

                        <div class="${properties.kcFormGroupClass!}">
                            <div class="password-wrapper">
                                <input type="password" id="password-confirm" 
                                    name="password-confirm"
                                    aria-invalid="<#if messagesPerField.existsError('password-confirm')>true</#if>"
                                    placeholder="${msg('passwordConfirm')}"
                                />
                                <button type="button" class="toggle-password" aria-label="${msg('login.togglePasswordLabel')}">
                                    <svg class="eye-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path class="eye-open" d="M12 5C7 5 2.73 8.11 1 12.5C2.73 16.89 7 20 12 20C17 20 21.27 16.89 23 12.5C21.27 8.11 17 5 12 5ZM12 17.5C9.24 17.5 7 15.26 7 12.5C7 9.74 9.24 7.5 12 7.5C14.76 7.5 17 9.74 17 12.5C17 15.26 14.76 17.5 12 17.5ZM12 9.5C10.34 9.5 9 10.84 9 12.5C9 14.16 10.34 15.5 12 15.5C13.66 15.5 15 14.16 15 12.5C15 10.84 13.66 9.5 12 9.5Z" fill="currentColor"/>
                                        <path class="eye-closed" style="display: none;" d="M12 7C14.76 7 17 9.24 17 12C17 12.65 16.87 13.26 16.64 13.83L19.56 16.75C21.07 15.49 22.26 13.86 23 12C21.27 7.61 17 4.5 12 4.5C10.6 4.5 9.26 4.75 8.04 5.2L10.17 7.33C10.74 7.11 11.35 7 12 7ZM2 4.27L4.28 6.55L4.74 7.01C3.08 8.3 1.78 10.02 1 12C2.73 16.39 7 19.5 12 19.5C13.55 19.5 15.03 19.2 16.38 18.66L16.8 19.08L19.73 22L21 20.73L3.27 3L2 4.27ZM7.53 9.8L9.08 11.35C9.03 11.56 9 11.78 9 12C9 13.66 10.34 15 12 15C12.22 15 12.44 14.97 12.65 14.92L14.2 16.47C13.53 16.8 12.79 17 12 17C9.24 17 7 14.76 7 12C7 11.21 7.2 10.47 7.53 9.8ZM11.84 9.02L14.99 12.17L15.01 12.01C15.01 10.35 13.67 9.01 12.01 9.01L11.84 9.02Z" fill="currentColor"/>
                                    </svg>
                                </button>
                            </div>

                            <#if messagesPerField.existsError('password-confirm')>
                                <span id="input-error-password-confirm" class="${properties.kcInputErrorMessageClass!}" aria-live="polite">
                                    ${kcSanitize(messagesPerField.get('password-confirm'))?no_esc}
                                </span>
                            </#if>
                        </div>
                    </#if>
                </div>
            </div>

            <#-- Optional newsletter consent, a switch off by default (native checkbox with role="switch", like the
                 profile preferences, FR-frontend-button-system); off sends nothing. Wrapped in the same row / column / group structure as the fields so it shares their edges at every width (FR-profile-gdpr). -->
            <div class="form-fields-row register-newsletter-row">
                <div class="form-column">
                    <div class="form-group register-newsletter">
                        <input type="checkbox" role="switch" id="newsletterOptIn" name="newsletterOptIn" value="true"
                            <#if (register.formData.newsletterOptIn!'') == 'true'>checked</#if>
                            aria-describedby="newsletterOptIn-hint"
                        />
                        <div>
                            <label for="newsletterOptIn">${msg('register.newsletter')}</label>
                            <p id="newsletterOptIn-hint" class="register-newsletter__hint">
                                ${msg('register.newsletterHint')}
                                <#if (properties.privacyPolicyUrl!'')?has_content>
                                    <a href="${properties.privacyPolicyUrl}" target="_blank" rel="noopener noreferrer">${msg('register.privacyPolicy')}</a>
                                </#if>
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <#-- Character sheet field help, a switch on by default (FR-character-field-help). The switch has no
                 name: the hidden input carries "true" / "false" so a switch turned off still sends "false"
                 (a single-valued attribute). Without JavaScript the help simply stays on. -->
            <div class="form-fields-row register-newsletter-row">
                <div class="form-column">
                    <div class="form-group register-newsletter">
                        <input type="hidden" id="showFieldHelp" name="showFieldHelp"
                            value="<#if (register.formData.showFieldHelp!'') == 'false'>false<#else>true</#if>"
                        />
                        <input type="checkbox" role="switch" id="showFieldHelpChoice"
                            <#if (register.formData.showFieldHelp!'') != 'false'>checked</#if>
                            aria-describedby="showFieldHelp-hint"
                            onchange="document.getElementById('showFieldHelp').value = this.checked ? 'true' : 'false';"
                        />
                        <div>
                            <label for="showFieldHelpChoice">${msg('register.fieldHelp')}</label>
                            <p id="showFieldHelp-hint" class="register-newsletter__hint">
                                ${msg('register.fieldHelpHint')}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div class="form-submit">
                <input class="${properties.kcButtonClass!} ${properties.kcButtonPrimaryClass!} ${properties.kcButtonBlockClass!} ${properties.kcButtonLargeClass!}" type="submit" value="${msg('doRegister')}"/>
                    
                <div id="kc-registration-container">
                    <div id="kc-registration">
                        <span>${msg('register.haveAccountText')} <a tabindex="6" href="${url.loginUrl}">${msg('register.loginLink')}</a></span>
                    </div>
                </div>
            </div>
        </form>
        <script type="text/javascript">
            // Convenience only: the API and Keycloak validators remain authoritative (FR-user-profile-keycloak).
            (function () {
                var form = document.getElementById('kc-form-card');
                if (!form) return;
                var clean = function (v) {
                    return v.normalize('NFC').replace(/[\u2018\u2019\u02BC]/g, "'").replace(/\s+/g, ' ').trim();
                };
                var titleCase = function (v) {
                    var isUpper = function (w) { return w === w.toUpperCase() && w !== w.toLowerCase(); };
                    var parts = clean(v).split(/([ '-])/);
                    var capitals = parts.some(function (w) { return Array.from(w).length >= 3 && isUpper(w); });
                    return parts.map(function (w) {
                        if (w === '' || /^[ '-]$/.test(w)) return w;
                        // 2-letter initials in upper case (MJ) are kept, unless the whole name is typed in capitals
                        if (!capitals && Array.from(w).length === 2 && isUpper(w)) return w;
                        var chars = Array.from(w.toLowerCase());
                        return chars[0].toUpperCase() + chars.slice(1).join('');
                    }).join('');
                };
                // Username: lower case as typed or pasted, caret kept in place (FR-user-profile-keycloak, Username rules).
                var username = document.getElementById('username');
                if (username) {
                    var lowerUsername = function () {
                        var v = username.value;
                        var lower = v.toLowerCase();
                        if (lower === v) return;
                        var start = username.selectionStart;
                        var end = username.selectionEnd;
                        username.value = lower;
                        // toLowerCase() can change the length (e.g. U+0130): only restore the caret when it did not.
                        if (lower.length === v.length && start !== null && end !== null) {
                            username.setSelectionRange(start, end);
                        }
                    };
                    username.addEventListener('input', lowerUsername);
                    lowerUsername();
                }
                form.addEventListener('submit', function () {
                    ['firstName', 'lastName'].forEach(function (id) {
                        var el = document.getElementById(id);
                        if (el) el.value = titleCase(el.value);
                    });
                });
            })();
        </script>
    </#if>
</@layout.registrationLayout>
