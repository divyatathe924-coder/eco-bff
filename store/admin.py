from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import (
    Address, Brand, BulkQuote, Cart, CartItem, Category, Coupon, GiftCard,
    Newsletter, Order, OrderItem, OtpChallenge, Payment, Product, ProductQuestion,
    Review, Subscription, User, WalletTransaction, Wishlist
)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("email", "first_name", "green_points", "wallet_balance", "is_staff", "date_joined")
    search_fields = ("email", "first_name")


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "sort_order")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ("name", "origin", "tagline")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "brand", "price", "stock", "rating", "is_trending", "is_flash_deal")
    list_filter = ("category", "brand", "is_trending", "is_new_arrival", "is_flash_deal")
    search_fields = ("name", "short_summary", "materials")
    prepopulated_fields = {"slug": ("name",)}


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("product_name", "variant_label", "quantity", "unit_price")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "user", "status", "total_amount", "coupon_code", "created_at")
    list_filter = ("status", "created_at")
    search_fields = ("order_number", "user__email")
    inlines = [OrderItemInline]


admin.site.register(Cart)
admin.site.register(CartItem)
admin.site.register(Wishlist)
admin.site.register(Address)
admin.site.register(Coupon)
admin.site.register(Payment)
admin.site.register(Review)
admin.site.register(ProductQuestion)
admin.site.register(WalletTransaction)
admin.site.register(GiftCard)
admin.site.register(Subscription)
admin.site.register(Newsletter)
admin.site.register(OtpChallenge)
admin.site.register(BulkQuote)

