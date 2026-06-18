import { Component, OnInit, inject, DestroyRef, ChangeDetectorRef } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MessageService } from "src/app/services/message.service";
import { IWhatsAppMessage } from "src/app/interfaces/message.interface";
import { TableModule } from "primeng/table";
import { TooltipModule } from "primeng/tooltip";
import { ButtonModule } from "primeng/button";
import { interval, switchMap, takeWhile } from "rxjs";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { UserService } from "src/app/services/user.service";

@Component({
  selector: "app-messages",
  imports: [CommonModule, FormsModule, TableModule, TooltipModule, ButtonModule],
  templateUrl: "./messages.component.html",
})
export class MessagesComponent implements OnInit {
  userService = inject(UserService);
  messages: IWhatsAppMessage[] = [];
  searchText = "";
  sessionStatus: string = "unknown";
  sessionPhone: string | null = null;
  showQr = false;
  linking = false;
  qrImageSafe: SafeResourceUrl | null = null;
  isAdmin = false;
  pollCount = 0;
  linkError: string | null = null;
  private polling = false;

  get filteredMessages(): IWhatsAppMessage[] {
    if (!this.searchText) return this.messages;
    const term = this.searchText.toLowerCase();
    return this.messages.filter(m =>
      m.phoneNumber.toLowerCase().includes(term) ||
      m.message.toLowerCase().includes(term)
    );
  }

  private messageService = inject(MessageService);
  private destroyRef = inject(DestroyRef);
  private sanitizer = inject(DomSanitizer);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit() {
    this.userService.role$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(role => {
      this.isAdmin = role === "Admin";
      if (this.isAdmin) {
        this.checkSessionStatus();
      }
    });
    this.load();
  }

  linkWhatsApp() {
    this.linking = true;
    this.linkError = null;
    this.cdr.detectChanges();

    this.messageService.getQrImage().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: resp => {
        this.linking = false;
        if (resp.status === "ready") {
          this.sessionStatus = "ready";
          this.sessionPhone = resp.phone ?? null;
          this.showQr = false;
        } else if (resp.qrImage) {
          this.sessionStatus = resp.status;
          this.showQr = true;
          const qr = resp.qrImage.startsWith("data:") ? resp.qrImage : `data:image/png;base64,${resp.qrImage}`;
          this.qrImageSafe = this.sanitizer.bypassSecurityTrustResourceUrl(qr);
          this.startPolling();
        } else {
          this.sessionStatus = resp.status;
          this.showQr = false;
          this.linkError = "Could not obtain QR code. Check OpenWA connection and try again.";
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.linking = false;
        this.linkError = err?.error?.message || err?.message || "Failed to connect. Is the API running?";
        this.cdr.detectChanges();
      }
    });
  }

  private checkSessionStatus() {
    this.messageService.getSessionStatus().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(resp => {
      this.sessionStatus = resp.status;
      this.sessionPhone = resp.phone ?? null;
      this.cdr.detectChanges();
    });
  }

  private startPolling() {
    if (this.polling) return;
    this.polling = true;
    this.pollCount = 0;
    interval(3000).pipe(
      takeWhile(() => this.polling),
      switchMap(() => this.messageService.getSessionStatus()),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(resp => {
      this.pollCount++;
      if (resp.status === "ready") {
        this.sessionStatus = "ready";
        this.sessionPhone = resp.phone ?? null;
        this.showQr = false;
        this.polling = false;
      }
      this.cdr.detectChanges();
    });
  }

  private load() {
    this.messageService.getWhatsApp().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: resp => {
        this.messages = resp.data;
        this.cdr.detectChanges();
      }
    });
  }
}
