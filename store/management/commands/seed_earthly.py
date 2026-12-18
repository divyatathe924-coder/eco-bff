import json
from decimal import Decimal
from pathlib import Path
from django.core.management.base import BaseCommand
from django.db import transaction
from store.models import Brand, Category, Coupon, GiftCard, Product, ProductQuestion, Review


class Command(BaseCommand):
    help = "Seed complete EARTHLY MySQL catalog (48 unique-photo products, 12 categories, 14 real-world eco brands, reviews, Q&As, coupons & gift cards)."

    @transaction.atomic
    def handle(self, *args, **options):
        fixture_path = Path(__file__).resolve().parents[2] / "fixtures" / "catalog_seed.json"
        if not fixture_path.exists():
            self.stderr.write(self.style.ERROR(f"Fixture not found: {fixture_path}"))
            return

        with fixture_path.open("r", encoding="utf-8") as f:
            data = json.load(f)

        cat_map = {}
        for c in data.get("categories", []):
            obj, _ = Category.objects.update_or_create(
                slug=c["slug"],
                defaults={
                    "name": c["name"],
                    "description": c.get("description", ""),
                    "image_url": c.get("image_url", ""),
                    "sort_order": c.get("sort_order", 0),
                },
            )
            cat_map[c["slug"]] = obj

        brand_map = {}
        for b in data.get("brands", []):
            obj, _ = Brand.objects.update_or_create(
                slug=b["slug"],
                defaults={
                    "name": b["name"],
                    "tagline": b.get("tagline", ""),
                    "description": b.get("description", ""),
                    "origin": b.get("origin", ""),
                    "monogram": b.get("monogram", "ET"),
                    "accent_color": b.get("accent_color", "#14532D"),
                    "certification": b.get("certification", ""),
                    "founded_year": int(b.get("founded_year", 2016)),
                },
            )
            brand_map[b["slug"]] = obj

        prod_map = {}
        for p in data.get("products", []):
            cat = cat_map.get(p["category_slug"])
            brand = brand_map.get(p["brand_slug"])
            if not cat or not brand:
                continue
            obj, _ = Product.objects.update_or_create(
                slug=p["slug"],
                defaults={
                    "name": p["name"],
                    "category": cat,
                    "brand": brand,
                    "short_summary": p.get("short_summary", ""),
                    "description": p.get("description", ""),
                    "price": Decimal(str(p.get("price", 0))),
                    "original_price": Decimal(str(p.get("original_price", 0))),
                    "stock": int(p.get("stock", 0)),
                    "rating": Decimal(str(p.get("rating", 4.8))),
                    "review_count": int(p.get("review_count", 0)),
                    "popularity_score": int(p.get("popularity_score", 100)),
                    "is_trending": bool(p.get("is_trending", False)),
                    "is_new_arrival": bool(p.get("is_new_arrival", False)),
                    "is_flash_deal": bool(p.get("is_flash_deal", False)),
                    "values_json": p.get("values_json", []),
                    "materials": p.get("materials", ""),
                    "eco_impact_note": p.get("eco_impact_note", ""),
                    "bottles_saved_per_unit": int(p.get("bottles_saved_per_unit", 8)),
                    "co2_saved_kg_per_unit": Decimal(str(p.get("co2_saved_kg_per_unit", 1.4))),
                    "images_json": p.get("images_json", []),
                    "variants_json": p.get("variants_json", []),
                    "color_options_json": p.get("color_options_json", []),
                },
            )
            prod_map[p["slug"]] = obj

        # Remove obsolete placeholder brands once all products are reassigned
        if brand_map:
            Brand.objects.exclude(slug__in=list(brand_map.keys())).filter(products__isnull=True).delete()

        for cp in data.get("coupons", []):
            Coupon.objects.update_or_create(
                code=cp["code"],
                defaults={
                    "discount_type": cp.get("discount_type", "percent"),
                    "discount_value": Decimal(str(cp.get("discount_value", 10))),
                    "min_order_amount": Decimal(str(cp.get("min_order_amount", 0))),
                    "max_discount": Decimal(str(cp.get("max_discount", 5000))),
                    "active": bool(cp.get("active", True)),
                    "description": cp.get("description", ""),
                },
            )

        if Review.objects.count() == 0:
            reviews_to_create = []
            for r in data.get("reviews", []):
                prod = prod_map.get(r["product_slug"])
                if not prod:
                    continue
                reviews_to_create.append(
                    Review(
                        product=prod,
                        author_name=r["author_name"],
                        rating=int(r.get("rating", 5)),
                        title=r.get("title", "Verified Purchase"),
                        comment=r.get("comment", ""),
                        verified_purchase=bool(r.get("verified_purchase", True)),
                        helpful_count=int(r.get("helpful_count", 0)),
                        photo_url=r.get("photo_url") or "",
                    )
                )
            Review.objects.bulk_create(reviews_to_create)

        if ProductQuestion.objects.count() == 0:
            questions_to_create = []
            for q in data.get("questions", []):
                prod = prod_map.get(q["product_slug"])
                if not prod:
                    continue
                questions_to_create.append(
                    ProductQuestion(
                        product=prod,
                        author_name=q["author_name"],
                        question=q["question"],
                        answer=q.get("answer", ""),
                        answered_by=q.get("answered_by", "EARTHLY Product Specialist"),
                    )
                )
            ProductQuestion.objects.bulk_create(questions_to_create)

        GiftCard.objects.get_or_create(code="EARTHGIFT25", defaults={"amount": Decimal("2000.00")})
        GiftCard.objects.get_or_create(code="ECOGIFT50", defaults={"amount": Decimal("4000.00")})
        GiftCard.objects.get_or_create(code="PLANET15", defaults={"amount": Decimal("1000.00")})

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded EARTHLY MySQL database: {len(cat_map)} categories, {len(brand_map)} brands, {len(prod_map)} products."
            )
        )
