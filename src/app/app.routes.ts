import { Routes } from "@angular/router";

export const routes: Routes = [
  {
    path: "login",
    loadComponent: () =>
      import("./shared/login/login.component").then((m) => m.LoginComponent),
  },
  {
    path: "register",
    loadComponent: () =>
      import("./shared/register/register.component").then(
        (m) => m.RegisterComponent
      ),
  },
  {
    path: "",
    loadComponent: () =>
      import("./ecommerce/ecommerce.component").then(
        (m) => m.EcommerceComponent
      ),
    children: [
      {
        path: "list-products/:subCategoryId",
        loadComponent: () =>
          import("./ecommerce/list-products/list-products.component").then(
            (m) => m.ListproductsComponent
          ),
      },
      {
        path: "all-products",
        loadComponent: () =>
          import("./ecommerce/list-products/list-products.component").then(
            (m) => m.ListproductsComponent
          ),
      },
      {
        path: "cart-details",
        loadComponent: () =>
          import("./ecommerce/cart-details/cart-details.component").then(
            (m) => m.CartDetailsComponent
          ),
      },
      {
        path: "payment/success",
        loadComponent: () =>
          import("./ecommerce/payment-success/payment-success.component").then(
            (m) => m.PaymentSuccessComponent
          ),
      },
      {
        path: "payment/cancel",
        loadComponent: () =>
          import("./ecommerce/payment-cancel/payment-cancel.component").then(
            (m) => m.PaymentCancelComponent
          ),
      },
      {
        path: "",
        redirectTo: "all-products",
        pathMatch: "full",
      },
      {
        path: "list-categories",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/list-categories/list-categories.component").then(
            (m) => m.ListCategoriesComponent
          ),
      },
      {
        path: "list-subcategories/:categoryId",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/list-subcategories/list-subcategories.component").then(
            (m) => m.ListsubcategoriesComponent
          ),
      },
      {
        path: "list-subcategories",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/list-subcategories/list-subcategories.component").then(
            (m) => m.ListsubcategoriesComponent
          ),
      },
      {
        path: "list-references/:subCategoryId",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/list-references/list-references.component").then(
            (m) => m.ListreferencesComponent
          ),
      },
      {
        path: "categories",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/categories/categories.component").then(
            (m) => m.CategoriesComponent
          ),
      },
      {
        path: "subcategories",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/subcategories/subcategories.component").then(
            (m) => m.SubCategoriesComponent
          ),
      },
      {
        path: "references",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/references/references.component").then(
            (m) => m.ReferencesComponent
          ),
      },
      {
        path: "products",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/products/products.component").then(
            (m) => m.ProductsComponent
          ),
      },
      {
        path: "carts",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/carts/carts.component").then(
            (m) => m.CartsComponent
          ),
      },
      {
        path: "orders",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/orders/orders.component").then(
            (m) => m.OrdersComponent
          ),
      },
      {
        path: "admin-orders",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/admin-orders/admin-orders.component").then(
            (m) => m.AdminOrdersComponent
          ),
      },
      {
        path: "users",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/users/users.component").then(
            (m) => m.UsersComponent
          ),
      },
      {
        path: "audit-logs",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/audit-logs/audit-logs.component").then(
            (m) => m.AuditLogsComponent
          ),
      },
      {
        path: "kardex",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/kardex/kardex.component").then(
            (m) => m.KardexComponent
          ),
      },
      {
        path: "messages",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/messages/messages.component").then(
            (m) => m.MessagesComponent
          ),
      },
      {
        path: "mails",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/mails/mails.component").then(
            (m) => m.MailsComponent
          ),
      },
      {
        path: "shipments",
        canActivate: [],
        loadComponent: () =>
          import("./ecommerce/shipments/shipments.component").then(
            (m) => m.ShipmentsComponent
          ),
      },
    ],
  },
  { path: "**", redirectTo: "" },
];
