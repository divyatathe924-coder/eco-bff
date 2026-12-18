from decimal import Decimal
from django.contrib.auth.models import AbstractUser
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class User(AbstractUser):
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=32, blank=True, default="")
    green_points = models.PositiveIntegerField(default=150)
    wallet_balance = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("1000.00"))
    reset_token = models.CharField(max_length=128, blank=True, null=True)
    reset_token_expires = models.DateTimeField(blank=True, null=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    def __str__(self):
        return self.email


class Category(models.Model):
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=160, unique=True)
    description = models.TextField(blank=True, default="")
    image_url = models.CharField(max_length=500, blank=True, default="")
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name_plural = "Categories"
        ordering = ["sort_order", "name"]

    def __str__(self):
        return self.name


class Brand(models.Model):
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=160, unique=True)
    tagline = models.CharField(max_length=200)
    description = models.TextField()
    origin = models.CharField(max_length=120)
    monogram = models.CharField(max_length=8)
    accent_color = models.CharField(max_length=16, default="#14532D")
    certification = models.CharField(max_length=160, blank=True, default="")
    founded_year = models.PositiveIntegerField(default=2016)

    def __str__(self):
        return self.name


class Product(models.Model):
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=180, unique=True)
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name="products")
    brand = models.ForeignKey(Brand, on_delete=models.CASCADE, related_name="products")
    short_summary = models.CharField(max_length=300)
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    original_price = models.DecimalField(max_digits=10, decimal_places=2)
    stock = models.PositiveIntegerField(default=0)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=Decimal("4.80"))
    review_count = models.PositiveIntegerField(default=0)
    popularity_score = models.PositiveIntegerField(default=100)
    is_trending = models.BooleanField(default=False)
    is_new_arrival = models.BooleanField(default=False)
    is_flash_deal = models.BooleanField(default=False)
    values_json = models.JSONField(default=list)
    materials = models.TextField(blank=True, default="")
    eco_impact_note = models.TextField(blank=True, default="")
    bottles_saved_per_unit = models.PositiveIntegerField(default=8)
    co2_saved_kg_per_unit = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal("1.40"))
    images_json = models.JSONField(default=list)
    variants_json = models.JSONField(default=list)
    color_options_json = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-popularity_score", "-created_at"]

    def __str__(self):
        return self.name


class Cart(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="cart")
    updated_at = models.DateTimeField(auto_now=True)


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)
    variant_label = models.CharField(max_length=120, default="Standard")

    class Meta:
        unique_together = ("cart", "product", "variant_label")


class Wishlist(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="wishlist_items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "product")


class Address(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="addresses")
    full_name = models.CharField(max_length=160)
    phone = models.CharField(max_length=32)
    street = models.CharField(max_length=255)
    city = models.CharField(max_length=120)
    state = models.CharField(max_length=120)
    postal_code = models.CharField(max_length=24)
    country = models.CharField(max_length=100, default="India")
    label = models.CharField(max_length=40, default="Home")
    is_default = models.BooleanField(default=False)

    class Meta:
        ordering = ["-is_default", "-id"]


class Coupon(models.Model):
    DISCOUNT_CHOICES = (("percent", "Percent"), ("fixed", "Fixed"))
    code = models.CharField(max_length=40, unique=True)
    discount_type = models.CharField(max_length=16, choices=DISCOUNT_CHOICES, default="percent")
    discount_value = models.DecimalField(max_digits=8, decimal_places=2)
    min_order_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    max_discount = models.DecimalField(max_digits=10, decimal_places=2, default=5000)
    active = models.BooleanField(default=True)
    description = models.CharField(max_length=255, blank=True, default="")

    def __str__(self):
        return self.code


class Order(models.Model):
    STATUS_CHOICES = (
        ("Order Placed", "Order Placed"),
        ("Packed Plastic-Free", "Packed Plastic-Free"),
        ("Carbon-Neutral Transit", "Carbon-Neutral Transit"),
        ("Delivered", "Delivered"),
        ("Cancelled", "Cancelled"),
        ("Return Requested", "Return Requested"),
    )
    order_number = models.CharField(max_length=32, unique=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="orders")
    address_snapshot_json = models.JSONField(default=dict)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    points_redeemed = models.PositiveIntegerField(default=0)
    shipping_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    coupon_code = models.CharField(max_length=40, blank=True, null=True)
    status = models.CharField(max_length=40, choices=STATUS_CHOICES, default="Order Placed")
    tracking_steps_json = models.JSONField(default=list)
    points_earned = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.order_number


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    product_name = models.CharField(max_length=200)
    product_image = models.CharField(max_length=500)
    variant_label = models.CharField(max_length=120)
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)


