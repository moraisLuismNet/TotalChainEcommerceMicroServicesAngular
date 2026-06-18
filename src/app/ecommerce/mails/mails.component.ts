import { Component, OnInit, inject, DestroyRef, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { TableModule } from "primeng/table";
import { InputTextModule } from "primeng/inputtext";
import { ProgressSpinnerModule } from "primeng/progressspinner";
import { MailsService } from "../services/mails.service";
import { IMailMessage } from "../ecommerce.interface";
import { UserService } from "src/app/services/user.service";

@Component({
  selector: "app-mails",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, TableModule, InputTextModule, ProgressSpinnerModule],
  templateUrl: "./mails.component.html",
})
export class MailsComponent implements OnInit {
  mails: IMailMessage[] = [];
  filteredMails: IMailMessage[] = [];
  loading = true;
  searchText = "";
  isAdmin = false;

  private destroyRef = inject(DestroyRef);
  private mailsService = inject(MailsService);
  private userService = inject(UserService);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.userService.role$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(role => {
      this.isAdmin = role === "Admin";
      this.cdr.detectChanges();
    });
    this.loadMails();
  }

  loadMails(): void {
    this.loading = true;
    this.mailsService.getAll().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (mails) => {
        this.mails = mails;
        this.filteredMails = [...this.mails];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.loading = false; this.cdr.detectChanges(); },
    });
  }

  onSearchChange(): void {
    if (!this.searchText) { this.filteredMails = [...this.mails]; return; }
    const term = this.searchText.toLowerCase();
    this.filteredMails = this.mails.filter((m) => {
      const dateStr = new Date(m.createdAt).toLocaleDateString("en-GB");
      if (this.isAdmin) return m.toEmail.toLowerCase().includes(term) || dateStr.includes(term);
      return dateStr.includes(term);
    });
  }
}
