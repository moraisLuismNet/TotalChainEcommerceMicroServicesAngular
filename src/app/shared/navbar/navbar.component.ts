import { Component, OnInit, afterNextRender, inject, DestroyRef, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CommonModule } from "@angular/common";
import { Router, NavigationEnd, RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { UserService } from "src/app/services/user.service";
import { CartService } from "src/app/ecommerce/services/cart.service";
import { of } from "rxjs";
import { filter, switchMap, tap } from "rxjs/operators";
import { ButtonModule } from "primeng/button";
import { TooltipModule } from "primeng/tooltip";

@Component({
  selector: "app-navbar",
  imports: [CommonModule, RouterLink, FormsModule, ButtonModule, TooltipModule],
  templateUrl: "./navbar.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarComponent implements OnInit {
  emailUser: string | null = null;
  role: string | null = null;
  cartItemsCount: number = 0;
  cartTotal: number = 0;
  currentRoute: string = "";
  cartEnabled: boolean = true;
  private readonly destroyRef = inject(DestroyRef);
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private readonly cartService = inject(CartService);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor() {
    this.currentRoute = this.router.url;
    afterNextRender(() => { this.updateNavbarStyles(); });
  }

  ngOnInit(): void {
    this.userService.emailUser$
      .pipe(takeUntilDestroyed(this.destroyRef), switchMap((email) => {
        this.emailUser = email;
        this.cdr.markForCheck();
        if (email) {
          return this.cartService.getStatus(email).pipe(tap((status: { enabled: boolean }) => {
            this.cartEnabled = status.enabled;
            this.cdr.markForCheck();
            if (status.enabled) { this.cartService.syncCartWithBackend(email); }
            else { this.cartService.resetCart(); }
          }));
        } else { this.cartItemsCount = 0; this.cartTotal = 0; return of(null); }
      })).subscribe();

    this.userService.role$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((role) => { this.role = role; this.cdr.markForCheck(); });
    this.cartService.cartItemCount$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((count) => { this.cartItemsCount = count; this.cdr.markForCheck(); });
    this.cartService.cartTotal$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((total) => { this.cartTotal = total; this.cdr.markForCheck(); });

    this.router.events.pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef)).subscribe((event: any) => {
      this.currentRoute = event.url;
      this.cdr.detectChanges();
    });
    this.currentRoute = this.router.url;
    this.cdr.detectChanges();
  }

  isAdmin(): boolean { return this.role === "Admin"; }

  isListSubCategoriesPage(): boolean {
    return this.currentRoute.includes("/list-categories");
  }

  isOrdersPage(): boolean {
    return this.currentRoute.includes("/admin-orders") || this.currentRoute.includes("/orders");
  }

  isCategoriesPage(): boolean { return this.currentRoute.startsWith("/categories"); }
  isSubCategoriesPage(): boolean { return this.currentRoute.startsWith("/subcategories"); }
  isReferencesPage(): boolean { return this.currentRoute.startsWith("/references"); }
  isProductsPage(): boolean { return this.currentRoute.startsWith("/products"); }
  isCartsPage(): boolean { return this.currentRoute.startsWith("/carts"); }
  isUsersPage(): boolean { return this.currentRoute.startsWith("/users"); }
  isAuditLogsPage(): boolean { return this.currentRoute.startsWith("/audit-logs"); }
  isKardexPage(): boolean { return this.currentRoute.startsWith("/kardex"); }
  isMessagesPage(): boolean { return this.currentRoute.startsWith("/messages"); }
  isMailsPage(): boolean { return this.currentRoute.startsWith("/mails"); }
  isShipmentsPage(): boolean { return this.currentRoute.startsWith("/shipments"); }

  logout(): void {
    sessionStorage.removeItem("user"); sessionStorage.removeItem("role");
    this.userService.clearUser();
    this.router.navigate(["/login"]);
  }

  private updateNavbarStyles(): void {
    const homeLink = document.querySelector('.nav-link[routerLink="/"]');
    if (homeLink) {
      if (this.currentRoute === "/") homeLink.classList.add("active");
      else homeLink.classList.remove("active");
    }
  }

  isAllProductsPage(): boolean { return this.currentRoute === "/" || this.currentRoute.includes("/all-products"); }
  isLoginPage(): boolean { return this.currentRoute.includes("/login"); }
  isRegisterPage(): boolean { return this.currentRoute.includes("/register"); }
  isCartDetailsPage(): boolean { return this.currentRoute.includes("/cart-details"); }
}
