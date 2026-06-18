import { Component, OnInit, inject, DestroyRef, ChangeDetectorRef, ViewChild, ElementRef } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { TableModule } from "primeng/table";
import { TooltipModule } from "primeng/tooltip";
import { DialogModule } from "primeng/dialog";
import { UserService } from "src/app/services/user.service";
import { ShipmentsService } from "../services/shipments.service";
import { IShipment } from "../ecommerce.interface";

declare var L: any;

@Component({
  selector: "app-shipments",
  imports: [CommonModule, FormsModule, TableModule, TooltipModule, DialogModule],
  templateUrl: "./shipments.component.html",
})
export class ShipmentsComponent implements OnInit {
  @ViewChild("mapContainer") mapContainer!: ElementRef;

  shipments: IShipment[] = [];
  searchText = "";
  isAdmin = false;
  selectedShipment: IShipment | null = null;
  dialogVisible = false;
  private map: any = null;

  get filteredShipments(): IShipment[] {
    if (!this.searchText) return this.shipments;
    const term = this.searchText.toLowerCase();
    return this.shipments.filter(s =>
      s.trackingNumber.toLowerCase().includes(term) ||
      s.status.toLowerCase().includes(term) ||
      s.userEmail.toLowerCase().includes(term) ||
      s.destinationAddress.toLowerCase().includes(term)
    );
  }

  get progressPercent(): number {
    const s = this.selectedShipment;
    if (!s) return 0;
    switch (s.status) {
      case "OutForDelivery": return 0;
      case "InTransit": {
        const elapsed = Date.now() - new Date(s.outForDeliveryAt ?? s.createdAt).getTime();
        return Math.min(Math.max((elapsed / 120000) * 100, 0), 99);
      }
      case "Delivered": return 100;
      default: return 0;
    }
  }

  private shipmentsService = inject(ShipmentsService);
  private userService = inject(UserService);
  private destroyRef = inject(DestroyRef);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit() {
    this.userService.role$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(role => {
      this.isAdmin = role === "Admin";
      this.cdr.detectChanges();
    });
    this.load();
  }

  showDetails(shipment: IShipment) {
    this.selectedShipment = shipment;
    this.dialogVisible = true;
    this.cdr.detectChanges();
    setTimeout(() => this.loadMap(), 200);
  }

  onDialogHide() {
    this.selectedShipment = null;
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }

  statusClass(status: string): string {
    switch (status) {
      case "OutForDelivery": return "bg-info text-white";
      case "InTransit": return "bg-warning";
      case "Delivered": return "bg-success text-white";
      default: return "bg-secondary text-white";
    }
  }

  private loadMap() {
    const s = this.selectedShipment;
    if (!s || !this.mapContainer) return;

    if (this.map) this.map.remove();

    this.map = L.map(this.mapContainer.nativeElement);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
    }).addTo(this.map);

    const markers: any[] = [];

    if (s.originLatitude != null && s.originLongitude != null) {
      const originMarker = L.marker([s.originLatitude, s.originLongitude]);
      originMarker.addTo(this.map).bindPopup(`<b>Origin</b><br/>${s.originAddress}`);
      markers.push(originMarker);
    }

    if (s.destinationLatitude !== 0 && s.destinationLongitude !== 0) {
      const destMarker = L.marker([s.destinationLatitude, s.destinationLongitude]);
      destMarker.addTo(this.map).bindPopup(`<b>Destination</b><br/>${s.destinationAddress}`);
      markers.push(destMarker);
    }

    const hasOrigin = s.originLatitude != null && s.originLongitude != null;
    const hasDest = s.destinationLatitude !== 0 && s.destinationLongitude !== 0;

    let currentLat: number | null = null;
    let currentLng: number | null = null;
    let currentLabel = "";

    if (s.currentLatitude != null && s.currentLongitude != null) {
      currentLat = s.currentLatitude;
      currentLng = s.currentLongitude;
    }

    switch (s.status) {
      case "OutForDelivery":
        currentLabel = "Out for delivery";
        if (currentLat == null && hasOrigin) { currentLat = s.originLatitude; currentLng = s.originLongitude; }
        break;
      case "InTransit":
        currentLabel = "In transit";
        if (currentLat == null && hasOrigin && hasDest) {
          currentLat = s.originLatitude! + (s.destinationLatitude - s.originLatitude!) * 0.5;
          currentLng = s.originLongitude! + (s.destinationLongitude - s.originLongitude!) * 0.5;
        } else if (currentLat == null && hasOrigin) { currentLat = s.originLatitude; currentLng = s.originLongitude; }
        break;
      case "Delivered":
        currentLabel = "Delivered";
        if (currentLat == null && hasDest) { currentLat = s.destinationLatitude; currentLng = s.destinationLongitude; }
        else if (currentLat == null && hasOrigin) { currentLat = s.originLatitude; currentLng = s.originLongitude; }
        break;
    }

    if (currentLat != null && currentLng != null) {
      const currentMarker = L.circleMarker([currentLat, currentLng], {
        color: "#cc0000", fillColor: "#ff0000", fillOpacity: 0.9, radius: 14, weight: 3
      }).addTo(this.map).bindPopup(`<b>${currentLabel}</b>`);
      markers.push(currentMarker);
    }

    if (markers.length > 0) {
      const group = L.featureGroup(markers);
      this.map.fitBounds(group.getBounds().pad(0.2));
    }

    setTimeout(() => {
      if (this.map) this.map.invalidateSize();
    }, 200);
  }

  private load() {
    const obs = this.isAdmin
      ? this.shipmentsService.getAll()
      : this.shipmentsService.getMy();

    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => {
        this.shipments = data;
        this.cdr.detectChanges();
      }
    });
  }
}
