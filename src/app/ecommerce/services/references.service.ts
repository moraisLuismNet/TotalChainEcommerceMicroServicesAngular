import { ApiResponseUtils } from "src/app/shared/utils/api-response.utils";
import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable, map } from "rxjs";
import { environment } from "src/environments/environment";
import { AuthGuard } from "src/app/guards/auth-guard.service";
import { IReference } from "../ecommerce.interface";

@Injectable({
  providedIn: "root",
})
export class ReferencesService {
  urlAPI = environment.productsApiUrl;
  constructor(private http: HttpClient, private authGuard: AuthGuard) {}

  getAll(): Observable<IReference[]> {
    const headers = this.getHeaders();
    return this.http
      .get<any>(`${this.urlAPI}References`, { headers })
      .pipe(
        map((response) => {
          return ApiResponseUtils.extractData<IReference>(response);
        })
      );
  }

  getBySubCategoryId(subCategoryId: string): Observable<IReference[]> {
    const headers = this.getHeaders();
    return this.http
      .get<any>(`${this.urlAPI}References/by-subcategory/${subCategoryId}`, { headers })
      .pipe(
        map((response) => {
          return ApiResponseUtils.extractData<IReference>(response);
        })
      );
  }

  create(reference: IReference): Observable<IReference> {
    const headers = this.getHeaders();
    return this.http.post<IReference>(`${this.urlAPI}References`, reference, { headers });
  }

  update(reference: IReference): Observable<IReference> {
    const headers = this.getHeaders();
    return this.http.put<IReference>(`${this.urlAPI}References/${reference.id}`, reference, { headers });
  }

  delete(id: string): Observable<IReference> {
    const headers = this.getHeaders();
    return this.http.delete<IReference>(`${this.urlAPI}References/${id}`, { headers });
  }

  getById(id: string): Observable<IReference> {
    const headers = this.getHeaders();
    return this.http
      .get<any>(`${this.urlAPI}References/${id}`, { headers })
      .pipe(
        map((response) => {
          return ApiResponseUtils.extractItem<IReference>(response);
        })
      );
  }

  getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }
}
