from rest_framework import serializers
from .models import (
    Address, Brand, BulkQuote, CartItem, Category, Coupon,
    Order, OrderItem, Payment, Product, ProductQuestion,
    Review, Subscription, User, WalletTransaction
)


class UserSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="first_name")
    role = serializers.SerializerMethodField()
    wallet_balance = serializers.FloatField()

    class Meta:
        model = User
        fields = ("id", "name", "first_name", "email", "phone", "green_points", "wallet_balance", "role")

    def get_role(self, obj):
        return "admin" if obj.is_staff else "customer"


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "slug", "description", "image_url", "sort_order")


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = (
            "id", "name", "slug", "tagline", "description", "origin",
            "monogram", "accent_color", "certification", "founded_year"
        )


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = (
            "id", "author_name", "rating", "title", "comment",
            "verified_purchase", "helpful_count", "photo_url", "created_at"
        )


class ProductQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductQuestion
        fields = ("id", "author_name", "question", "answer", "answered_by", "created_at")


class ProductSerializer(serializers.ModelSerializer):
    category_id = serializers.IntegerField(source="category.id", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    brand_id = serializers.IntegerField(source="brand.id", read_only=True)
    brand_name = serializers.CharField(source="brand.name", read_only=True)
    brand_slug = serializers.CharField(source="brand.slug", read_only=True)
    brand_accent = serializers.CharField(source="brand.accent_color", read_only=True)
    brand_certification = serializers.CharField(source="brand.certification", read_only=True)
    brand_origin = serializers.CharField(source="brand.origin", read_only=True)
    brand_founded_year = serializers.IntegerField(source="brand.founded_year", read_only=True)
    price = serializers.FloatField()
    original_price = serializers.FloatField()
    rating = serializers.FloatField()
    co2_saved_kg_per_unit = serializers.FloatField()
    values = serializers.JSONField(source="values_json", read_only=True)
    images = serializers.JSONField(source="images_json", read_only=True)
    variants = serializers.JSONField(source="variants_json", read_only=True)
    color_options = serializers.JSONField(source="color_options_json", read_only=True)

    class Meta:
        model = Product
        fields = (
            "id", "name", "slug", "category_id", "category_name", "category_slug",
            "brand_id", "brand_name", "brand_slug", "brand_accent",
            "brand_certification", "brand_origin", "brand_founded_year",
            "short_summary", "description",
            "price", "original_price", "stock", "rating", "review_count",
            "popularity_score", "is_trending", "is_new_arrival", "is_flash_deal",
            "values", "materials", "eco_impact_note", "bottles_saved_per_unit",
            "co2_saved_kg_per_unit", "images", "variants", "color_options", "created_at"
        )


class CartItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source="product.id", read_only=True)
    name = serializers.CharField(source="product.name", read_only=True)
    slug = serializers.CharField(source="product.slug", read_only=True)
    price = serializers.SerializerMethodField()
    original_price = serializers.FloatField(source="product.original_price", read_only=True)
    stock = serializers.IntegerField(source="product.stock", read_only=True)
    image = serializers.SerializerMethodField()
    category_name = serializers.CharField(source="product.category.name", read_only=True)
    brand_name = serializers.CharField(source="product.brand.name", read_only=True)
    bottles_saved_per_unit = serializers.IntegerField(source="product.bottles_saved_per_unit", read_only=True)
    co2_saved_kg_per_unit = serializers.FloatField(source="product.co2_saved_kg_per_unit", read_only=True)

    class Meta:
        model = CartItem
        fields = (
            "id", "product_id", "name", "slug", "price", "original_price",
            "stock", "quantity", "variant_label", "image", "category_name",
            "brand_name", "bottles_saved_per_unit", "co2_saved_kg_per_unit"
        )

    def get_price(self, obj):
        base = float(obj.product.price)
        if "Auto-Refill" in (obj.variant_label or ""):
            return round(base * 0.9, 2)
        return base

    def get_image(self, obj):
        imgs = obj.product.images_json or []
        return imgs[0] if imgs else ""


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = (
            "id", "full_name", "phone", "street", "city", "state",
            "postal_code", "country", "label", "is_default"
        )


class CouponSerializer(serializers.ModelSerializer):
    discount_value = serializers.FloatField()
    min_order_amount = serializers.FloatField()
    max_discount = serializers.FloatField()

    class Meta:
        model = Coupon
        fields = ("id", "code", "discount_type", "discount_value", "min_order_amount", "max_discount", "active", "description")


class OrderItemSerializer(serializers.ModelSerializer):
    unit_price = serializers.FloatField()

    class Meta:
        model = OrderItem
        fields = ("id", "product_id", "product_name", "product_image", "variant_label", "quantity", "unit_price")


class PaymentSerializer(serializers.ModelSerializer):
    amount = serializers.FloatField()

    class Meta:
        model = Payment
        fields = ("method", "payment_reference", "last4_display", "amount", "status", "created_at")


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    payment = PaymentSerializer(read_only=True)
    address = serializers.JSONField(source="address_snapshot_json", read_only=True)
    tracking_steps = serializers.JSONField(source="tracking_steps_json", read_only=True)
    subtotal = serializers.FloatField()
    discount_amount = serializers.FloatField()
    shipping_cost = serializers.FloatField()
    total_amount = serializers.FloatField()

    class Meta:
        model = Order
        fields = (
            "id", "order_number", "address", "subtotal", "discount_amount",
            "points_redeemed", "shipping_cost", "total_amount", "coupon_code",
            "status", "tracking_steps", "points_earned", "created_at", "items", "payment"
        )


class WalletTransactionSerializer(serializers.ModelSerializer):
    amount = serializers.FloatField()

    class Meta:
        model = WalletTransaction
        fields = ("id", "amount", "type", "description", "created_at")


class SubscriptionSerializer(serializers.ModelSerializer):
    unit_price = serializers.FloatField()

    class Meta:
        model = Subscription
        fields = (
            "id", "product_id", "product_name", "product_image",
            "variant_label", "unit_price", "interval_days",
            "status", "next_delivery_date", "created_at"
        )


class BulkQuoteSerializer(serializers.ModelSerializer):
    unit_list_price = serializers.FloatField()
    quoted_total = serializers.FloatField()

    class Meta:
        model = BulkQuote
        fields = (
            "id", "quote_number", "user_id", "company_name", "gstin",
            "contact_name", "contact_phone", "delivery_city", "product_id",
            "product_name", "quantity", "unit_list_price", "discount_percent",
            "quoted_total", "branding_note", "status", "created_at",
        )

