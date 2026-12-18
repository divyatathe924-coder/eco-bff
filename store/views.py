import base64
import hashlib
import hmac
import json
import math
import os
import re
import secrets
import urllib.error
import urllib.parse
import urllib.request
from datetime import timedelta
from decimal import Decimal
from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Avg, F, Q, Sum
from django.shortcuts import render
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .models import (
    Address, Brand, BulkQuote, Cart, CartItem, Category, Coupon, GiftCard,
    Newsletter, Order, OrderItem, OtpChallenge, Payment, Product, ProductQuestion,
    Review, Subscription, User, WalletTransaction, Wishlist
)
from .serializers import (
    AddressSerializer, BrandSerializer, BulkQuoteSerializer, CartItemSerializer, CategorySerializer,
    CouponSerializer, OrderSerializer, ProductQuestionSerializer,
    ProductSerializer, ReviewSerializer, SubscriptionSerializer,
    UserSerializer, WalletTransactionSerializer
)


def storefront_view(request):
    return render(request, "store/index.html")


def _issue_tokens(user: User):
    refresh = RefreshToken.for_user(user)
    return {
        "token": str(refresh.access_token),
        "refresh": str(refresh),
        "user": UserSerializer(user).data,
    }


def _cart_items_payload(user: User):
    cart, _ = Cart.objects.get_or_create(user=user)
    items = (
        CartItem.objects.filter(cart=cart)
        .select_related("product", "product__category", "product__brand")
        .order_by("-id")
    )
    return CartItemSerializer(items, many=True).data


def _wishlist_payload(user: User):
    items = (
        Wishlist.objects.filter(user=user)
        .select_related("product", "product__category", "product__brand")
        .order_by("-id")
    )
    return ProductSerializer([w.product for w in items], many=True).data


# --- AUTHENTICATION ---
@api_view(["POST"])
@permission_classes([AllowAny])
def register_view(request):
    name = (request.data.get("name") or "").strip()
    email = (request.data.get("email") or "").strip().lower()
    password = request.data.get("password") or ""
    phone = (request.data.get("phone") or "").strip()

    if not name or "@" not in email or len(password) < 8:
        return Response({"error": "Name, valid email, and password (8+ characters) are required."}, status=400)
    if User.objects.filter(email=email).exists():
        return Response({"error": "An account with this email already exists."}, status=409)

    with transaction.atomic():
        user = User.objects.create_user(
            username=email,
            email=email,
            password=password,
            first_name=name,
            phone=phone,
            green_points=150,
            wallet_balance=Decimal("1000.00"),
        )
        Cart.objects.create(user=user)
        WalletTransaction.objects.create(
            user=user,
            amount=Decimal("1000.00"),
            type="credit",
            description="Welcome Eco-Wallet Bonus Credit",
        )
    return Response(_issue_tokens(user), status=201)


@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    email = (request.data.get("email") or "").strip().lower()
    password = request.data.get("password") or ""
    user = User.objects.filter(email=email).first()
    if not user or not user.check_password(password):
        return Response({"error": "Invalid email or password."}, status=401)
    return Response(_issue_tokens(user))


def _normalize_otp_identifier(channel: str, raw: str):
    cleaned = (raw or "").strip()
    if channel == "email":
        email = cleaned.lower()
        if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$", email):
            return None, None, "Please enter a valid email address."
        local, domain = email.split("@", 1)
        masked_local = f"{local[0]}*" if len(local) <= 2 else f"{local[:2]}***{local[-1]}"
        return email, f"{masked_local}@{domain}", None
    if channel == "mobile":
        digits_only = re.sub(r"[\s\-()]", "", cleaned)
        if re.match(r"^[6-9]\d{9}$", digits_only):
            normalized = f"+91{digits_only}"
        elif re.match(r"^0[6-9]\d{9}$", digits_only):
            normalized = f"+91{digits_only[1:]}"
        elif re.match(r"^\+?91[6-9]\d{9}$", digits_only):
            normalized = f"+{digits_only.lstrip('+')}"
        elif re.match(r"^\+\d{8,15}$", digits_only):
            normalized = digits_only
        elif re.match(r"^\d{10}$", digits_only):
            normalized = f"+91{digits_only}"
        else:
            return None, None, "Enter a valid 10-digit mobile number (e.g. 9876543210)."
        tail = normalized[-2:]
        prefix = normalized[: min(5, max(1, len(normalized) - 4))]
        return normalized, f"{prefix}XXXXXX{tail}", None
    return None, None, "Invalid verification channel."


def _hash_otp_code(channel: str, identifier: str, code: str) -> str:
    key = str(settings.SECRET_KEY).encode("utf-8")
    msg = f"{channel}:{identifier}:{code}".encode("utf-8")
    return hmac.new(key, msg, hashlib.sha256).hexdigest()


def _get_otp_provider_status():
    force_sandbox = os.environ.get("OTP_DELIVERY_MODE", "").strip().lower() == "sandbox"
    sid = os.environ.get("TWILIO_ACCOUNT_SID", "").strip()
    token = os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
    raw_from = re.sub(r"[\s\-()]", "", os.environ.get("TWILIO_FROM_NUMBER", "").strip())

    twilio_issue = None
    if not force_sandbox and sid and token and raw_from:
        if not re.match(r"^AC[a-fA-F0-9]{32}$", sid):
            twilio_issue = 'TWILIO_ACCOUNT_SID must start with "AC" (34 characters) from your Twilio Console Dashboard.'
        elif re.match(r"^(\+?91|0)?[6-9]\d{9}$", raw_from):
            twilio_issue = "TWILIO_FROM_NUMBER looks like a personal +91 mobile number rather than a Twilio virtual number."
        elif not re.match(r"^\+?[1-9]\d{9,14}$", raw_from) and not re.match(r"^MG[a-fA-F0-9]{32}$", raw_from):
            twilio_issue = "TWILIO_FROM_NUMBER should be your Twilio phone number with country code (for example +14155551234)."

    twilio_ok = not force_sandbox and bool(sid and token and raw_from) and not twilio_issue
    textbee_ok = not force_sandbox and bool(os.environ.get("TEXTBEE_API_KEY", "").strip())
    fast2sms_ok = not force_sandbox and bool(os.environ.get("FAST2SMS_API_KEY", "").strip())
    msg91_ok = not force_sandbox and bool(
        os.environ.get("MSG91_AUTH_KEY", "").strip()
        and os.environ.get("MSG91_TEMPLATE_ID", "").strip()
    )
    resend_ok = not force_sandbox and bool(os.environ.get("RESEND_API_KEY", "").strip())
    smtp_ok = not force_sandbox and bool(getattr(settings, "EMAIL_HOST", ""))

    sms_providers = []
    if textbee_ok:
        sms_providers.append("TextBee")
    if fast2sms_ok:
        sms_providers.append("Fast2SMS")
    if msg91_ok:
        sms_providers.append("MSG91")
    if twilio_ok:
        sms_providers.append("Twilio")

    email_provider = "Resend" if resend_ok else ("SMTP" if smtp_ok else None)
    return {
        "force_sandbox": force_sandbox,
        "twilio_ok": twilio_ok,
        "textbee_ok": textbee_ok,
        "fast2sms_ok": fast2sms_ok,
        "msg91_ok": msg91_ok,
        "resend_ok": resend_ok,
        "smtp_ok": smtp_ok,
        "sms": {
            "configured": len(sms_providers) > 0,
            "provider": sms_providers[0] if sms_providers else None,
            "providers": sms_providers,
            "configIssue": twilio_issue,
        },
        "email": {
            "configured": bool(email_provider),
            "provider": email_provider,
        },
    }


def _extract_webotp_hostname(request) -> str:
    raw = (request.META.get("HTTP_X_FORWARDED_HOST") or request.get_host() or "").split(",")[0].strip()
    host_only = raw.split(":")[0]
    return re.sub(r"[^a-zA-Z0-9.-]", "", host_only)


