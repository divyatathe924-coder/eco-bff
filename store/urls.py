from django.urls import re_path
from . import views

urlpatterns = [
    # Auth
    re_path(r"^auth/register/?$", views.register_view),
    re_path(r"^auth/login/?$", views.login_view),
    re_path(r"^auth/quick-login/?$", views.quick_login_view),
    re_path(r"^auth/otp/providers/?$", views.otp_providers_view),
    re_path(r"^auth/otp/request/?$", views.otp_request_view),
    re_path(r"^auth/phone-gate/verify/?$", views.phone_gate_verify_view),
    re_path(r"^auth/otp/verify/?$", views.otp_verify_view),
    re_path(r"^auth/forgot-password/?$", views.forgot_password_view),
    re_path(r"^auth/reset-password/?$", views.reset_password_view),
    re_path(r"^auth/me/?$", views.me_view),
    re_path(r"^auth/profile/?$", views.me_view),
    re_path(r"^auth/admin-status/?$", views.admin_status_view),
    re_path(r"^auth/claim-admin/?$", views.claim_admin_view),

    # Catalog & Discovery
    re_path(r"^categories/?$", views.categories_view),
    re_path(r"^brands/?$", views.brands_view),
    re_path(r"^catalog/meta/?$", views.catalog_meta_view),
    re_path(r"^products/?$", views.product_list_view),
    re_path(r"^products/suggest/?$", views.product_suggest_view),
    re_path(r"^products/(?P<product_id>\d+)/questions/?$", views.create_question_view),
    re_path(r"^products/(?P<product_id>\d+)/reviews/?$", views.create_review_view),
    re_path(r"^products/(?P<slug>[-a-zA-Z0-9_]+)/?$", views.product_detail_view),
    re_path(r"^reviews/(?P<review_id>\d+)/helpful/?$", views.review_helpful_view),
    re_path(r"^delivery/check/?$", views.delivery_check_view),

    # Cart & Wishlist
    re_path(r"^cart/?$", views.cart_view),
    re_path(r"^cart/items/?$", views.cart_add_view),
    re_path(r"^cart/items/(?P<item_id>\d+)/?$", views.cart_item_detail_view),
    re_path(r"^wishlist/?$", views.wishlist_view),
    re_path(r"^wishlist/toggle/?$", views.wishlist_view),

    # Addresses & Coupons
    re_path(r"^addresses/?$", views.address_list_create_view),
    re_path(r"^addresses/(?P<address_id>\d+)/?$", views.address_detail_view),
    re_path(r"^coupons/validate/?$", views.validate_coupon_view),

    # Orders & Corporate Bulk Quotes
    re_path(r"^orders/?$", views.order_list_create_view),
    re_path(r"^orders/track/?$", views.order_track_view),
    re_path(r"^orders/(?P<order_id>\d+)/cancel/?$", views.cancel_order_view),
    re_path(r"^orders/(?P<order_id>\d+)/return/?$", views.return_order_view),
    re_path(r"^orders/(?P<order_id>\d+)/reorder/?$", views.reorder_view),
    re_path(r"^quotes/?$", views.quotes_list_create_view),

    # Eco-Wallet, Gift Cards & Subscriptions
    re_path(r"^wallet/?$", views.wallet_view),
    re_path(r"^wallet/gift-card/redeem/?$", views.redeem_gift_card_view),
    re_path(r"^wallet/gift-card/create/?$", views.create_gift_card_view),
    re_path(r"^subscriptions/?$", views.subscriptions_list_view),
    re_path(r"^subscriptions/(?P<sub_id>\d+)/?$", views.subscription_action_view),

    # Newsletter & Impact
    re_path(r"^newsletter/?$", views.newsletter_view),
    re_path(r"^impact/?$", views.impact_view),

    # Admin
    re_path(r"^admin/overview/?$", views.admin_overview_view),
    re_path(r"^admin/products/?$", views.admin_create_product_view),
    re_path(r"^admin/products/(?P<product_id>\d+)/?$", views.admin_product_detail_view),
    re_path(r"^admin/orders/(?P<order_id>\d+)/status/?$", views.admin_order_status_view),
    re_path(r"^admin/coupons/?$", views.admin_create_coupon_view),
]
