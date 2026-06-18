import { Component, OnInit, ViewChild, ElementRef, afterNextRender, inject, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule, NgForm } from "@angular/forms";
import { Subject } from "rxjs";
import { ConfirmationService, MessageService } from "primeng/api";
import { TableModule } from "primeng/table";
import { ButtonModule } from "primeng/button";
import { InputTextModule } from "primeng/inputtext";
import { DialogModule } from "primeng/dialog";
import { ConfirmDialogModule } from "primeng/confirmdialog";
import { TooltipModule } from "primeng/tooltip";
import { MessageModule } from "primeng/message";
import { ICategory } from "../ecommerce.interface";
import { CategoriesService } from "../services/categories.service";

@Component({
  selector: "app-categories",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, TableModule, ButtonModule, InputTextModule, DialogModule, ConfirmDialogModule, TooltipModule, MessageModule],
  templateUrl: "./categories.component.html",
  providers: [ConfirmationService, MessageService],
})
export class CategoriesComponent implements OnInit {
  @ViewChild("categoriesTable") categoriesTable!: ElementRef<HTMLTableElement>;
  private resizeObserver!: ResizeObserver;
  private destroy$ = new Subject<void>();
  private categoriesService = inject(CategoriesService);
  private confirmationService = inject(ConfirmationService);
  private cdr = inject(ChangeDetectorRef);

  constructor() {
    afterNextRender(() => { this.setupTableResizeObserver(); });
  }

  @ViewChild("form") form!: NgForm;
  visibleError = false;
  errorMessage = "";
  categories: ICategory[] = [];
  filteredCategories: ICategory[] = [];
  searchTerm: string = "";

  category: ICategory = { id: "0", name: "", description: "", isActive: true };

  ngOnInit(): void { this.getCategories(); }

  getCategories() {
    this.categoriesService.getAll().subscribe({
      next: (data: any) => {
        this.visibleError = false;
        this.categories = Array.isArray(data) ? data : [];
        this.filteredCategories = [...this.categories];
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error("Error:", err);
        this.visibleError = true;
        this.controlError(err);
        this.cdr.detectChanges();
      },
    });
  }

  save() {
    if (this.category.id === "0") {
      this.categoriesService.create(this.category).subscribe({
        next: () => {
          this.visibleError = false;
          this.form.reset();
          this.getCategories();
        },
        error: (err) => { this.visibleError = true; this.controlError(err); },
      });
    } else {
      this.categoriesService.update(this.category).subscribe({
        next: () => {
          this.visibleError = false;
          this.cancelEdition();
          this.form.reset();
          this.getCategories();
        },
        error: (err) => { this.visibleError = true; this.controlError(err); },
      });
    }
  }

  edit(cat: ICategory) { this.category = { ...cat }; }

  cancelEdition() { this.category = { id: "0", name: "", description: "", isActive: true }; }

  confirmDelete(cat: ICategory) {
    this.confirmationService.confirm({
      message: `Delete the category ${cat.name}?`,
      header: "Are you sure?",
      icon: "pi pi-exclamation-triangle",
      acceptLabel: "Yes",
      acceptButtonStyleClass: "p-button-danger",
      accept: () => this.deleteCategory(cat.id!),
    });
  }

  deleteCategory(id: string) {
    this.categoriesService.delete(id).subscribe({
      next: () => { this.visibleError = false; this.form.reset({ name: "" }); this.getCategories(); },
      error: (err) => { this.visibleError = true; this.controlError(err); },
    });
  }

  private setupTableResizeObserver(): void {
    if (!this.categoriesTable) return;
    this.resizeObserver = new ResizeObserver(() => { });
    this.resizeObserver.observe(this.categoriesTable.nativeElement);
  }

  filterCategories() {
    const term = this.searchTerm.toLowerCase();
    this.filteredCategories = this.categories.filter((c) => c.name.toLowerCase().includes(term));
  }

  controlError(err: any) {
    if (err.error && typeof err.error === "object" && err.error.message) this.errorMessage = err.error.message;
    else if (typeof err.error === "string") this.errorMessage = err.error;
    else this.errorMessage = "An unexpected error has occurred";
  }

  ngOnDestroy(): void {
    if (this.resizeObserver) this.resizeObserver.disconnect();
    this.destroy$.next();
    this.destroy$.complete();
  }
}
