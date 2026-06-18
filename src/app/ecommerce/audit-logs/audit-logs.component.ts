import { Component, OnInit, inject, DestroyRef, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { TableModule } from "primeng/table";
import { InputTextModule } from "primeng/inputtext";
import { ProgressSpinnerModule } from "primeng/progressspinner";
import { AuditLogsService } from "../services/audit-logs.service";
import { IAuditLog } from "../ecommerce.interface";

@Component({
  selector: "app-audit-logs",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, TableModule, InputTextModule, ProgressSpinnerModule],
  templateUrl: "./audit-logs.component.html",
})
export class AuditLogsComponent implements OnInit {
  logs: IAuditLog[] = [];
  filteredLogs: IAuditLog[] = [];
  loading = true;
  searchText = "";
  expandedValues: Map<number, { oldOpen: boolean; newOpen: boolean }> = new Map();

  private destroyRef = inject(DestroyRef);
  private auditLogsService = inject(AuditLogsService);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.loading = true;
    this.auditLogsService.getAll().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (logs) => {
        this.logs = logs;
        this.filteredLogs = [...this.logs];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  toggleValue(logId: number, field: "oldOpen" | "newOpen"): void {
    const state = this.expandedValues.get(logId) ?? { oldOpen: false, newOpen: false };
    state[field] = !state[field];
    this.expandedValues.set(logId, state);
    this.cdr.detectChanges();
  }

  isExpanded(logId: number, field: "oldOpen" | "newOpen"): boolean {
    return this.expandedValues.get(logId)?.[field] ?? false;
  }

  onSearchChange(): void {
    if (!this.searchText) {
      this.filteredLogs = [...this.logs];
      return;
    }
    const term = this.searchText.toLowerCase();
    this.filteredLogs = this.logs.filter(
      (l) =>
        l.entityName.toLowerCase().includes(term) ||
        l.entityId.toLowerCase().includes(term) ||
        l.action.toLowerCase().includes(term) ||
        l.changedBy.toLowerCase().includes(term)
    );
  }
}
