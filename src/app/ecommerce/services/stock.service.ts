import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class StockService {
  private stockUpdateSubject = new Subject<{
    productId: string;
    newStock: number;
  }>();
  stockUpdate$ = this.stockUpdateSubject.asObservable();

  notifyStockUpdate(productId: string, newStock: number) {
    this.stockUpdateSubject.next({ productId, newStock });
  }
}
