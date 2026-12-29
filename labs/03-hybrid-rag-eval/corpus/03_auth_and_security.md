# Authentication and Security Standards

## Multi-Factor Authentication and Hardware Keys
All production console access requires phishing-resistant MFA using FIDO2 hardware security keys (YubiKey 5 series or equivalent). SMS one-time codes are prohibited for privileged infrastructure roles. Every engineer receives two enrolled keys so a backup remains locked away off-site.

## Token Rotation Failure AUTH-772
Service-to-service OAuth clients raise `AUTH-772` when an expired signing key (`kid`) is still cached by a downstream verifier after scheduled secret rotation. To resolve `AUTH-772`, force-refresh the JWKS endpoint cache on affected API gateways and verify that both the previous and newly minted keys overlap for a minimum 24-hour grace period in the Vault secret store.

## SSH Certificates and Zero-Trust VPN
Static long-lived SSH keys are disabled across staging and production hosts. Engineers request short-lived 8-hour SSH certificates through the WireGuard zero-trust portal after authenticating via SSO. Inactive VPN sessions terminate automatically after 12 hours.