def _http_json_post(url: str, payload: dict, headers: dict, timeout: int = 12):
    body = json.dumps(payload).encode("utf-8")
    req_obj = urllib.request.Request(url, data=body, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req_obj, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8")
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as exc:
        err_raw = exc.read().decode("utf-8", errors="ignore")
        try:
            err_json = json.loads(err_raw) if err_raw else {}
        except Exception:
            err_json = {"message": err_raw}
        return exc.code, err_json


def _dispatch_live_sms_otp(to_phone_e164: str, otp_code: str, safe_host: str) -> str:
    status = _get_otp_provider_status()
    sms_body = (
        f"Your EARTHLY verification code is {otp_code}. Valid for 5 minutes.\n\n@{safe_host} #{otp_code}"
        if safe_host
        else f"Your EARTHLY verification code is {otp_code}. Valid for 5 minutes."
    )
    is_india = bool(re.match(r"^\+91\d{10}$", to_phone_e164))

    if status["textbee_ok"]:
        api_key = os.environ.get("TEXTBEE_API_KEY", "").strip()
        device_id = os.environ.get("TEXTBEE_DEVICE_ID", "").strip()
        textbee_payload = {"recipients": [to_phone_e164], "message": sms_body}
        if device_id:
            textbee_payload["deviceId"] = device_id
        code, payload = _http_json_post(
            "https://api.textbee.dev/api/v1/gateway/send-sms",
            textbee_payload,
            {"x-api-key": api_key, "Content-Type": "application/json"},
        )
        if code >= 400 or payload.get("success") is False or payload.get("error"):
            raise RuntimeError(
                payload.get("error") or payload.get("message") or f"TextBee gateway error ({code})"
            )
        return "TextBee"

    if status["fast2sms_ok"] and is_india:
        api_key = os.environ.get("FAST2SMS_API_KEY", "").strip()
        raw_route = os.environ.get("FAST2SMS_ROUTE", "q").strip().lower()
        fast2sms_route = "otp" if raw_route == "otp" else "q"
        fast2sms_payload = (
            {
                "route": "otp",
                "variables_values": otp_code,
                "numbers": to_phone_e164[3:],
                "flash": 0,
            }
            if fast2sms_route == "otp"
            else {
                "route": "q",
                "message": sms_body,
                "numbers": to_phone_e164[3:],
                "flash": 0,
            }
        )
        code, payload = _http_json_post(
            "https://www.fast2sms.com/dev/bulkV2",
            fast2sms_payload,
            {"authorization": api_key, "Content-Type": "application/json"},
        )
        if code >= 400 or payload.get("return") is False:
            msg = payload.get("message")
            if isinstance(msg, list):
                msg = ", ".join(str(m) for m in msg)
            raise RuntimeError(msg or f"Fast2SMS gateway error ({code})")
        return "Fast2SMS"

    if status["msg91_ok"] and is_india:
        auth_key = os.environ.get("MSG91_AUTH_KEY", "").strip()
        template_id = os.environ.get("MSG91_TEMPLATE_ID", "").strip()
        mobile_no_plus = to_phone_e164.lstrip("+")
        code, payload = _http_json_post(
            "https://control.msg91.com/api/v5/otp",
            {"template_id": template_id, "mobile": mobile_no_plus, "otp": otp_code},
            {"authkey": auth_key, "Content-Type": "application/json"},
        )
        if code >= 400 or payload.get("type") == "error":
            raise RuntimeError(payload.get("message") or f"MSG91 gateway error ({code})")
        return "MSG91"

    if status["twilio_ok"]:
        sid = os.environ.get("TWILIO_ACCOUNT_SID", "").strip()
        token = os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
        raw_from = re.sub(r"[\s\-()]", "", os.environ.get("TWILIO_FROM_NUMBER", "").strip())
        basic = base64.b64encode(f"{sid}:{token}".encode("utf-8")).decode("ascii")
        form_data = {"To": to_phone_e164, "Body": sms_body}
        if re.match(r"^MG[a-fA-F0-9]{32}$", raw_from):
            form_data["MessagingServiceSid"] = raw_from
        else:
            form_data["From"] = f"+{raw_from}" if re.match(r"^\d{10,15}$", raw_from) else raw_from
        encoded_form = urllib.parse.urlencode(form_data).encode("utf-8")
        safe_sid = urllib.parse.quote(sid, safe="")
        req_obj = urllib.request.Request(
            f"https://api.twilio.com/2010-04-01/Accounts/{safe_sid}/Messages.json",
            data=encoded_form,
            headers={
                "Authorization": f"Basic {basic}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req_obj, timeout=12):
                return "Twilio"
        except urllib.error.HTTPError as exc:
            err_raw = exc.read().decode("utf-8", errors="ignore")
            err_code = 0
            err_msg = err_raw
            try:
                err_json = json.loads(err_raw)
                err_msg = str(err_json.get("message") or err_raw)
                err_code = int(err_json.get("code") or 0)
            except Exception:
                pass
            if err_code in (21608, 21606) or re.search(r"verified recipient|trial phone number", err_msg, re.I):
                raise RuntimeError(
                    status["sms"].get("configIssue")
                    or "Twilio Trial restriction: (1) Claim your free Twilio phone number on Twilio Console Dashboard and set it as TWILIO_FROM_NUMBER, (2) Add your mobile number under Twilio Console → Phone Numbers → Manage → Verified Caller IDs, and (3) Enable India (+91) under Messaging → Settings → Geo Permissions."
                )
            if err_code == 21408 or "not been enabled for the region" in err_msg.lower():
                raise RuntimeError(
                    "Twilio Geo-Permissions for India (+91) is disabled. Enable India under Twilio Console → Messaging → Settings → Geo Permissions."
                )
            if err_code == 20003 or exc.code == 401:
                raise RuntimeError(
                    "Twilio authentication failed. Re-check TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in environment."
                )
            if err_code in (21212, 21659) or "not a valid phone number" in err_msg.lower():
                raise RuntimeError(
                    "Invalid TWILIO_FROM_NUMBER. Set it to your Twilio-issued virtual number (e.g. +14155551234), not your personal phone."
                )
            raise RuntimeError(err_msg or f"Twilio SMS error ({exc.code})")

    raise RuntimeError("Selected SMS gateway only supports +91 Indian numbers unless Twilio is configured.")


def _dispatch_live_email_otp(to_email: str, otp_code: str) -> str:
    resend_key = os.environ.get("RESEND_API_KEY", "").strip()
    from_email = os.environ.get("OTP_FROM_EMAIL", "").strip() or "EARTHLY Verification <onboarding@resend.dev>"
    if resend_key:
        code, payload = _http_json_post(
            "https://api.resend.com/emails",
            {
                "from": from_email,
                "to": [to_email],
                "subject": f"Your EARTHLY verification code: {otp_code}",
                "text": f"Your EARTHLY 6-digit verification code is {otp_code}. It expires in 5 minutes.",
                "html": (
                    '<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;'
                    'border:1px solid #e2e8f0;border-radius:12px;"><h2 style="color:#14532D;margin-top:0;">'
                    'EARTHLY Verification Code</h2><p style="color:#334155;">Enter this 6-digit code to sign in:</p>'
                    f'<div style="font-size:28px;font-weight:700;letter-spacing:6px;color:#15803D;padding:12px 0;">{otp_code}</div>'
                    '<p style="font-size:12px;color:#64748b;">Valid for 5 minutes. Never share this code.</p></div>'
                ),
            },
            {"Authorization": f"Bearer {resend_key}", "Content-Type": "application/json"},
        )
        if code >= 400:
            err_obj = payload.get("error") if isinstance(payload.get("error"), dict) else {}
            raise RuntimeError(payload.get("message") or err_obj.get("message") or f"Email gateway error ({code})")
        return "Resend"

    if getattr(settings, "EMAIL_HOST", ""):
        send_mail(
            subject=f"Your EARTHLY verification code: {otp_code}",
            message=f"Your EARTHLY 6-digit verification code is {otp_code}. Valid for 5 minutes.",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[to_email],
            fail_silently=False,
        )
        return "SMTP"

    raise RuntimeError("No email provider configured.")


@api_view(["GET"])
@permission_classes([AllowAny])
def otp_providers_view(request):
    status = _get_otp_provider_status()
    return Response({"sms": status["sms"], "email": status["email"]})


@api_view(["POST"])
@permission_classes([AllowAny])
def otp_request_view(request):
    channel = "mobile" if request.data.get("channel") == "mobile" else "email"
    name_hint = str(request.data.get("name") or "").strip()[:80]
    normalized, masked, err = _normalize_otp_identifier(channel, str(request.data.get("identifier") or ""))
    if err:
        return Response({"error": err}, status=400)

    now = timezone.now()
    recent = OtpChallenge.objects.filter(channel=channel, identifier=normalized, consumed=False).first()
    if recent and recent.cooldown_until > now:
        wait_sec = max(1, int((recent.cooldown_until - now).total_seconds()))
        return Response({"error": f"Please wait {wait_sec}s before requesting another OTP."}, status=429)

    otp_code = f"{secrets.randbelow(900000) + 100000}"
    otp_hash = _hash_otp_code(channel, normalized, otp_code)

    with transaction.atomic():
        OtpChallenge.objects.filter(channel=channel, identifier=normalized, consumed=False).update(consumed=True)
        challenge = OtpChallenge.objects.create(
            channel=channel,
            identifier=normalized,
            otp_hash=otp_hash,
            name_hint=name_hint,
            expires_at=now + timedelta(minutes=5),
            cooldown_until=now + timedelta(seconds=20),
        )

    providers = _get_otp_provider_status()
    live_configured = providers["sms"]["configured"] if channel == "mobile" else providers["email"]["configured"]

    if live_configured:
        try:
            provider = (
                _dispatch_live_sms_otp(normalized, otp_code, _extract_webotp_hostname(request))
                if channel == "mobile"
                else _dispatch_live_email_otp(normalized, otp_code)
            )
            return Response({
                "message": f"Real 6-digit OTP sent via {provider} to {masked}.",
                "channel": channel,
                "identifier": normalized,
                "maskedDestination": masked,
                "expiresInSeconds": 300,
                "cooldownSeconds": 20,
                "deliveryMode": "live",
                "provider": provider,
            })
        except Exception as exc:
            challenge.consumed = True
            challenge.save(update_fields=["consumed"])
            return Response({"error": f"Could not deliver OTP to {masked}: {exc}"}, status=502)

    return Response({
        "message": f"6-digit verification OTP ready for {masked}.",
        "channel": channel,
        "identifier": normalized,
        "maskedDestination": masked,
        "expiresInSeconds": 300,
        "cooldownSeconds": 20,
        "deliveryMode": "sandbox",
        "provider": None,
        "previewOtp": otp_code,
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def quick_login_view(request):
    channel = "mobile" if request.data.get("channel") == "mobile" else "email"
    name_input = str(request.data.get("name") or "").strip()[:80]
    normalized, _, err = _normalize_otp_identifier(channel, str(request.data.get("identifier") or ""))
    if err:
        return Response({"error": err}, status=400)

    if channel == "email":
        user = User.objects.filter(email=normalized).first()
    else:
        bare_ten = re.sub(r"^\+91", "", normalized)
        user = User.objects.filter(Q(phone=normalized) | Q(phone=bare_ten)).first()

    if user and (user.is_staff or user.has_usable_password()):
        return Response(
            {"error": "This account is protected by a password. Please sign in on the Password tab."},
            status=403,
        )

    is_new_user = False
    if not user:
        is_new_user = True
        fallback = (
            re.sub(r"[._-]+", " ", normalized.split("@", 1)[0])
            if channel == "email"
            else f"Shopper {normalized[-4:]}"
        )
        clean_name = (name_input or fallback).title()
        clean_digits = re.sub(r"\D", "", normalized)
        synthetic_email = (
            normalized if channel == "email" else f"mobile_{clean_digits}@otp.earthly.in"
        )
        with transaction.atomic():
            user = User(
                username=synthetic_email,
                email=synthetic_email,
                first_name=clean_name,
                phone=normalized if channel == "mobile" else "",
                green_points=150,
                wallet_balance=Decimal("1000.00"),
            )
            user.set_unusable_password()
            user.save()
            Cart.objects.create(user=user)
            WalletTransaction.objects.create(
                user=user,
                amount=Decimal("1000.00"),
                type="credit",
                description="Welcome Eco-Wallet Bonus Credit",
            )

    payload = _issue_tokens(user)
    payload["isNewUser"] = is_new_user
    return Response(payload)


@api_view(["POST"])
@permission_classes([AllowAny])
def phone_gate_verify_view(request):
    otp_input = re.sub(r"\D", "", str(request.data.get("otp") or ""))[:6]
    normalized, masked, err = _normalize_otp_identifier("mobile", str(request.data.get("identifier") or ""))
    if err:
        return Response({"error": err}, status=400)
    if len(otp_input) != 6:
        return Response({"error": "Please enter the 6-digit OTP code."}, status=400)

    challenge = OtpChallenge.objects.filter(channel="mobile", identifier=normalized, consumed=False).first()
    if not challenge:
        return Response({"error": "No active OTP found. Tap Send OTP first."}, status=400)
    if challenge.expires_at < timezone.now():
        challenge.consumed = True
        challenge.save(update_fields=["consumed"])
        return Response({"error": "This OTP has expired. Please request a fresh OTP."}, status=400)
    if challenge.attempts >= 5:
        challenge.consumed = True
        challenge.save(update_fields=["consumed"])
        return Response({"error": "Too many invalid OTP attempts. Request a new OTP."}, status=429)

    candidate_hash = _hash_otp_code("mobile", normalized, otp_input)
    if not hmac.compare_digest(candidate_hash, challenge.otp_hash):
        challenge.attempts += 1
        challenge.save(update_fields=["attempts"])
        remaining = max(0, 5 - challenge.attempts)
        msg = (
            f"Incorrect OTP. {remaining} attempt{'s' if remaining != 1 else ''} left."
            if remaining > 0
            else "Maximum attempts reached. Request a new OTP."
        )
        return Response({"error": msg}, status=401)

    challenge.consumed = True
    challenge.save(update_fields=["consumed"])
    return Response({"verified": True, "phone": normalized, "maskedPhone": masked})


@api_view(["POST"])
@permission_classes([AllowAny])
def otp_verify_view(request):
    channel = "mobile" if request.data.get("channel") == "mobile" else "email"
    otp_input = re.sub(r"\D", "", str(request.data.get("otp") or ""))[:6]
    name_input = str(request.data.get("name") or "").strip()[:80]
    normalized, _, err = _normalize_otp_identifier(channel, str(request.data.get("identifier") or ""))
    if err:
        return Response({"error": err}, status=400)
    if len(otp_input) != 6:
        return Response({"error": "Please enter the 6-digit verification code."}, status=400)

    challenge = OtpChallenge.objects.filter(channel=channel, identifier=normalized, consumed=False).first()
    if not challenge:
        return Response({"error": "No active OTP found. Please request a new code."}, status=400)
    if challenge.expires_at < timezone.now():
        challenge.consumed = True
        challenge.save(update_fields=["consumed"])
        return Response({"error": "This OTP has expired. Please request a fresh code."}, status=400)
    if challenge.attempts >= 5:
        challenge.consumed = True
        challenge.save(update_fields=["consumed"])
        return Response({"error": "Too many invalid OTP attempts. Request a new code."}, status=429)

    candidate_hash = _hash_otp_code(channel, normalized, otp_input)
    if not hmac.compare_digest(candidate_hash, challenge.otp_hash):
        challenge.attempts += 1
        challenge.save(update_fields=["attempts"])
        remaining = max(0, 5 - challenge.attempts)
        msg = (
            f"Incorrect OTP. {remaining} attempt{'s' if remaining != 1 else ''} left."
            if remaining > 0
            else "Maximum attempts reached. Request a new OTP."
        )
        return Response({"error": msg}, status=401)

    with transaction.atomic():
        challenge.consumed = True
        challenge.save(update_fields=["consumed"])

        if channel == "email":
            user = User.objects.filter(email=normalized).first()
        else:
            bare_ten = re.sub(r"^\+91", "", normalized)
            user = User.objects.filter(Q(phone=normalized) | Q(phone=bare_ten)).first()

        is_new_user = False
        if not user:
            is_new_user = True
            fallback = (
                re.sub(r"[._-]+", " ", normalized.split("@", 1)[0])
                if channel == "email"
                else f"Shopper {normalized[-4:]}"
            )
            clean_name = (name_input or challenge.name_hint or fallback).title()
            clean_digits = re.sub(r"\D", "", normalized)
            synthetic_email = (
                normalized if channel == "email" else f"mobile_{clean_digits}@otp.earthly.in"
            )
            user = User(
                username=synthetic_email,
                email=synthetic_email,
                first_name=clean_name,
                phone=normalized if channel == "mobile" else "",
                green_points=150,
                wallet_balance=Decimal("1000.00"),
            )
            user.set_unusable_password()
            user.save()
            Cart.objects.create(user=user)
            WalletTransaction.objects.create(
                user=user,
                amount=Decimal("1000.00"),
                type="credit",
                description="Welcome Eco-Wallet Bonus Credit",
            )

    payload = _issue_tokens(user)
    payload["isNewUser"] = is_new_user
    return Response(payload)


@api_view(["POST"])
@permission_classes([AllowAny])
def forgot_password_view(request):
    email = (request.data.get("email") or "").strip().lower()
    user = User.objects.filter(email=email).first()
    if not user:
        return Response({"message": "If an account matches that email, a password reset code has been generated."})

    reset_code = secrets.token_hex(3).upper()
    user.reset_token = reset_code
    user.reset_token_expires = timezone.now() + timedelta(minutes=15)
    user.save(update_fields=["reset_token", "reset_token_expires"])
    return Response({
        "message": "Verification code generated (valid for 15 minutes).",
        "previewResetCode": reset_code,
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def reset_password_view(request):
    email = (request.data.get("email") or "").strip().lower()
    code = (request.data.get("code") or "").strip().upper()
    new_password = request.data.get("newPassword") or ""
    if len(new_password) < 8:
        return Response({"error": "New password must be at least 8 characters."}, status=400)

    user = User.objects.filter(email=email).first()
    if (
        not user
        or not user.reset_token
        or not hmac.compare_digest(user.reset_token, code)
        or not user.reset_token_expires
        or user.reset_token_expires < timezone.now()
    ):
        return Response({"error": "Invalid or expired reset code."}, status=400)

    user.set_password(new_password)
    user.reset_token = None
    user.reset_token_expires = None
    user.save()
    return Response({"message": "Password updated successfully. You may now sign in."})


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def me_view(request):
    if request.method == "PATCH":
        name = (request.data.get("name") or request.user.first_name).strip()
        if not name:
            return Response({"error": "Name cannot be empty."}, status=400)
        request.user.first_name = name
        if "phone" in request.data:
            request.user.phone = (request.data.get("phone") or "").strip()
        request.user.save(update_fields=["first_name", "phone"])
    return Response({"user": UserSerializer(request.user).data})


@api_view(["GET"])
@permission_classes([AllowAny])
def admin_status_view(request):
    env_passcode = os.environ.get("ADMIN_PASSCODE", "")
    return Response({
        "hasAdmin": User.objects.filter(is_staff=True).exists(),
        "envPasscodeConfigured": bool(env_passcode),
    })


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def claim_admin_view(request):
    has_admin = User.objects.filter(is_staff=True).exists()
    env_passcode = os.environ.get("ADMIN_PASSCODE", "")
    provided_passcode = str(request.data.get("passcode") or "")

    if env_passcode:
        if not hmac.compare_digest(provided_passcode, env_passcode):
            return Response({"error": "Invalid admin passcode."}, status=403)
    elif has_admin and not request.user.is_staff:
        return Response({"error": "Store admin has already been claimed. Sign in with an admin account."}, status=403)

    request.user.is_staff = True
    request.user.save(update_fields=["is_staff"])
    return Response(_issue_tokens(request.user))


# --- CATALOG & DISCOVERY ---
@api_view(["GET"])
@permission_classes([AllowAny])
def categories_view(request):
    return Response({"categories": CategorySerializer(Category.objects.all(), many=True).data})


@api_view(["GET"])
@permission_classes([AllowAny])
def brands_view(request):
    return Response({"brands": BrandSerializer(Brand.objects.all(), many=True).data})


@api_view(["GET"])
@permission_classes([AllowAny])
def catalog_meta_view(request):
    return Response({
        "categories": CategorySerializer(Category.objects.all(), many=True).data,
        "brands": BrandSerializer(Brand.objects.all(), many=True).data,
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def product_suggest_view(request):
    q = (request.GET.get("q") or "").strip()
    if not q:
        return Response({"suggestions": []})

    rows = (
        Product.objects.select_related("category", "brand")
        .filter(
            Q(name__icontains=q)
            | Q(short_summary__icontains=q)
            | Q(category__name__icontains=q)
            | Q(brand__name__icontains=q)
        )
        .order_by("-popularity_score")[:6]
    )
    return Response({
        "suggestions": [
            {
                "id": p.id,
                "name": p.name,
                "slug": p.slug,
                "price": float(p.price),
                "image": (p.images_json or [""])[0],
                "category_name": p.category.name,
                "brand_name": p.brand.name,
            }
            for p in rows
        ]
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def product_list_view(request):
    qs = Product.objects.select_related("category", "brand").all()
    q = (request.GET.get("q") or "").strip()
    if q:
        qs = qs.filter(
            Q(name__icontains=q)
            | Q(short_summary__icontains=q)
            | Q(description__icontains=q)
            | Q(materials__icontains=q)
            | Q(brand__name__icontains=q)
        )
    cat = (request.GET.get("category") or "").strip()
    if cat and cat != "all":
        qs = qs.filter(category__slug=cat)
    brand = (request.GET.get("brand") or "").strip()
    if brand and brand != "all":
        qs = qs.filter(brand__slug=brand)

    min_p = request.GET.get("minPrice")
    if min_p:
        try:
            qs = qs.filter(price__gte=Decimal(min_p))
        except Exception:
            pass
    max_p = request.GET.get("maxPrice")
    if max_p:
        try:
            qs = qs.filter(price__lte=Decimal(max_p))
        except Exception:
            pass

    if request.GET.get("deal") == "true":
        qs = qs.filter(is_flash_deal=True)
    if request.GET.get("trending") == "true":
        qs = qs.filter(is_trending=True)
    if request.GET.get("new_arrival") == "true":
        qs = qs.filter(is_new_arrival=True)

    sort_map = {
        "price_asc": "price",
        "price_desc": "-price",
        "newest": "-id",
        "rating": "-rating",
        "popularity": "-popularity_score",
    }
    qs = qs.order_by(sort_map.get(request.GET.get("sort", "popularity"), "-popularity_score"))
    products = list(qs)
    val = (request.GET.get("value") or "").strip()
    if val:
        products = [p for p in products if val in (p.values_json or [])]
    return Response({"products": ProductSerializer(products, many=True).data})


@api_view(["GET"])
@permission_classes([AllowAny])
def product_detail_view(request, slug):
    product = Product.objects.select_related("category", "brand").filter(slug=slug).first()
    if not product:
        return Response({"error": "Product not found."}, status=404)

    reviews = ReviewSerializer(product.reviews.all(), many=True).data
    questions = ProductQuestionSerializer(product.questions.all(), many=True).data
    related_same = list(Product.objects.select_related("category", "brand").filter(category=product.category).exclude(id=product.id)[:4])
    if len(related_same) < 4:
        used_ids = [product.id] + [r.id for r in related_same]
        extras = list(Product.objects.select_related("category", "brand").exclude(id__in=used_ids).order_by("-popularity_score")[: 4 - len(related_same)])
        related_same.extend(extras)

    product_data = ProductSerializer(product).data
    product_data["reviews"] = reviews
    product_data["questions"] = questions
    return Response({
        "product": product_data,
        "related": ProductSerializer(related_same, many=True).data,
    })


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_question_view(request, product_id):
    product = Product.objects.filter(id=product_id).first()
    if not product:
        return Response({"error": "Product not found."}, status=404)
    question_text = (request.data.get("question") or "").strip()
    if len(question_text) < 5:
        return Response({"error": "Please enter a question (at least 5 characters)."}, status=400)

    q_lower = question_text.lower()
    if any(w in q_lower for w in ("plastic", "pack", "ship")):
        auto_answer = f"Confirmed plastic-free! {product.eco_impact_note}"
    elif any(w in q_lower for w in ("material", "safe", "vegan", "ingredient")):
        auto_answer = f"Made with {product.materials}. Dermatologically & eco-standard verified."
    else:
        auto_answer = "Thanks for asking! Our quality team confirmed this batch meets all EARTHLY eco-craft & 30-day circular return standards."

    ProductQuestion.objects.create(
        product=product,
        author_name=request.user.first_name or request.user.email,
        question=question_text,
        answer=auto_answer,
        answered_by="EARTHLY Product Specialist",
    )
    return Response({"questions": ProductQuestionSerializer(product.questions.all(), many=True).data}, status=201)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_review_view(request, product_id):
    product = Product.objects.filter(id=product_id).first()
    if not product:
        return Response({"error": "Product not found."}, status=404)
    comment = (request.data.get("comment") or "").strip()
    if not comment:
        return Response({"error": "Please write a short review comment."}, status=400)

    rating = max(1, min(5, int(request.data.get("rating", 5))))
    title = (request.data.get("title") or "Verified Eco Purchase").strip()
    raw_photo = (request.data.get("photoUrl") or "").strip()
    photo_url = raw_photo[:2000000] if raw_photo.startswith(("data:image/", "/static/", "/src/assets/")) else ""

    Review.objects.create(
        product=product,
        user=request.user,
        author_name=request.user.first_name or request.user.email,
        rating=rating,
        title=title,
        comment=comment,
        verified_purchase=True,
        photo_url=photo_url,
    )
    agg = product.reviews.aggregate(avg=Avg("rating"))
    product.rating = Decimal(str(round(agg["avg"] or 5.0, 2)))
    product.review_count = product.reviews.count()
    product.save(update_fields=["rating", "review_count"])
    return Response({
        "rating": float(product.rating),
        "review_count": product.review_count,
        "reviews": ReviewSerializer(product.reviews.all(), many=True).data,
    }, status=201)


@api_view(["POST"])
@permission_classes([AllowAny])
def review_helpful_view(request, review_id):
    review = Review.objects.filter(id=review_id).first()
    if not review:
        return Response({"error": "Review not found."}, status=404)
    review.helpful_count = (review.helpful_count or 0) + 1
    review.save(update_fields=["helpful_count"])
    return Response({"id": review.id, "helpful_count": review.helpful_count})


@api_view(["GET"])
@permission_classes([AllowAny])
def delivery_check_view(request):
    raw = re.sub(r"[^a-zA-Z0-9]", "", request.GET.get("pincode") or "").upper()
    if len(raw) < 4 or len(raw) > 10:
        return Response({"error": "Enter a valid 4-10 character ZIP or Postal PIN code."}, status=400)
    total = sum(ord(ch) for ch in raw)
    days_offset = 2 + (total % 3)
    eta = timezone.now() + timedelta(days=days_offset)
    hubs = ["Bengaluru Solar Green Hub", "Mumbai Coastal EV Hub", "Delhi NCR Zero-Waste Depot", "Pune Eco Micro-Hub"]
    return Response({
        "serviceable": True,
        "pincode": raw,
        "etaDate": eta.strftime("%a, %d %b"),
        "days": days_offset,
        "courier": hubs[total % len(hubs)],
        "codAvailable": True,
        "freeShippingThreshold": 4999,
    })


# --- CART & WISHLIST ---
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def cart_view(request):
    return Response({"items": _cart_items_payload(request.user)})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def cart_add_view(request):
    cart, _ = Cart.objects.get_or_create(user=request.user)
    product = Product.objects.filter(id=request.data.get("productId")).first()
    if not product or product.stock < 1:
        return Response({"error": "Product is currently out of stock."}, status=400)
    qty = max(1, int(request.data.get("quantity", 1)))
    variant = request.data.get("variantLabel") or (product.variants_json[0] if product.variants_json else "Standard")
    item, created = CartItem.objects.get_or_create(cart=cart, product=product, variant_label=variant)
    item.quantity = min(product.stock, (item.quantity + qty) if not created else qty)
    item.save()
    return Response({"items": _cart_items_payload(request.user)})


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def cart_item_detail_view(request, item_id):
    cart, _ = Cart.objects.get_or_create(user=request.user)
    item = CartItem.objects.filter(id=item_id, cart=cart).select_related("product").first()
    if request.method == "DELETE":
        if item:
            item.delete()
        return Response({"items": _cart_items_payload(request.user)})

    if not item:
        return Response({"error": "Cart item not found."}, status=404)
    qty = int(request.data.get("quantity", 1))
    if qty <= 0:
        item.delete()
    else:
        item.quantity = min(item.product.stock, qty)
        item.save(update_fields=["quantity"])
    return Response({"items": _cart_items_payload(request.user)})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def wishlist_view(request):
    if request.method == "POST":
        pid = request.data.get("productId")
        if not Product.objects.filter(id=pid).exists():
            return Response({"error": "Product not found."}, status=404)
        existing = Wishlist.objects.filter(user=request.user, product_id=pid).first()
        added = False
        if existing:
            existing.delete()
        else:
            Wishlist.objects.create(user=request.user, product_id=pid)
            added = True
        return Response({"added": added, "items": _wishlist_payload(request.user)})
    return Response({"items": _wishlist_payload(request.user)})


# --- ADDRESSES ---
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def address_list_create_view(request):
    if request.method == "POST":
        serializer = AddressSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if serializer.validated_data.get("is_default"):
            Address.objects.filter(user=request.user).update(is_default=False)
        addr = serializer.save(user=request.user)
        return Response({"address": AddressSerializer(addr).data}, status=201)
    return Response({"addresses": AddressSerializer(request.user.addresses.all(), many=True).data})


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def address_detail_view(request, address_id):
    addr = Address.objects.filter(id=address_id, user=request.user).first()
    if request.method == "DELETE":
        if addr:
            addr.delete()
        return Response({"addresses": AddressSerializer(request.user.addresses.all(), many=True).data})

    if not addr:
        return Response({"error": "Address not found."}, status=404)
    if request.data.get("is_default"):
        Address.objects.filter(user=request.user).update(is_default=False)
        addr.is_default = True
        addr.save(update_fields=["is_default"])
    return Response({"addresses": AddressSerializer(request.user.addresses.all(), many=True).data})


# --- COUPONS ---
@api_view(["POST"])
@permission_classes([AllowAny])
def validate_coupon_view(request):
    code = (request.data.get("code") or "").strip().upper()
    subtotal = Decimal(str(request.data.get("subtotal") or 0))
    coupon = Coupon.objects.filter(code=code, active=True).first()
    if not coupon:
        return Response({"error": "Invalid or expired coupon code."}, status=404)
    if subtotal < coupon.min_order_amount:
        min_amt = int(coupon.min_order_amount) if coupon.min_order_amount == int(coupon.min_order_amount) else coupon.min_order_amount
        return Response({"error": f"Minimum subtotal of ₹{min_amt:,} required for {coupon.code}."}, status=400)
    raw = (subtotal * (coupon.discount_value / Decimal("100"))) if coupon.discount_type == "percent" else coupon.discount_value
    discount = min(raw, coupon.max_discount, subtotal)
    return Response({"coupon": CouponSerializer(coupon).data, "discount": float(round(discount, 2))})


# --- ORDERS & CHECKOUT ---
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def order_list_create_view(request):
    if request.method == "GET":
        orders = request.user.orders.prefetch_related("items", "payment").all()
        return Response({"orders": OrderSerializer(orders, many=True).data})

    address_input = request.data.get("address") or {}
    if not address_input.get("full_name") or not address_input.get("street") or not address_input.get("city") or not address_input.get("postal_code"):
        return Response({"error": "Valid delivery address is required."}, status=400)

    coupon_code = (request.data.get("couponCode") or "").strip().upper() or None
    redeem_points = bool(request.data.get("redeemPoints"))
    use_wallet = bool(request.data.get("useWallet"))
    payment_method = str(request.data.get("paymentMethod") or "card_test")
    last4 = re.sub(r"\D", "", str(request.data.get("last4") or ""))[-4:]
    direct_items = request.data.get("directItems")

    with transaction.atomic():
        user = User.objects.select_for_update().get(id=request.user.id)
        line_items = []

        if isinstance(direct_items, list) and len(direct_items) > 0:
            for di in direct_items:
                p = Product.objects.select_for_update().filter(id=di.get("productId")).first()
                if not p:
                    return Response({"error": "Product not found."}, status=400)
                qty = max(1, int(di.get("quantity") or 1))
                if p.stock < qty:
                    return Response({"error": f"Only {p.stock} left in stock for {p.name}."}, status=400)
                v_label = str(di.get("variantLabel") or "Standard")
                unit_p = (p.price * Decimal("0.90")).quantize(Decimal("0.01")) if "Auto-Refill" in v_label else p.price
                line_items.append((p, qty, v_label, unit_p))
        else:
            cart, _ = Cart.objects.get_or_create(user=user)
            cart_items = list(CartItem.objects.filter(cart=cart).select_related("product"))
            if not cart_items:
                return Response({"error": "Your shopping cart is empty."}, status=400)
            for ci in cart_items:
                p = Product.objects.select_for_update().get(id=ci.product_id)
                if p.stock < ci.quantity:
                    return Response({"error": f"Insufficient stock for {p.name}."}, status=400)
                unit_p = (p.price * Decimal("0.90")).quantize(Decimal("0.01")) if "Auto-Refill" in ci.variant_label else p.price
                line_items.append((p, ci.quantity, ci.variant_label, unit_p))

        subtotal = sum((unit_p * qty for _, qty, _, unit_p in line_items), Decimal("0.00")).quantize(Decimal("0.01"))

        discount_amount = Decimal("0.00")
        applied_coupon = None
        if coupon_code:
            coupon = Coupon.objects.filter(code=coupon_code, active=True).first()
            if coupon and subtotal >= coupon.min_order_amount:
                raw = (subtotal * (coupon.discount_value / Decimal("100"))) if coupon.discount_type == "percent" else coupon.discount_value
                discount_amount = min(raw, coupon.max_discount, subtotal).quantize(Decimal("0.01"))
                applied_coupon = coupon_code

        points_redeemed = 0
        points_discount = Decimal("0.00")
        if redeem_points and user.green_points >= 100:
            blocks = user.green_points // 100
            max_points_val = max(Decimal("0.00"), subtotal - discount_amount)
            desired_val = min(Decimal(blocks * 250), max_points_val, Decimal("2000.00"))
            points_discount = desired_val.quantize(Decimal("0.01"))
            points_redeemed = min(user.green_points, math.ceil((float(points_discount) * 100) / 250))

        shipping_cost = Decimal("0.00") if subtotal >= Decimal("4999.00") else Decimal("199.00")
        pre_wallet_total = max(Decimal("0.00"), subtotal - discount_amount - points_discount + shipping_cost).quantize(Decimal("0.01"))
        wallet_used = min(user.wallet_balance, pre_wallet_total).quantize(Decimal("0.01")) if (use_wallet and user.wallet_balance > 0) else Decimal("0.00")
        total_amount = max(Decimal("0.00"), pre_wallet_total - wallet_used).quantize(Decimal("0.01"))
        points_earned = max(10, int(round(float(pre_wallet_total) / 50)))

        now_str = timezone.now().strftime("%Y-%m-%d %H:%M")
        tracking_steps = [
            {"stage": "Order Placed", "completed": True, "timestamp": now_str, "note": "Confirmed & queued for plastic-free packing"},
            {"stage": "Packed Plastic-Free", "completed": False, "timestamp": None, "note": "Awaiting recycled honeycomb paper packing"},
            {"stage": "Carbon-Neutral Transit", "completed": False, "timestamp": None, "note": "Scheduled for EV courier dispatch"},
            {"stage": "Delivered", "completed": False, "timestamp": None, "note": "100% carbon offset delivery"},
        ]

        order_number = f"ETH-{timezone.now().year}-{secrets.randbelow(9000) + 1000}"
        order = Order.objects.create(
            order_number=order_number,
            user=user,
            address_snapshot_json=address_input,
            subtotal=subtotal,
            discount_amount=(discount_amount + points_discount + wallet_used).quantize(Decimal("0.01")),
            points_redeemed=points_redeemed,
            shipping_cost=shipping_cost,
            total_amount=total_amount,
            coupon_code=applied_coupon,
            status="Order Placed",
            tracking_steps_json=tracking_steps,
            points_earned=points_earned,
        )

        for prod, qty, v_label, unit_p in line_items:
            img = (prod.images_json or [""])[0]
            OrderItem.objects.create(
                order=order,
                product=prod,
                product_name=prod.name,
                product_image=img,
                variant_label=v_label,
                quantity=qty,
                unit_price=unit_p,
            )
            prod.stock -= qty
            prod.popularity_score += qty * 5
            prod.save(update_fields=["stock", "popularity_score"])

            if "Auto-Refill" in v_label:
                interval_days = 60 if "60d" in v_label else 30
                next_date = (timezone.now() + timedelta(days=interval_days)).strftime("%Y-%m-%d")
                Subscription.objects.create(
                    user=user,
                    product=prod,
                    product_name=prod.name,
                    product_image=img,
                    variant_label=v_label,
                    unit_price=unit_p,
                    interval_days=interval_days,
                    status="Active",
                    next_delivery_date=next_date,
                )

        pay_ref = f"TEST_GW_{secrets.token_hex(4).upper()}"
        if total_amount == 0 and wallet_used > 0:
            pay_method_final = "eco_wallet"
            pay_status = "Paid via Eco-Wallet"
        elif payment_method == "cod":
            pay_method_final = "cod"
            pay_status = "Cash on Delivery"
        else:
            pay_method_final = payment_method if payment_method in ("card_test", "upi_test") else "card_test"
            pay_status = "Paid (Test Mode)"

        Payment.objects.create(
            order=order,
            method=pay_method_final,
            payment_reference=pay_ref,
            last4_display=last4,
            amount=total_amount,
            status=pay_status,
        )

        user.green_points = max(0, user.green_points - points_redeemed + points_earned)
        user.wallet_balance = max(Decimal("0.00"), user.wallet_balance - wallet_used)
        user.save(update_fields=["green_points", "wallet_balance"])

        if wallet_used > 0:
            WalletTransaction.objects.create(
                user=user,
                amount=wallet_used,
                type="debit",
                description=f"Applied to Order {order_number}",
            )

        if not direct_items:
            CartItem.objects.filter(cart__user=user).delete()

        return Response({"order": OrderSerializer(order).data, "user": UserSerializer(user).data}, status=201)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def order_track_view(request):
    order_number = (request.GET.get("orderNumber") or "").strip().upper()
    if not order_number:
        return Response({"error": "Enter an Order ID such as ETH-2026-XXXX."}, status=400)
    order = (
        Order.objects.filter(order_number=order_number, user=request.user)
        .prefetch_related("items")
        .select_related("payment")
        .first()
    )
    if not order:
        return Response({"error": f'No order matching "{order_number}" was found in your account.'}, status=404)
    return Response({"order": OrderSerializer(order).data})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def quotes_list_create_view(request):
    if request.method == "GET":
        quotes = BulkQuote.objects.filter(user=request.user)[:30]
        return Response({"quotes": BulkQuoteSerializer(quotes, many=True).data})

    company_name = (request.data.get("companyName") or "").strip()
    gstin = (request.data.get("gstin") or "").strip().upper()
    contact_name = (request.data.get("contactName") or request.user.first_name or "Buyer").strip()
    contact_phone = (request.data.get("contactPhone") or request.user.phone or "").strip()
    delivery_city = (request.data.get("deliveryCity") or "").strip()
    branding_note = (request.data.get("brandingNote") or "").strip()[:400]
    try:
        product_id = int(request.data.get("productId") or 0)
        quantity = max(10, min(10000, int(request.data.get("quantity") or 25)))
    except (TypeError, ValueError):
        return Response({"error": "Valid product and quantity are required."}, status=400)

    if len(company_name) < 2 or len(delivery_city) < 2:
        return Response({"error": "Company name and delivery city are required."}, status=400)
    if gstin and not re.match(r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$", gstin):
        return Response({"error": "Enter a valid 15-character GSTIN or leave it blank."}, status=400)

    prod = Product.objects.filter(id=product_id).first()
    if not prod:
        return Response({"error": "Selected product was not found."}, status=404)

    discount_percent = 25 if quantity >= 200 else (18 if quantity >= 50 else 12)
    unit_price = Decimal(str(prod.price))
    quoted_total = (unit_price * quantity * Decimal(100 - discount_percent) / Decimal(100)).quantize(Decimal("0.01"))
    quote_number = f"RFQ-{timezone.now().year}-{secrets.randbelow(9000) + 1000}"

    quote = BulkQuote.objects.create(
        quote_number=quote_number,
        user=request.user,
        company_name=company_name,
        gstin=gstin,
        contact_name=contact_name,
        contact_phone=contact_phone,
        delivery_city=delivery_city,
        product=prod,
        product_name=prod.name,
        quantity=quantity,
        unit_list_price=unit_price,
        discount_percent=discount_percent,
        quoted_total=quoted_total,
        branding_note=branding_note,
        status="Submitted",
    )
    return Response({"quote": BulkQuoteSerializer(quote).data}, status=201)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def cancel_order_view(request, order_id):
    with transaction.atomic():
        order = Order.objects.select_for_update().filter(id=order_id, user=request.user).first()
        if not order:
            return Response({"error": "Order not found."}, status=404)
        if order.status != "Order Placed":
            return Response({"error": f'Cannot cancel order in "{order.status}" status.'}, status=400)

        for item in order.items.select_related("product").all():
            item.product.stock += item.quantity
            item.product.save(update_fields=["stock"])

        now_str = timezone.now().strftime("%Y-%m-%d %H:%M")
        steps = order.tracking_steps_json or []
        updated_steps = [
            steps[0] if steps else {"stage": "Order Placed", "completed": True, "timestamp": now_str, "note": "Order confirmed"},
            {"stage": "Order Cancelled", "completed": True, "timestamp": now_str, "note": "Cancelled by customer · Stock restored & refund initiated"},
        ]
        order.status = "Cancelled"
        order.tracking_steps_json = updated_steps
        order.save(update_fields=["status", "tracking_steps_json"])

        if hasattr(order, "payment"):
            order.payment.status = "Credited to Eco-Wallet"
            order.payment.save(update_fields=["status"])

        user = User.objects.select_for_update().get(id=request.user.id)
        user.green_points = max(0, user.green_points + order.points_redeemed - order.points_earned)
        user.wallet_balance += order.total_amount
        user.save(update_fields=["green_points", "wallet_balance"])

        if order.total_amount > 0:
            WalletTransaction.objects.create(
                user=user,
                amount=order.total_amount,
                type="credit",
                description=f"Instant refund for cancelled order {order.order_number}",
            )

        return Response({"order": OrderSerializer(order).data, "user": UserSerializer(user).data})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def return_order_view(request, order_id):
    reason = (request.data.get("reason") or "Exchange / Circular Return").strip()
    with transaction.atomic():
        order = Order.objects.select_for_update().filter(id=order_id, user=request.user).first()
        if not order:
            return Response({"error": "Order not found."}, status=404)
        if order.status in ("Cancelled", "Return Requested"):
            return Response({"error": f'Order is already in "{order.status}" state.'}, status=400)

        now_str = timezone.now().strftime("%Y-%m-%d %H:%M")
        steps = list(order.tracking_steps_json or [])
        steps.append({
            "stage": "Circular Return Requested",
            "completed": True,
            "timestamp": now_str,
            "note": f"Plastic-free EV pickup scheduled · Reason: {reason}",
        })
        order.status = "Return Requested"
        order.tracking_steps_json = steps
        order.save(update_fields=["status", "tracking_steps_json"])

        user = User.objects.select_for_update().get(id=request.user.id)
        if order.total_amount > 0:
            user.wallet_balance += order.total_amount
            user.save(update_fields=["wallet_balance"])
            WalletTransaction.objects.create(
                user=user,
                amount=order.total_amount,
                type="credit",
                description=f"Instant return credit for {order.order_number}",
            )

        return Response({"order": OrderSerializer(order).data, "user": UserSerializer(user).data})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def reorder_view(request, order_id):
    order = Order.objects.filter(id=order_id, user=request.user).prefetch_related("items__product").first()
    if not order:
        return Response({"error": "Order not found."}, status=404)

    cart, _ = Cart.objects.get_or_create(user=request.user)
    added_count = 0
    for oi in order.items.all():
        prod = oi.product
        if prod.stock < 1:
            continue
        item, created = CartItem.objects.get_or_create(cart=cart, product=prod, variant_label=oi.variant_label)
        item.quantity = min(prod.stock, (item.quantity + oi.quantity) if not created else oi.quantity)
        item.save()
        added_count += 1

    return Response({"items": _cart_items_payload(request.user), "addedCount": added_count})


# --- ECO-WALLET, GIFT CARDS & SUBSCRIPTIONS ---
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def wallet_view(request):
    txs = WalletTransaction.objects.filter(user=request.user)[:30]
    return Response({
        "wallet_balance": float(request.user.wallet_balance),
        "transactions": WalletTransactionSerializer(txs, many=True).data,
    })


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def redeem_gift_card_view(request):
    code = (request.data.get("code") or "").strip().upper()
    if not code:
        return Response({"error": "Please enter a gift card code."}, status=400)

    with transaction.atomic():
        card = GiftCard.objects.select_for_update().filter(code=code).first()
        if not card:
            return Response({"error": "Gift card code not found."}, status=404)
        if card.redeemed_by_user_id is not None:
            return Response({"error": "This gift card has already been redeemed."}, status=400)

        card.redeemed_by_user = request.user
        card.redeemed_at = timezone.now()
        card.save(update_fields=["redeemed_by_user", "redeemed_at"])

        user = User.objects.select_for_update().get(id=request.user.id)
        user.wallet_balance += card.amount
        user.save(update_fields=["wallet_balance"])

        WalletTransaction.objects.create(
            user=user,
            amount=card.amount,
            type="credit",
            description=f"Gift Card Redeemed ({card.code})",
        )
        txs = WalletTransaction.objects.filter(user=user)[:30]
        return Response({
            "amount": float(card.amount),
            "code": card.code,
            "user": UserSerializer(user).data,
            "transactions": WalletTransactionSerializer(txs, many=True).data,
        })


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_gift_card_view(request):
    try:
        amount = int(request.data.get("amount") or 1000)
    except Exception:
        amount = 0
    if amount not in (500, 1000, 2500, 5000):
        return Response({"error": "Choose a valid Gift Card value (₹500, ₹1,000, ₹2,500, or ₹5,000)."}, status=400)
    code = f"EARTH-{secrets.token_hex(3).upper()}"
    GiftCard.objects.create(code=code, amount=Decimal(str(amount)))
    return Response({"code": code, "amount": amount}, status=201)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def subscriptions_list_view(request):
    subs = Subscription.objects.filter(user=request.user)
    return Response({"subscriptions": SubscriptionSerializer(subs, many=True).data})


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def subscription_action_view(request, sub_id):
    sub = Subscription.objects.filter(id=sub_id, user=request.user).first()
    if not sub:
        return Response({"error": "Subscription not found."}, status=404)
    action = str(request.data.get("action") or "")
    if action == "pause":
        sub.status = "Paused"
    elif action == "resume":
        sub.status = "Active"
    elif action == "cancel":
        sub.status = "Cancelled"
    elif action == "skip":
        try:
            dt = timezone.datetime.strptime(sub.next_delivery_date, "%Y-%m-%d")
        except Exception:
            dt = timezone.now()
        sub.next_delivery_date = (dt + timedelta(days=sub.interval_days)).strftime("%Y-%m-%d")
    sub.save()
    return Response({"subscriptions": SubscriptionSerializer(Subscription.objects.filter(user=request.user), many=True).data})


# --- NEWSLETTER & IMPACT ---
@api_view(["POST"])
@permission_classes([AllowAny])
def newsletter_view(request):
    email = (request.data.get("email") or "").strip().lower()
    if "@" not in email:
        return Response({"error": "Please enter a valid email address."}, status=400)
    Newsletter.objects.get_or_create(email=email)
    return Response({"subscribed": True, "email": email}, status=201)


@api_view(["GET"])
@permission_classes([AllowAny])
def impact_view(request):
    agg = OrderItem.objects.aggregate(
        bottles=Sum(F("quantity") * F("product__bottles_saved_per_unit")),
        co2=Sum(F("quantity") * F("product__co2_saved_kg_per_unit")),
    )
    total_orders = Order.objects.count()
    bottles_extra = int(agg.get("bottles") or 0)
    co2_extra = float(agg.get("co2") or 0)
    return Response({
        "treesPlanted": 14820 + total_orders * 2,
        "plasticBottlesSaved": 342600 + bottles_extra,
        "co2ReducedKg": round(89450 + co2_extra),
        "cleanWaterProjects": 64,
    })


# --- ADMIN ROUTES ---
@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_overview_view(request):
    products = Product.objects.select_related("category", "brand").order_by("-id")
    orders = Order.objects.select_related("user").prefetch_related("items", "payment").order_by("-id")
    coupons = Coupon.objects.order_by("-id")
    customer_count = User.objects.filter(is_staff=False).count()
    revenue = float(Order.objects.aggregate(r=Sum("total_amount")).get("r") or 0)

    order_rows = []
    for o in orders:
        d = OrderSerializer(o).data
        d["customer_name"] = o.user.first_name or o.user.email
        d["customer_email"] = o.user.email
        order_rows.append(d)

    return Response({
        "stats": {
            "totalRevenue": round(revenue, 2),
            "totalOrders": len(order_rows),
            "customerCount": customer_count,
            "productCount": products.count(),
        },
        "products": ProductSerializer(products, many=True).data,
        "orders": order_rows,
        "coupons": CouponSerializer(coupons, many=True).data,
    })


@api_view(["POST"])
@permission_classes([IsAdminUser])
def admin_create_product_view(request):
    name = (request.data.get("name") or "").strip()
    if not name:
        return Response({"error": "Product name is required."}, status=400)

    cat = Category.objects.filter(id=request.data.get("category_id")).first() or Category.objects.first()
    brand = Brand.objects.filter(id=request.data.get("brand_id")).first() or Brand.objects.first()
    price = Decimal(str(request.data.get("price") or 2499))
    original_price = Decimal(str(request.data.get("original_price") or (price + Decimal("500"))))
    stock = max(0, int(request.data.get("stock") or 25))
    short_summary = (request.data.get("short_summary") or "Sustainably crafted everyday essential.").strip()
    description = (request.data.get("description") or short_summary).strip()
    image = str(request.data.get("image") or "/static/store/images/product_bamboo_bottle_1795621218143.jpg")
    values = request.data.get("values") if isinstance(request.data.get("values"), list) else ["Plastic Free", "Zero Waste"]
    slug_base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    slug = f"{slug_base}-{secrets.randbelow(900) + 100}"

    default_colors = [
        {"name": "Forest Sage", "hex": "#15803D", "hueRotate": 0, "saturate": 1.0, "brightness": 1.0},
        {"name": "Terracotta Coral", "hex": "#E05A47", "hueRotate": -95, "saturate": 1.15, "brightness": 1.02},
        {"name": "Cobalt Ocean", "hex": "#0284C7", "hueRotate": 85, "saturate": 1.15, "brightness": 1.0},
        {"name": "Marigold Amber", "hex": "#D97706", "hueRotate": -55, "saturate": 1.18, "brightness": 1.03},
    ]

    p = Product.objects.create(
        name=name,
        slug=slug,
        category=cat,
        brand=brand,
        short_summary=short_summary,
        description=description,
        price=price,
        original_price=original_price,
        stock=stock,
        is_new_arrival=True,
        values_json=values,
        materials=str(request.data.get("materials") or "Certified organic & recycled materials"),
        eco_impact_note=str(request.data.get("eco_impact_note") or "Ships 100% plastic-free with carbon-neutral delivery."),
        images_json=[image],
        variants_json=["Standard"],
        color_options_json=request.data.get("color_options") if isinstance(request.data.get("color_options"), list) else default_colors,
    )
    return Response({"id": p.id, "slug": p.slug}, status=201)


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAdminUser])
def admin_product_detail_view(request, product_id):
    product = Product.objects.filter(id=product_id).first()
    if not product:
        return Response({"error": "Product not found."}, status=404)

    if request.method == "DELETE":
        if OrderItem.objects.filter(product=product).exists():
            product.stock = 0
            product.save(update_fields=["stock"])
            return Response({"archived": True})
        product.delete()
        return Response({"deleted": True})

    if "stock" in request.data:
        product.stock = max(0, int(request.data.get("stock")))
    if "price" in request.data:
        product.price = Decimal(str(request.data.get("price")))
    if "is_flash_deal" in request.data:
        product.is_flash_deal = bool(request.data.get("is_flash_deal"))
    product.save()
    return Response({"updated": True})


@api_view(["PATCH"])
@permission_classes([IsAdminUser])
def admin_order_status_view(request, order_id):
    order = Order.objects.filter(id=order_id).first()
    if not order:
        return Response({"error": "Order not found."}, status=404)

    new_status = str(request.data.get("status") or "Packed Plastic-Free")
    stages = ["Order Placed", "Packed Plastic-Free", "Carbon-Neutral Transit", "Delivered"]
    target_idx = stages.index(new_status) if new_status in stages else -1
    now_str = timezone.now().strftime("%Y-%m-%d %H:%M")

    updated_steps = []
    for idx, step in enumerate(order.tracking_steps_json or []):
        completed = idx <= target_idx if target_idx >= 0 else step.get("completed", False)
        ts = (step.get("timestamp") or now_str) if (target_idx >= 0 and idx <= target_idx) else None
        updated_steps.append({**step, "completed": completed, "timestamp": ts})

    order.status = new_status
    order.tracking_steps_json = updated_steps
    order.save(update_fields=["status", "tracking_steps_json"])
    return Response({"status": new_status, "tracking_steps": updated_steps})


@api_view(["POST"])
@permission_classes([IsAdminUser])
def admin_create_coupon_view(request):
    code = (request.data.get("code") or "").strip().upper()
    if not code:
        return Response({"error": "Coupon code is required."}, status=400)
    discount_type = "fixed" if request.data.get("discount_type") == "fixed" else "percent"
    discount_value = Decimal(str(request.data.get("discount_value") or 10))
    min_order = Decimal(str(request.data.get("min_order_amount") or 2500))
    max_discount = Decimal(str(request.data.get("max_discount") or 3000))
    description = str(request.data.get("description") or f"{code} promo")

    Coupon.objects.update_or_create(
        code=code,
        defaults={
            "discount_type": discount_type,
            "discount_value": discount_value,
            "min_order_amount": min_order,
            "max_discount": max_discount,
            "active": True,
            "description": description,
        },
    )
    return Response({"coupons": CouponSerializer(Coupon.objects.order_by("-id"), many=True).data}, status=201)
