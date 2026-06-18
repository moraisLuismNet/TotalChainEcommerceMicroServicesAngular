import { Component, OnInit, ViewChild, ElementRef, afterNextRender, OnDestroy, inject, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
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
import { IReference } from "../ecommerce.interface";
import { ReferencesService } from "../services/references.service";
import { SubCategoriesService } from "../services/subcategories.service";

@Component({
  selector: "app-references",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, TableModule, ButtonModule, InputTextModule, DialogModule, ConfirmDialogModule, TooltipModule, MessageModule],
  templateUrl: "./references.component.html",
  providers: [ConfirmationService, MessageService],
})
export class ReferencesComponent implements OnInit, OnDestroy {
  @ViewChild("form") form!: NgForm;
  visibleError = false;
  errorMessage = "";
  references: IReference[] = [];
  filteredReferences: IReference[] = [];
  searchText: string = "";
  reference: IReference = { id: "0", name: "", description: "", subCategoryId: "", isActive: true };
  subCategories: any[] = [];
  @ViewChild("referencesTable") referencesTable!: ElementRef<HTMLTableElement>;
  private resizeObserver!: ResizeObserver;
  private destroy$ = new Subject<void>();
  private referencesService = inject(ReferencesService);
  private subCategoriesService = inject(SubCategoriesService);
  private confirmationService = inject(ConfirmationService);
  private cdr = inject(ChangeDetectorRef);

  constructor() {
    afterNextRender(() => { this.setupTableResizeObserver(); });
  }

  ngOnInit(): void { this.getReferences(); this.getSubCategories(); }

  getReferences() {
    this.referencesService.getAll().subscribe({
      next: (data: any) => {
        this.references = Array.isArray(data) ? data : [];
        this.filteredReferences = [...this.references];
        this.cdr.detectChanges();
      },
      error: (err) => { console.error("Error:", err); this.visibleError = true; this.controlError(err); this.cdr.detectChanges(); },
    });
  }

  getSubCategories() {
    this.subCategoriesService.getAll().subscribe({
      next: (data: any) => { this.subCategories = Array.isArray(data) ? data : []; this.cdr.detectChanges(); },
      error: () => {},
    });
  }

  filterReferences() {
    this.filteredReferences = this.references.filter((r) => r.name.toLowerCase().includes(this.searchText.toLowerCase()));
  }

  private setupTableResizeObserver(): void {
    if (!this.referencesTable) return;
    this.resizeObserver = new ResizeObserver(() => {});
    this.resizeObserver.observe(this.referencesTable.nativeElement);
  }

  save() {
    if (this.reference.id === "0") {
      this.referencesService.create(this.reference).subscribe({
        next: () => { this.visibleError = false; this.form.reset(); this.getReferences(); },
        error: (err) => { this.visibleError = true; this.controlError(err); },
      });
    } else {
      this.referencesService.update(this.reference).subscribe({
        next: () => { this.visibleError = false; this.cancelEdition(); this.form.reset(); this.getReferences(); },
        error: (err) => { this.visibleError = true; this.controlError(err); },
      });
    }
  }

  edit(ref: IReference) { this.reference = { ...ref }; }

  cancelEdition() { this.reference = { id: "0", name: "", description: "", subCategoryId: "", isActive: true }; }

  confirmDelete(ref: IReference) {
    this.confirmationService.confirm({
      message: `Delete reference ${ref.name}?`,
      header: "Are you sure?",
      icon: "pi pi-exclamation-triangle",
      acceptLabel: "Yes",
      acceptButtonStyleClass: "p-button-danger",
      accept: () => this.deleteReference(ref.id!),
    });
  }

  deleteReference(id: string) {
    this.referencesService.delete(id).subscribe({
      next: () => { this.visibleError = false; this.form.reset(); this.getReferences(); },
      error: (err) => { this.visibleError = true; this.controlError(err); },
    });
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
