# Applink provisioning sheet for BipodMukti

## Verified carrier access on 16 December 2026

During the 13 December check, the provider returned `E1303` because Render’s
outbound IPv4 was outside the approved application’s allowlist. Applink support
confirmed that the portal field is read-only for Service Providers and said it
was adding `74.220.52.69` while retaining the existing addresses.

The deployed server’s 16 December checks from `74.220.52.69` returned `S1000`
from the live Subscription base-size API. The [demo page](https://bipodmukti.onrender.com/demo)
shows the latest logged carrier response and its time. The handset workflow
shown in the public demo uses the simulated network.

Applink support recommends provisioning a static IPv4 address for sustained
carrier use. This Render deployment can use a different address later. If
`E1303` returns, compare the current Render egress with the provisioned allowlist.

## Original provisioning (checked in the portal 29 Nov 2026)

| Item | Value |
|---|---|
| SP account | `codekarkhana`, approval requested 23 Nov 00:26 |
| Application | **BipodSafe**, `APP_019173`, approved for testing 26 Nov (Limited Production; app names must be 4 to 9 characters) |
| APIs on the app | SMS and Subscription (OTP based subscription allowed). USSD requested from Applink: every USSD keyword on service code 213 showed as unavailable in the portal |
| SMS | shortcode `21213`, keyword `bipod` (`bm` was taken), MO and MT SMS enabled, receive URL `/api/applink/sms/receive`. Charging is ON: 2.00 BDT to the subscriber for each MO and each MT SMS (we created the app with no charging; the portal now shows this) |
| Subscription | notification URL `/api/applink/subscription/notify`, notifications ON, OTP-based subscription ON, USSD subscription OFF, no free trial. Charging ON: 1.00 BDT daily to the subscriber. Broadcast limit 9999/day. Subscribe by SMS: `START BipodSafe` to 21213 (Applink, 29 Nov) |
| Allowed hosts | `74.220.52.132,103.72.212.60` (original Render and dev addresses; the portal accepts individual addresses) |
| Whitelisted test SIM | One Banglalink team SIM, listed in the Applink portal |
| Read-only for us | number masking, advertisements and automatic content governance are ON; asked Applink to switch masking and ads off |
| Callback host | `https://bipodmukti.onrender.com` |

What to enter at **user.applink.com.bd → API → Create New App**, and what to set in `.env` afterwards.

## Before you start

1. **A public HTTPS host** for the callbacks. Our deployment: `https://<your-render-app>.onrender.com` (see `render.yaml`). Any HTTPS host works.
2. **The egress IP of that server**, for the app's allowed host addresses. Run this on the server itself:
   ```bash
   curl -4 https://api.ipify.org
   ```
   Render publishes the outbound IP ranges for each region on the service's "Connect → Outbound" tab. Ask Applink which stable host or supported range to provision. A single observed Render egress address can change.
3. **Whitelisted test numbers** (Limited Production): the Banglalink SIMs used in the demo (member, two family contacts, one volunteer). Banglalink numbers start with 019 or 014.

## Basic details

| Field | Value |
|---|---|
| Application name | BipodMukti |
| Description | Safety check-ins for basic phones in floods and cyclones. People dial a USSD code or send an SMS to say they are safe or need help; their family contacts get an SMS alert, with escalation to the next contact and local volunteers when nobody acknowledges. |
| APIs | SMS, USSD, Subscription (OTP comes with Subscription activation; select it if listed separately) |
| Number masking | Off (plain numbers). Family contacts are typed in as numbers, so we need plain MSISDNs. Ask Applink if masking is required. |

## SMS

| Field | Value |
|---|---|
| Keyword | `bipod` (registered; `bm` was taken) |
| Shortcode | assigned by Applink, put it in `APPLINK_SMS_SHORTCODE` |
| MO (receive) URL | `https://<host>/api/applink/sms/receive` |
| Delivery report URL | `https://<host>/api/applink/sms/report` |
| MO enabled | Yes |
| Charging | Set by Applink: 2.00 BDT to the subscriber per MO and per MT SMS (we asked for none) |

## USSD

| Field | Value |
|---|---|
| USSD code | assigned by Applink, put it in `APPLINK_USSD_CODE` |
| Receive URL | `https://<host>/api/applink/ussd/receive` |
| Charging | Not set (USSD is paused by Applink) |

## Subscription

| Field | Value |
|---|---|
| Notification URL | `https://<host>/api/applink/subscription/notify` |
| Frequency | Daily |
| Charging | 1.00 BDT per day to the subscriber. Organisers: "the service cannot be free", even for testing. `SUBSCRIPTION_TERMS` must say the same |

## After approval

Applink shows the `applicationId` in the portal and emails the API password to the registered address. Put both in the host's environment (never in git):

```
SIMULATOR_ENABLED=false
APPLINK_APP_ID=APP_......
APPLINK_PASSWORD=......
APPLINK_SMS_SHORTCODE=.....
APPLINK_USSD_CODE=*...#
```

Then check connectivity from the server with the cheapest call (Base Size), in the console: **Check Applink**. `S1000` means credentials, IP and provisioning are all correct. `E1313` = credentials, `E1303` = server IP not allowed, `E1309` = API not provisioned, `E1343` = number not whitelisted.

## Questions for the Applink mentoring session (24 to 30 Nov)

1. Can an app send MT SMS to a number that has not subscribed to it (a family contact receiving their first alert or invitation)? If not, should the contact first opt in with `BIPOD YES`, or through Subscription?
2. Are delivery reports available in Limited Production, and how fast do they usually arrive?
3. Can one app have both a USSD code and an SMS keyword on the same shortcode? Which USSD code format will we get?
4. Is the `vlrAddress` on the USSD callback usable to tell which upazila the caller is in? (We do not rely on it.)
5. What are the default per-second and per-day transaction limits (E1318/E1319) in Limited Production, and can they be raised for a roll call?
6. For the paid "Family Shield" plan after the pilot: which subscription price points and frequencies are allowed, and what is the revenue share?
7. Is `tel:all` broadcast allowed for public safety warnings to the whole subscriber base?