class Payment(models.Model):
    METHOD_CHOICES = (
        ("card_test", "Card (Test Gateway)"),
        ("upi_test", "UPI / Wallet (Test Gateway)"),
        ("cod", "Cash on Delivery"),
        ("eco_wallet", "Eco-Wallet Credit"),
    )
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name="payment")
    method = models.CharField(max_length=32, choices=METHOD_CHOICES)
    payment_reference = models.CharField(max_length=100)
    last4_display = models.CharField(max_length=8, blank=True, default="")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=40, default="Paid (Test Mode)")
    created_at = models.DateTimeField(auto_now_add=True)


class Review(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="reviews")
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    author_name = models.CharField(max_length=120)
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    title = models.CharField(max_length=160)
    comment = models.TextField()
    verified_purchase = models.BooleanField(default=True)
    helpful_count = models.PositiveIntegerField(default=0)
    photo_url = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]


class ProductQuestion(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="questions")
    author_name = models.CharField(max_length=120)
    question = models.TextField()
    answer = models.TextField(blank=True, default="")
    answered_by = models.CharField(max_length=120, default="EARTHLY Product Specialist")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]


class WalletTransaction(models.Model):
    TYPE_CHOICES = (("credit", "Credit"), ("debit", "Debit"))
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="wallet_transactions")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    type = models.CharField(max_length=16, choices=TYPE_CHOICES)
    description = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]


class GiftCard(models.Model):
    code = models.CharField(max_length=40, unique=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    redeemed_by_user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    redeemed_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.code} (₹{self.amount})"


class Subscription(models.Model):
    STATUS_CHOICES = (("Active", "Active"), ("Paused", "Paused"), ("Cancelled", "Cancelled"))
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="subscriptions")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    product_name = models.CharField(max_length=200)
    product_image = models.CharField(max_length=500, blank=True, default="")
    variant_label = models.CharField(max_length=120)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    interval_days = models.PositiveIntegerField(default=30)
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default="Active")
    next_delivery_date = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]


class Newsletter(models.Model):
    email = models.EmailField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.email


class OtpChallenge(models.Model):
    CHANNEL_CHOICES = (("email", "Email"), ("mobile", "Mobile"))
    channel = models.CharField(max_length=16, choices=CHANNEL_CHOICES)
    identifier = models.CharField(max_length=180, db_index=True)
    otp_hash = models.CharField(max_length=128)
    name_hint = models.CharField(max_length=120, blank=True, default="")
    attempts = models.PositiveIntegerField(default=0)
    expires_at = models.DateTimeField()
    cooldown_until = models.DateTimeField()
    consumed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=["channel", "identifier", "consumed"])]
        ordering = ["-id"]


class BulkQuote(models.Model):
    quote_number = models.CharField(max_length=32, unique=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="bulk_quotes")
    company_name = models.CharField(max_length=180)
    gstin = models.CharField(max_length=20, blank=True, default="")
    contact_name = models.CharField(max_length=160)
    contact_phone = models.CharField(max_length=40, blank=True, default="")
    delivery_city = models.CharField(max_length=120)
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    product_name = models.CharField(max_length=200)
    quantity = models.PositiveIntegerField()
    unit_list_price = models.DecimalField(max_digits=10, decimal_places=2)
    discount_percent = models.PositiveIntegerField()
    quoted_total = models.DecimalField(max_digits=12, decimal_places=2)
    branding_note = models.TextField(blank=True, default="")
    status = models.CharField(max_length=32, default="Submitted")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]

    def __str__(self):
        return f"{self.quote_number} · {self.company_name}"

